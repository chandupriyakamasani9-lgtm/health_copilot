const https = require('https');
const nodemailer = require('nodemailer');
const config = require('../config/env');

class EmailService {
  constructor() {
    this.transporter = null;
  }

  /**
   * Parses "Display Name <email@domain.com>" into { name, email }.
   */
  parseSenderAddress(raw = '') {
    const clean = String(raw || '').trim();
    const angleMatch = clean.match(/^(.*?)<([^>]+)>$/);
    if (angleMatch) {
      return {
        name: angleMatch[1].replace(/^["']|["']$/g, '').trim() || 'HealthCopilot',
        email: angleMatch[2].trim(),
      };
    }
    return {
      name: 'HealthCopilot',
      email: clean,
    };
  }

  /**
   * Dispatches email via a Google Apps Script HTTPS Web App webhook (port 443).
   * Free forever, no phone verification or custom domain, works on Render Free Tier,
   * and sends directly from the owner's Gmail to any recipient Gmail.
   */
  async sendViaGmailWebhook({ to, subject, html, text }) {
    const webhookUrl = config.email.gmailWebhookUrl;
    if (!webhookUrl) return null;

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'follow',
        body: JSON.stringify({
          secret: config.email.gmailWebhookSecret || '',
          to: Array.isArray(to) ? to.join(',') : to,
          subject,
          html,
          text,
          name: 'HealthCopilot',
        }),
        signal: AbortSignal.timeout(12000),
      });

      const body = await res.text();
      if (res.ok) {
        let parsed = null;
        try {
          parsed = JSON.parse(body);
        } catch {}
        if (parsed && parsed.ok === false) {
          console.warn(`[EmailService] Gmail webhook rejected request: ${String(parsed.error || 'unknown').slice(0, 120)}`);
          return { success: false, provider: 'gmail_webhook', error: parsed.error };
        }
        console.log('[EmailService] Email sent via Gmail HTTPS webhook.');
        return { success: true, provider: 'gmail_webhook' };
      }

      console.warn(`[EmailService] Gmail webhook HTTP ${res.status}: ${body.slice(0, 140)}`);
      return { success: false, provider: 'gmail_webhook', error: body };
    } catch (err) {
      console.warn('[EmailService] Gmail webhook error:', err.message);
      return { success: false, provider: 'gmail_webhook', error: err.message };
    }
  }

  /**
   * Dispatches email via Brevo HTTPS REST API (port 443 — works on Render Free Tier
   * and delivers to any recipient Gmail using a verified single-sender Gmail).
   */
  async sendViaBrevoHttp({ to, subject, html, text }) {
    const apiKey = config.email.brevoApiKey;
    if (!apiKey) return null;

    const rawFrom = !this.isPlaceholder(config.email.from)
      ? config.email.from
      : config.email.smtpUser;
    const sender = this.parseSenderAddress(rawFrom);
    if (!sender.email) {
      console.warn('[EmailService] BREVO_API_KEY is set, but EMAIL_FROM / SMTP_USER is missing.');
      return { success: false, error: 'Missing verified sender email' };
    }

    const recipients = (Array.isArray(to) ? to : [to]).map((addr) => ({ email: addr }));
    const payload = JSON.stringify({
      sender,
      to: recipients,
      subject,
      htmlContent: html,
      textContent: text,
    });

    return new Promise((resolve) => {
      const req = https.request(
        {
          hostname: 'api.brevo.com',
          path: '/v3/smtp/email',
          method: 'POST',
          headers: {
            'api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
          timeout: 10000,
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              console.log('[EmailService] Email sent via Brevo HTTPS.');
              resolve({ success: true, provider: 'brevo_https' });
            } else {
              console.warn(`[EmailService] Brevo API error HTTP ${res.statusCode}: ${body.slice(0, 200)}`);
              resolve({ success: false, provider: 'brevo_https', error: body });
            }
          });
        }
      );

      req.on('timeout', () => {
        req.destroy(new Error('Brevo API timeout'));
      });
      req.on('error', (err) => {
        console.error('[EmailService] Brevo HTTPS request error:', err.message);
        resolve({ success: false, provider: 'brevo_https', error: err.message });
      });

      req.write(payload);
      req.end();
    });
  }

  /**
   * Dispatches email via Resend's native HTTPS REST API
   */
  async sendViaResendHttp({ to, subject, html, text }) {
    const apiKey = config.email.providerApiKey;
    if (!apiKey) return null;

    // Resend rejects unverified consumer domains like @gmail.com; fall back to onboarding@resend.dev
    let fromAddress = config.email.from;
    if (
      !fromAddress ||
      fromAddress.includes('healthcopilot.app') ||
      fromAddress.toLowerCase().includes('@gmail.com') ||
      this.isPlaceholder(fromAddress)
    ) {
      fromAddress = 'HealthCopilot <onboarding@resend.dev>';
    }

    const payload = JSON.stringify({
      from: fromAddress,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    });

    return new Promise((resolve) => {
      const req = https.request(
        {
          hostname: 'api.resend.com',
          path: '/emails',
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
          timeout: 10000,
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              console.log('[EmailService] Email sent via Resend HTTPS.');
              resolve({ success: true, provider: 'resend_https', body });
            } else {
              console.warn(`[EmailService] Resend API error HTTP ${res.statusCode}: ${body.slice(0, 200)}`);
              resolve({ success: false, provider: 'resend_https', error: body });
            }
          });
        }
      );

      req.on('timeout', () => {
        req.destroy(new Error('Resend API timeout'));
      });
      req.on('error', (err) => {
        console.error('[EmailService] Resend HTTPS request error:', err.message);
        resolve({ success: false, provider: 'resend_https', error: err.message });
      });

      req.write(payload);
      req.end();
    });
  }

  getTransporter() {
    if (this.transporter) return this.transporter;
    const { email } = config;

    // SMTP Transporter if complete credentials are provided
    if (email.smtpHost && email.smtpUser && email.smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: email.smtpHost,
        port: email.smtpPort,
        secure: email.smtpPort === 465,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        auth: {
          user: email.smtpUser,
          pass: email.smtpPass,
        },
      });
      return this.transporter;
    }
    return null;
  }

  isPlaceholder(val = '') {
    const s = String(val).toLowerCase();
    return !s || s.includes('your_') || s.includes('yourverifieddomain.com');
  }

  /**
   * Main email dispatch handler: tries Resend HTTPS API, then SMTP,
   * and falls back to non-blocking logging when email is not configured or in tests.
   */
  async sendMail({ to, subject, html, text }) {
    if (process.env.NODE_ENV === 'test') {
      return { success: true, provider: 'test_skipped' };
    }

    if (config.email.brevoApiKey && !this.isPlaceholder(config.email.brevoApiKey)) {
      const brevoResult = await this.sendViaBrevoHttp({ to, subject, html, text });
      if (brevoResult?.success) {
        return brevoResult;
      }
    }

    if (config.email.gmailWebhookUrl && !this.isPlaceholder(config.email.gmailWebhookUrl)) {
      const webhookResult = await this.sendViaGmailWebhook({ to, subject, html, text });
      if (webhookResult?.success) {
        return webhookResult;
      }
    }

    if (config.email.providerApiKey && !this.isPlaceholder(config.email.providerApiKey)) {
      const resendResult = await this.sendViaResendHttp({ to, subject, html, text });
      if (resendResult?.success) {
        return resendResult;
      }
    }

    const transporter = this.getTransporter();
    if (
      transporter &&
      !this.isPlaceholder(config.email.smtpHost) &&
      !this.isPlaceholder(config.email.smtpUser) &&
      !this.isPlaceholder(config.email.smtpPass)
    ) {
      try {
        const fromAddress = !this.isPlaceholder(config.email.from)
          ? config.email.from
          : config.email.smtpUser;
        await transporter.sendMail({ from: fromAddress, to, subject, text, html });
        return { success: true, provider: 'smtp' };
      } catch (err) {
        console.warn(`[EmailService] SMTP send failed (code=${err.code || 'unknown'}): ${err.message}`);
        return { success: false, provider: 'smtp', error: err.message };
      }
    }

    console.log('[EmailService] Email not configured; dispatch skipped.');
    return { success: true, provider: 'unconfigured_skipped' };
  }

  escapeHtml(value = '') {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Sends an email verification link and 6-digit OTP to the user.
   */
  async sendVerificationEmail({ to, name, token, code }) {
    const safeName = this.escapeHtml(name || 'there');
    const safeCode = this.escapeHtml(code || '');
    const subject = `${code} is your HealthCopilot verification code`;
    const text = `Hello ${name || 'there'},\n\nYour HealthCopilot verification code is: ${code}\n\nThis code is single-use and expires in 5 minutes.\nNever share this code with anyone. If you did not sign up for HealthCopilot, you can safely ignore this email.`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 28px; color: #0f172a; background: #ffffff; border-radius: 14px; border: 1px solid #e5e7eb;">
        <div style="font-size: 16px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em; margin-bottom: 20px;">
          Health<span style="color: #0f766e;">Copilot</span>
        </div>
        <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 10px;">Verify your email address</h2>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #475569;">Hello ${safeName}, enter the 6-digit code below to finish verifying your email and activate your account.</p>
        <div style="margin: 22px 0; padding: 18px; text-align: center; background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 700; letter-spacing: 10px; color: #0f766e;">
          ${safeCode}
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">This code expires in <strong>5 minutes</strong> and can only be used once.</p>
        <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">For your security, never share this code with anyone. If you did not request this email, you can safely ignore it.</p>
      </div>
    `.trim();
    return this.sendMail({ to, subject, text, html });
  }

  async sendPasswordResetEmail({ to, name, token, code }) {
    const safeName = this.escapeHtml(name || 'there');
    const safeCode = this.escapeHtml(code || '');
    const baseUrl = (config.clientUrl || 'http://localhost').replace(/\/+$/, '');
    const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token || '')}&email=${encodeURIComponent(to || '')}`;
    const subject = `${code} is your HealthCopilot password reset code`;
    const text = `Hello ${name || 'there'},\n\nYour password reset 6-digit code is: ${code}\n\nOr reset your password using this link:\n${resetUrl}\n\nThis code and link expire in 1 hour. Never share this code with anyone.`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 28px; color: #0f172a; background: #ffffff; border-radius: 14px; border: 1px solid #e5e7eb;">
        <div style="font-size: 16px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em; margin-bottom: 20px;">
          Health<span style="color: #0f766e;">Copilot</span>
        </div>
        <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 10px;">Reset your password</h2>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #475569;">Hello ${safeName}, use the 6-digit code below or click the button to create a new password.</p>
        <div style="margin: 20px 0; padding: 16px; text-align: center; background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 30px; font-weight: 700; letter-spacing: 10px; color: #0f766e;">
          ${safeCode}
        </div>
        <div style="text-align: center; margin: 22px 0;">
          <a href="${this.escapeHtml(resetUrl)}" style="display: inline-block; padding: 11px 22px; background: #0f766e; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; border-radius: 8px;">Reset Password</a>
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">This code and link expire in <strong>1 hour</strong> and can only be used once.</p>
        <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">For your security, never share this code with anyone. If you did not request a reset, you can safely ignore this email.</p>
      </div>
    `.trim();
    return this.sendMail({ to, subject, text, html });
  }

  async sendGenericEmail({ to, subject, text, html }) {
    const safeSubject = this.escapeHtml(subject || '');
    const safeText = this.escapeHtml(text || '');
    const defaultHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
        <h2 style="color: #0284c7; margin-top: 0;">${safeSubject}</h2>
        <div style="line-height: 1.6; white-space: pre-line;">${safeText}</div>
      </div>
    `.trim();

    return this.sendMail({
      to,
      subject,
      text,
      html: html || defaultHtml,
    });
  }
}

module.exports = new EmailService();
