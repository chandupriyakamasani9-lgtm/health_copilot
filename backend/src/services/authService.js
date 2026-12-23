const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const {
  generateSecureToken,
  generateNumericCode,
  hashToken,
  hashOtp,
  verifyOtp,
} = require('../utils/cryptoTokens');
const emailService = require('./emailService');
const googleAuthService = require('./googleAuthService');
const patientProfileService = require('./patientProfileService');
const {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
  ForbiddenError,
  EmailNotVerifiedError,
} = require('../utils/errors');

const OTP_TTL_MS = (parseInt(process.env.OTP_EXPIRES_MINUTES, 10) || 5) * 60 * 1000;
const OTP_COOLDOWN_MS = (parseInt(process.env.OTP_COOLDOWN_SECONDS, 10) || 60) * 1000;
const MAX_OTP_ATTEMPTS = 5;

class AuthService {
  /**
   * Registers a new user in unverified state, hashes a 6-digit OTP + secure link token,
   * and emails the verification code. Account cannot log in until email OTP is verified.
   */
  async register({ name, email, password }) {
    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists (never overwrite password or take over existing accounts)
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ConflictError(
        'An account with this email already exists. Please sign in or verify your email.'
      );
    }

    // Hash password securely
    const hashedPassword = await hashPassword(password);
    const verificationOtp = generateNumericCode();
    const verificationOtpHash = hashOtp(verificationOtp);
    const { rawToken, hashedToken } = generateSecureToken();
    const verificationExpires = new Date(Date.now() + OTP_TTL_MS);

    // Create user in unverified state with hashed OTP credentials
    const newUser = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      isEmailVerified: false,
      authProvider: 'local',
      emailVerificationOtpHash: verificationOtpHash,
      emailVerificationCode: verificationOtpHash,
      emailVerificationToken: hashedToken,
      emailVerificationExpires: verificationExpires,
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: new Date(),
    });

    // Dispatch verification email with 6-digit OTP (non-blocking if email fails, user can resend)
    try {
      await emailService.sendVerificationEmail({
        to: normalizedEmail,
        name: newUser.name,
        token: rawToken,
        code: verificationOtp,
      });
    } catch (emailErr) {
      console.warn('[AuthService] Failed to send signup OTP email:', emailErr.message);
    }

    const response = {
      user: newUser.toJSON(),
      requiresVerification: true,
      email: normalizedEmail,
      message: 'Account created! Please enter the 6-digit verification code sent to your email.',
    };

    if (process.env.NODE_ENV !== 'production') {
      response.verificationOtp = verificationOtp;
      response.verificationToken = rawToken;
    }

    return response;
  }

  /**
   * Verifies an email strictly using a valid token link or 6-digit OTP code.
   * Enforces expiry, max failed attempts, constant-time OTP comparison, and single-use invalidation.
   */
  async verifyEmail({ token, code, email }) {
    const now = new Date();
    let user = null;

    if (code && email) {
      const normalizedEmail = email.trim().toLowerCase();
      user = await User.findOne({ email: normalizedEmail }).select(
        '+emailVerificationOtpHash +emailVerificationCode +emailVerificationToken +emailVerificationExpires +emailVerificationAttempts'
      );

      if (!user || !user.emailVerificationOtpHash || !user.emailVerificationExpires) {
        throw new BadRequestError('Verification code is invalid or has expired.');
      }

      if (user.emailVerificationExpires <= now) {
        throw new BadRequestError('Verification code has expired. Please request a new code.');
      }

      if ((user.emailVerificationAttempts || 0) >= MAX_OTP_ATTEMPTS) {
        throw new BadRequestError(
          'Maximum verification attempts exceeded. Please request a new code.'
        );
      }

      const isValidCode = verifyOtp(String(code).trim(), user.emailVerificationOtpHash);
      if (!isValidCode) {
        user.emailVerificationAttempts = (user.emailVerificationAttempts || 0) + 1;
        if (user.emailVerificationAttempts >= MAX_OTP_ATTEMPTS) {
          user.emailVerificationOtpHash = undefined;
          user.emailVerificationCode = undefined;
          user.emailVerificationToken = undefined;
          user.emailVerificationExpires = undefined;
        }
        await user.save();
        throw new BadRequestError('Invalid verification code.');
      }
    } else if (token) {
      const hashed = hashToken(token);
      user = await User.findOne({
        emailVerificationToken: hashed,
        emailVerificationExpires: { $gt: now },
      }).select(
        '+emailVerificationOtpHash +emailVerificationCode +emailVerificationToken +emailVerificationExpires +emailVerificationAttempts'
      );

      if (!user) {
        throw new BadRequestError('Verification token is invalid or has expired.');
      }
    } else {
      throw new BadRequestError('A valid verification token or email with 6-digit code is required.');
    }

    // Mark user verified and clear single-use verification tokens
    user.isEmailVerified = true;
    user.emailVerificationOtpHash = undefined;
    user.emailVerificationCode = undefined;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    user.emailVerificationAttempts = 0;
    await user.save();

    // Auto-provision primary family profile
    await patientProfileService.getProfiles(user._id);

    // Generate JWT token upon successful verification
    const loginToken = generateToken(user._id.toString(), { email: user.email });

    return {
      user: user.toJSON(),
      token: loginToken,
      message: 'Email verified successfully! You are now logged in.',
    };
  }

  /**
   * Generates fresh verification OTP and token credentials and dispatches email if configured.
   */
  async resendVerification({ email }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+emailVerificationLastSentAt'
    );

    if (user && !user.isEmailVerified) {
      if (
        user.emailVerificationLastSentAt &&
        Date.now() - user.emailVerificationLastSentAt.getTime() < OTP_COOLDOWN_MS
      ) {
        const waitSeconds = Math.ceil(
          (OTP_COOLDOWN_MS - (Date.now() - user.emailVerificationLastSentAt.getTime())) / 1000
        );
        throw new BadRequestError(
          `Please wait ${waitSeconds} seconds before requesting a new verification code.`
        );
      }

      const verificationOtp = generateNumericCode();
      const verificationOtpHash = hashOtp(verificationOtp);
      const { rawToken, hashedToken } = generateSecureToken();

      user.emailVerificationOtpHash = verificationOtpHash;
      user.emailVerificationCode = verificationOtpHash;
      user.emailVerificationToken = hashedToken;
      user.emailVerificationExpires = new Date(Date.now() + OTP_TTL_MS);
      user.emailVerificationAttempts = 0;
      user.emailVerificationLastSentAt = new Date();
      await user.save();

      await emailService.sendVerificationEmail({
        to: normalizedEmail,
        name: user.name,
        token: rawToken,
        code: verificationOtp,
      });
    }

    return {
      success: true,
      message: 'If an unverified account exists for this email, a fresh 6-digit verification code has been sent.',
    };
  }

  /**
   * Authenticates user with email and password.
   * Rejects unverified accounts with HTTP 403 EMAIL_NOT_VERIFIED.
   */
  async login({ email, password, rememberMe = true }) {
    const normalizedEmail = email.trim().toLowerCase();

    // Query user and select password + isEmailVerified
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +isEmailVerified'
    );
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    // If account was created exclusively with Google without a password
    if (!user.password && user.googleId) {
      throw new UnauthorizedError(
        'This account was created with Google. Please click "Continue with Google" to sign in.'
      );
    }

    // Compare password
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    // Strictly require verified email before granting a session
    if (!user.isEmailVerified) {
      throw new EmailNotVerifiedError(user.email);
    }

    // Generate JWT token
    const token = generateToken(user._id.toString(), { email: user.email });

    return {
      user: user.toJSON(),
      token,
      rememberMe: Boolean(rememberMe),
    };
  }

  /**
   * Authenticates a user via Google ID Token from Google Identity Services.
   */
  async googleAuth({ idToken, accessToken, mode = 'signup' }) {
    const googleUser = accessToken
      ? await googleAuthService.verifyAccessToken(accessToken)
      : await googleAuthService.verifyIdToken(idToken);
    const { googleId, email, emailVerified, name, avatar } = googleUser;

    if (!googleId) {
      throw new UnauthorizedError('Failed to verify Google identity.');
    }

    let user = await User.findOne({ googleId });

    if (user) {
      if (!user.isEmailVerified && emailVerified) {
        user.isEmailVerified = true;
        await user.save();
      }
      const token = generateToken(user._id.toString(), { email: user.email });
      return {
        user: user.toJSON(),
        token,
        isNewUser: false,
      };
    }

    if (email) {
      user = await User.findOne({ email });
      if (user) {
        if (!emailVerified) {
          throw new UnauthorizedError(
            'Google account email is not verified by Google. Cannot securely link account.'
          );
        }

        user.googleId = googleId;
        user.isEmailVerified = true;
        if (!user.avatar && avatar) user.avatar = avatar;
        await user.save();

        const token = generateToken(user._id.toString(), { email: user.email });
        return {
          user: user.toJSON(),
          token,
          isNewUser: false,
        };
      }
    }

    // Strict login mode: never auto-register unknown or deleted accounts
    if (mode !== 'signup') {
      throw new NotFoundError(
        'No account found for this Google email. Please create an account on the Sign Up page first.'
      );
    }

    const newUser = await User.create({
      name: name || 'Google User',
      email: email || `${googleId}@google.user`,
      googleId,
      avatar: avatar || '',
      isEmailVerified: Boolean(emailVerified),
      authProvider: 'google',
    });

    // Auto-provision primary family profile
    await patientProfileService.getProfiles(newUser._id);

    const token = generateToken(newUser._id.toString(), { email: newUser.email });

    return {
      user: newUser.toJSON(),
      token,
      isNewUser: true,
    };
  }

  /**
   * Initiates forgot-password flow.
   */
  async forgotPassword({ email }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericResponse = {
      message:
        'If an account exists with this email address, a password reset link has been sent.',
    };

    if (!user) {
      return genericResponse;
    }

    const { rawToken, hashedToken } = generateSecureToken();
    const resetCode = generateNumericCode();
    user.passwordResetToken = hashedToken;
    user.passwordResetCode = resetCode;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    await emailService.sendPasswordResetEmail({
      to: normalizedEmail,
      name: user.name,
      token: rawToken,
      code: resetCode,
    });

    return genericResponse;
  }

  /**
   * Resets password using valid token or 6-digit verification code.
   */
  async resetPassword({ token, code, email, password }) {
    let user;

    if (token) {
      const hashed = hashToken(token);
      user = await User.findOne({
        passwordResetToken: hashed,
        passwordResetExpires: { $gt: new Date() },
      }).select('+passwordResetToken +passwordResetExpires');
    } else if (code && email) {
      const normalizedEmail = email.trim().toLowerCase();
      user = await User.findOne({
        email: normalizedEmail,
        passwordResetCode: code.trim(),
        passwordResetExpires: { $gt: new Date() },
      }).select('+passwordResetToken +passwordResetCode +passwordResetExpires');
    }

    if (!user) {
      throw new BadRequestError(
        'Password reset link or verification code is invalid or has expired. Please request a new password reset.'
      );
    }

    user.password = await hashPassword(password);
    user.passwordResetToken = undefined;
    user.passwordResetCode = undefined;
    user.passwordResetExpires = undefined;
    user.isEmailVerified = true;
    await user.save();

    return {
      message: 'Password reset successful! You can now log in with your new password.',
    };
  }

  /**
   * Gets user profile by ID.
   */
  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found.');
    }
    return user.toJSON();
  }
}

module.exports = new AuthService();
