import api from './api';

export const authService = {
  async register(data) {
    return await api.post('/auth/register', data);
  },

  async login(credentials) {
    return await api.post('/auth/login', credentials);
  },

  async googleAuth(credential, mode = 'login') {
    const payload =
      credential && typeof credential === 'object'
        ? { ...credential, mode }
        : { idToken: credential, mode };
    return await api.post('/auth/google', payload);
  },

  async verifyEmail({ token, code, email }) {
    return await api.post('/auth/verify-email', { token, code, email });
  },

  async resendVerification(email) {
    return await api.post('/auth/resend-verification', { email });
  },

  async resendOtp(email) {
    return await api.post('/auth/resend-otp', { email });
  },

  async forgotPassword(email) {
    return await api.post('/auth/forgot-password', { email });
  },

  async resetPassword({ token, code, email, password, confirmPassword }) {
    return await api.post('/auth/reset-password', { token, code, email, password, confirmPassword });
  },

  async getMe() {
    return await api.get('/auth/me');
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Continue even if network error on logout
    }
  },
};

export default authService;
