import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  ArrowRight,
  HeartPulse,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import AuthShell from '../components/auth/AuthShell';
import LegalModal from '../components/common/LegalModal';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSigninHint, setShowSigninHint] = useState(false);
  const [legalTab, setLegalTab] = useState(null);

  const { user, register, googleLogin, logout } = useAuth();
  const navigate = useNavigate();

  const validateEmailFormat = (val) => {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val.trim());
  };

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: '' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

    switch (score) {
      case 1:
        return { score: 25, label: 'Weak', color: '#ef4444' };
      case 2:
        return { score: 50, label: 'Fair', color: '#f59e0b' };
      case 3:
        return { score: 75, label: 'Good', color: '#0284c7' };
      case 4:
        return { score: 100, label: 'Strong', color: '#10b981' };
      default:
        return { score: 0, label: 'Too short', color: '#ef4444' };
    }
  };

  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setShowSigninHint(false);

    if (!formData.name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!formData.email.trim()) {
      setErrorMsg('Please enter an email address.');
      return;
    }
    if (!validateEmailFormat(formData.email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (formData.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!formData.agreeTerms) {
      setErrorMsg('You must acknowledge the Healthcare Information Disclaimer.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await register(
        formData.name.trim(),
        formData.email.trim(),
        formData.password,
        formData.confirmPassword
      );

      if (res?.requiresVerification || !res?.token) {
        navigate(`/verify-email?email=${encodeURIComponent(formData.email.trim().toLowerCase())}`, {
          replace: true,
        });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      if (err.status === 409) {
        setShowSigninHint(true);
        setErrorMsg('An account with this email already exists. Please sign in instead.');
      } else {
        setErrorMsg(err.message || 'Registration failed. Please check your information.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (idToken) => {
    setErrorMsg('');
    setShowSigninHint(false);
    try {
      setIsGoogleLoading(true);
      await googleLogin(idToken, 'signup');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.status === 409) {
        setShowSigninHint(true);
      }
      setErrorMsg(err.message || 'Google registration failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleError = (msg) => {
    setErrorMsg(msg);
  };

  // If a session is already active, never silently redirect — ask explicitly
  if (user && !isLoading && !isGoogleLoading) {
    return (
      <AuthShell
        title="Already signed in"
        subtitle="An active session is currently open in this browser"
        footer="Informational health assistant only. Does not replace medical advice."
      >
        <div style={{
          padding: '1.15rem',
          borderRadius: '12px',
          backgroundColor: '#f8fafc',
          border: '1px solid var(--border-light)',
          marginBottom: '1.25rem',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            Signed in as
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
            {user.name}
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {user.email}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <Button
            variant="primary"
            size="lg"
            style={{ width: '100%' }}
            onClick={() => navigate('/dashboard', { replace: true })}
          >
            Continue to Dashboard <ArrowRight size={17} />
          </Button>
          <Button
            variant="secondary"
            size="lg"
            style={{ width: '100%' }}
            onClick={async () => {
              await logout();
              setErrorMsg('');
              setShowSigninHint(false);
            }}
          >
            Sign out &amp; create a new account
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organizing your health records in one calm, private place"
      footer="Informational health assistant only. Does not replace medical advice."
    >
          <ErrorMessage message={errorMsg} onDismiss={() => { setErrorMsg(''); setShowSigninHint(false); }} />

          {showSigninHint && (
            <div style={{
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              marginTop: '-0.5rem',
              backgroundColor: '#f0f7f5',
              border: '1px solid #cce7e0',
              borderRadius: '8px',
              fontSize: '0.85rem',
              color: '#0f172a',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
            }}>
              <span>Already have an account?</span>
              <Link to="/login" style={{ fontWeight: 700, color: '#0f766e', whiteSpace: 'nowrap' }}>
                Sign in instead →
              </Link>
            </div>
          )}

          {/* Google Sign-In Button */}
          <div style={{ marginBottom: '1.5rem' }}>
            <GoogleSignInButton
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              disabled={isLoading || isGoogleLoading}
              text="signup_with"
            />
          </div>

          {/* Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            margin: '1.5rem 0',
            color: 'var(--text-subtle)',
            fontSize: '0.8rem',
            fontWeight: 500,
          }}>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
            <span style={{ padding: '0 0.75rem' }}>or register with email</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-subtle)'
                  }}
                />
                <input
                  id="register-name"
                  type="text"
                  name="name"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={isLoading || isGoogleLoading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-email">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-subtle)'
                  }}
                />
                <input
                  id="register-email"
                  type="email"
                  name="email"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isLoading || isGoogleLoading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-password">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-subtle)'
                  }}
                />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  placeholder="At least 8 characters"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={8}
                  disabled={isLoading || isGoogleLoading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-subtle)',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {formData.password && (
                <div style={{ marginTop: '0.4rem' }}>
                  <div style={{
                    height: '4px',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '2px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${strength.score}%`,
                      height: '100%',
                      backgroundColor: strength.color,
                      transition: 'all 0.3s ease',
                    }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem', fontSize: '0.72rem', color: 'var(--text-subtle)' }}>
                    <span>Min 8 chars, letters & numbers</span>
                    <span style={{ color: strength.color, fontWeight: 600 }}>{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-confirm-password">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-subtle)'
                  }}
                />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  minLength={8}
                  disabled={isLoading || isGoogleLoading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-subtle)',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Healthcare Disclaimer Checkbox */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              margin: '1.25rem 0',
              padding: '0.75rem',
              background: '#f8fafc',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)'
            }}>
              <input
                id="register-terms"
                type="checkbox"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                disabled={isLoading || isGoogleLoading}
                style={{ marginTop: '0.2rem', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
              <label htmlFor="register-terms" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 1.45 }}>
                I acknowledge the{' '}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setLegalTab('privacy'); }}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, padding: 0, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}
                >
                  Privacy Notice
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setLegalTab('terms'); }}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, padding: 0, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}
                >
                  Terms &amp; Safety
                </button>
                , and understand Health Copilot does not provide medical diagnoses or emergency care.
              </label>
            </div>

            <Button
              id="register-submit-btn"
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              disabled={isGoogleLoading}
              style={{ width: '100%', marginBottom: '1rem' }}
            >
              Create Account <ArrowRight size={18} />
            </Button>
          </form>

          <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.875rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Already have an account? </span>
            <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
          </div>

          <LegalModal
            isOpen={Boolean(legalTab)}
            initialTab={legalTab || 'privacy'}
            onClose={() => setLegalTab(null)}
          />
    </AuthShell>
  );
};

export default Register;
