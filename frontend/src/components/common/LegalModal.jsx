import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, FileText, PhoneCall } from 'lucide-react';

const LegalModal = ({ isOpen, onClose, initialTab = 'privacy' }) => {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab || 'privacy');
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tab === 'privacy' ? 'Privacy Notice' : 'Terms and Health Safety'}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '640px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.1rem 1.4rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.42rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: tab === 'privacy' ? 'var(--primary-light)' : 'transparent',
                color: tab === 'privacy' ? 'var(--primary)' : 'var(--text-muted)',
              }}
            >
              <ShieldCheck size={15} /> Privacy Notice
            </button>
            <button
              type="button"
              onClick={() => setTab('terms')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.42rem 0.85rem',
                borderRadius: '8px',
                border: 'none',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: tab === 'terms' ? 'var(--primary-light)' : 'transparent',
                color: tab === 'terms' ? 'var(--primary)' : 'var(--text-muted)',
              }}
            >
              <FileText size={15} /> Terms &amp; Safety
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-subtle)',
              padding: '0.3rem',
              display: 'flex',
            }}
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <div style={{
          padding: '1.35rem 1.5rem',
          overflowY: 'auto',
          fontSize: '0.87rem',
          lineHeight: 1.65,
          color: '#334155',
        }}>
          {tab === 'privacy' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  1. Your records stay separated
                </h4>
                <p style={{ margin: 0 }}>
                  Every account and family member profile stores documents, lab values, medications, appointments, timeline events, and chat history separately. No other user can access your files or conversations.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  2. How AI analysis &amp; email work
                </h4>
                <p style={{ margin: 0 }}>
                  When you upload a report, ask a health question, or listen to a reply, only the content needed for that request is sent securely to the configured AI service to generate explanations, extract lab rows, or synthesize audio. Verification and password-reset emails are delivered via the configured email service.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  3. Security practices
                </h4>
                <p style={{ margin: 0 }}>
                  Passwords are encrypted before storage, sessions are protected inside private browser cookies, and uploaded medical files are only served to the authenticated account owner.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  4. You control your data
                </h4>
                <p style={{ margin: 0 }}>
                  You can delete individual documents, medications, visits, or conversations anytime—or permanently erase your entire account and all uploaded files from Profile Settings.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  1. Informational companion only
                </h4>
                <p style={{ margin: 0 }}>
                  HealthCopilot helps you organize medical documents, track biomarkers, and prepare questions for your clinician. It does <strong>not</strong> diagnose medical conditions, prescribe treatments, or replace professional medical advice.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  2. Double-check extracted details
                </h4>
                <p style={{ margin: 0 }}>
                  AI-extracted lab numbers, reference ranges, and medication instructions can occasionally misread blurry or handwritten photos. Always verify dosages and critical values against your original prescription or lab printout before acting on them.
                </p>
              </div>
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                display: 'flex',
                gap: '0.65rem',
                alignItems: 'flex-start',
              }}>
                <PhoneCall size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '0.83rem', lineHeight: 1.55 }}>
                  <strong>Emergencies &amp; crisis support:</strong> For urgent warning signs (chest pain, trouble breathing, severe bleeding, stroke symptoms), call <strong>112</strong> (India) or <strong>911</strong> (US) immediately. For emotional distress, reach <strong>Tele-MANAS 14416</strong> / <strong>1800-891-4416</strong> (India) or <strong>988</strong> (US).
                </div>
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', color: '#0f172a', fontSize: '0.96rem' }}>
                  3. Account responsibility
                </h4>
                <p style={{ margin: 0 }}>
                  Only upload medical records belonging to you or family members whose care you are authorized to manage. Keep your sign-in email and password secure.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '0.85rem 1.4rem',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'flex-end',
          backgroundColor: '#f8fafc',
        }}>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary btn-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
