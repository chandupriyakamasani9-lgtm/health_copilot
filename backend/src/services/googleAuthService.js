const https = require('https');
const { OAuth2Client } = require('google-auth-library');
const config = require('../config/env');
const { UnauthorizedError, BadRequestError } = require('../utils/errors');

function httpsGetJson(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method: 'GET', headers, timeout: 10000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        let parsed = {};
        try {
          parsed = JSON.parse(body || '{}');
        } catch {
          return reject(new Error('Invalid JSON response from Google OAuth endpoint.'));
        }
        resolve({ statusCode: res.statusCode, data: parsed });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Google OAuth request timed out.'));
    });
    req.end();
  });
}

class GoogleAuthService {
  constructor() {
    this.client = null;
  }

  getClient() {
    if (!this.client) {
      this.client = new OAuth2Client(config.googleClientId);
    }
    return this.client;
  }

  /**
   * Cryptographically verifies a Google ID token received from Google Identity Services (GIS).
   * Validates:
   *  - Signature signed by Google's public keys
   *  - Issuer is accounts.google.com or https://accounts.google.com
   *  - Audience matches GOOGLE_CLIENT_ID (if configured)
   *  - Token expiration (exp claim)
   */
  async verifyIdToken(idToken) {
    if (!idToken || typeof idToken !== 'string') {
      throw new BadRequestError('Google ID token is required.');
    }

    try {
      const client = this.getClient();

      // If GOOGLE_CLIENT_ID is configured, verify against it.
      // If not configured yet, verifyIdToken will validate signature, expiry, and issuer.
      const ticket = await client.verifyIdToken({
        idToken: idToken.trim(),
        audience: config.googleClientId || undefined,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new UnauthorizedError('Invalid Google token payload.');
      }

      // Verify issuer
      const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
      if (!validIssuers.includes(payload.iss)) {
        throw new UnauthorizedError('Invalid token issuer.');
      }

      // Verify required sub claim
      if (!payload.sub) {
        throw new UnauthorizedError('Google token is missing unique subject identifier (sub).');
      }

      return {
        googleId: payload.sub,
        email: payload.email ? payload.email.toLowerCase().trim() : null,
        emailVerified: Boolean(payload.email_verified),
        name: payload.name || payload.given_name || 'Google User',
        avatar: payload.picture || '',
      };
    } catch (err) {
      if (err instanceof BadRequestError || err instanceof UnauthorizedError) {
        throw err;
      }
      console.warn('[GoogleAuthService] Token verification failed:', err.message);
      throw new UnauthorizedError(`Google authentication failed: ${err.message}`);
    }
  }

  /**
   * Cryptographically verifies a Google OAuth2 access token from the account-chooser popup.
   * Validates token audience against GOOGLE_CLIENT_ID to prevent confused-deputy attacks,
   * then fetches the authoritative user profile from Google's userinfo endpoint.
   */
  async verifyAccessToken(accessToken) {
    if (!accessToken || typeof accessToken !== 'string') {
      throw new BadRequestError('Google access token is required.');
    }

    const cleanToken = accessToken.trim();
    try {
      const tokenInfoRes = await httpsGetJson(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(cleanToken)}`
      );

      if (tokenInfoRes.statusCode !== 200) {
        throw new UnauthorizedError('Invalid or expired Google access token.');
      }

      const info = tokenInfoRes.data;
      if (
        config.googleClientId &&
        info.aud !== config.googleClientId &&
        info.azp !== config.googleClientId
      ) {
        throw new UnauthorizedError('Google token audience mismatch.');
      }

      if (info.expires_in !== undefined && Number(info.expires_in) <= 0) {
        throw new UnauthorizedError('Google access token has expired.');
      }

      const userInfoRes = await httpsGetJson('https://www.googleapis.com/oauth2/v3/userinfo', {
        Authorization: `Bearer ${cleanToken}`,
      });

      if (userInfoRes.statusCode !== 200 || !userInfoRes.data?.sub) {
        throw new UnauthorizedError('Failed to fetch verified Google profile.');
      }

      const profile = userInfoRes.data;
      return {
        googleId: profile.sub,
        email: profile.email ? profile.email.toLowerCase().trim() : null,
        emailVerified: Boolean(profile.email_verified),
        name: profile.name || profile.given_name || 'Google User',
        avatar: profile.picture || '',
      };
    } catch (err) {
      if (err instanceof BadRequestError || err instanceof UnauthorizedError) {
        throw err;
      }
      console.warn('[GoogleAuthService] Access token verification failed:', err.message);
      throw new UnauthorizedError(`Google authentication failed: ${err.message}`);
    }
  }
}

module.exports = new GoogleAuthService();
