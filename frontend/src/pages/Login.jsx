import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  HeartPulse,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import AuthShell from '../components/auth/AuthShell';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [showSignupHint, setShowSignupHint] = useState(false);
  const [successMsg, setSuccessMsg] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('deleted') === '1'
        ? 'Your account and all associated health records have been permanently deleted.'
        : '';
    } catch {
      return '';
    }
  });

  const { user, login, googleLogin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const rawFrom = location.state?.from?.pathname;
  const from = rawFrom && rawFrom !== '/login' && rawFrom !== '/register' ? rawFrom : '/dashboard';

  const validateEmailFormat = (val) => {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val.trim());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setUnverifiedEmail('');
    setShowSignupHint(false);
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (!validateEmailFormat(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    try {
      setIsLoading(true);
      await login(cleanEmail, password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED' || err.errorCode === 'EMAIL_NOT_VERIFIED' || err.status === 403) {
        setUnverifiedEmail(err.details?.email || cleanEmail);
        setErrorMsg(
          err.message || 'Please verify your email address with the 6-digit code before signing in.'
        );
      } else {
        setErrorMsg(err.message || 'Invalid email or password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (idToken) => {
    setErrorMsg('');
    setUnverifiedEmail('');
    setShowSignupHint(false);
    setSuccessMsg('');

    try {
      setIsGoogleLoading(true);
      await googleLogin(idToken, 'login');
      navigate(from, { replace: true });
    } catch (err) {
      if (err.status === 404) {
        setShowSignupHint(true);
      }
      setErrorMsg(err.message || 'Google sign-in failed. Please try again or use your password.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleError = (msg) => {
    setErrorMsg(msg);
  };

  if (user && !isLoading && !isGoogleLoading) {
    return (
      <AuthShell
        title="Already signed in"
        subtitle="You already have an active session open in this browser"
        footer="Informational assistant only. Does not provide medical diagnosis."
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
            onClick={() => navigate(from, { replace: true })}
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
              setSuccessMsg('');
            }}
          >
            Sign out &amp; switch account
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your private health records and assistant"
      footer="Informational assistant only. Does not provide medical diagnosis."
    >
          <ErrorMessage message={errorMsg} onDismiss={() => { setErrorMsg(''); setUnverifiedEmail(''); setShowSignupHint(false); }} />

          {showSignupHint && (
            <div style={{
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              marginTop: '-0.5rem',
              backgroundColor: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: '8px',
              fontSize: '0.85rem',
              color: '#0c4a6e',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
            }}>
              <span>New to HealthCopilot?</span>
              <Link to="/register" style={{ fontWeight: 700, color: '#0369a1', whiteSpace: 'nowrap' }}>
                Create an account →
              </Link>
            </div>
          )}

          {unverifiedEmail && (
            <div style={{
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              marginTop: '-0.5rem',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '8px',
              fontSize: '0.85rem',
              color: '#92400e',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
            }}>
              <span>Email not verified yet.</span>
              <Link
                to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                style={{ fontWeight: 700, color: '#0369a1', whiteSpace: 'nowrap' }}
              >
                Verify email →
              </Link>
            </div>
          )}

          {successMsg && (
            <div style={{
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '8px',
              color: '#065f46',
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}>
              <CheckCircle2 size={16} color="#059669" />
              <span>{successMsg}</span>
            </div>
          )}


          {/* Google Sign-In Button */}
          <div style={{ marginBottom: '1.5rem' }}>
            <GoogleSignInButton
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              disabled={isLoading || isGoogleLoading}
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
            <span style={{ padding: '0 0.75rem' }}>or sign in with email</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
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
                  id="login-email"
                  type="email"
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading || isGoogleLoading}
                  required
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <label className="form-label" htmlFor="login-password" style={{ margin: 0 }}>Password</label>
                <Link to="/forgot-password" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Forgot password?</Link>
              </div>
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
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.25rem' }}>
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
                fontSize: '0.85rem',
                color: 'var(--text-main)',
                userSelect: 'none',
              }}>
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                />
                Remember me on this device (7 days)
              </label>
            </div>

            <Button
              id="login-submit-btn"
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              disabled={isGoogleLoading}
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              Sign In <ArrowRight size={18} />
            </Button>
          </form>

          <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.875rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Don&apos;t have an account? </span>
            <Link to="/register" style={{ fontWeight: 600 }}>Create an account</Link>
          </div>
    </AuthShell>
  );
};

export default Login;
