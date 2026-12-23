import React from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';

const AuthShell = ({ title, subtitle, children, footer }) => {
  return (
    <div className="auth-split">
      {/* Editorial Photography Left Panel */}
      <div className="auth-visual-panel">
        <img
          src="/auth-calm.jpg"
          alt="Calm sunlit wellness interior"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.35) 0%, rgba(15, 23, 42, 0.12) 45%, rgba(12, 54, 51, 0.84) 100%)',
          }}
        />

        {/* Brand Mark */}
        <Link
          to="/"
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.6rem',
            textDecoration: 'none',
            width: 'fit-content',
          }}
        >
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            color: '#0f766e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <HeartPulse size={20} strokeWidth={2.2} />
          </div>
          <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
            HealthCopilot
          </span>
        </Link>

        {/* Bottom Calm Promise */}
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '420px' }}>
          <h2 style={{
            fontSize: '1.85rem',
            fontWeight: 700,
            color: '#ffffff',
            lineHeight: 1.2,
            letterSpacing: '-0.025em',
            margin: '0 0 0.75rem',
          }}>
            Your family&apos;s medical history, organized with quiet care.
          </h2>
          <p style={{ color: 'rgba(255, 255, 255, 0.86)', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
            Understand lab reports clearly, keep medications and visits together, and get compassionate AI explanations grounded strictly in your records.
          </p>
        </div>
      </div>

      {/* Form Column */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '2.5rem 1.5rem',
        backgroundColor: '#fafaf9',
      }}>
        <div style={{ width: '100%', maxWidth: '430px' }} className="animate-fade-in">
          <div style={{ marginBottom: '1.6rem' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.1rem',
                textDecoration: 'none',
              }}
            >
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#0f766e',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <HeartPulse size={18} />
              </div>
              <span style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                Health<span style={{ color: '#0f766e' }}>Copilot</span>
              </span>
            </Link>

            <h1 style={{ fontSize: '1.55rem', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.025em', margin: '0 0 0.3rem' }}>
              {title}
            </h1>
            {subtitle && (
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
                {subtitle}
              </p>
            )}
          </div>

          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
          }}>
            {children}
          </div>

          {footer && (
            <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.76rem', color: '#94a3b8' }}>
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthShell;
