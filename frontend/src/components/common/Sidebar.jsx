import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  FileText,
  Pill,
  Calendar,
  Clock,
  HeartPulse,
  LogOut,
  X,
  TrendingUp,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useLanguage from '../../hooks/useLanguage';

const Sidebar = ({ isOpen, onClose }) => {
  const { logout, user } = useAuth();
  const { t } = useLanguage();

  const primaryItems = [
    { name: t('nav.dashboard', 'Dashboard'), path: '/dashboard', icon: LayoutDashboard },
    { name: t('nav.assistant', 'AI Assistant'), path: '/assistant', icon: Bot },
    { name: t('nav.documents', 'Documents'), path: '/documents', icon: FileText },
    { name: t('nav.trends', 'Trends'), path: '/trends', icon: TrendingUp },
    { name: t('nav.medications', 'Medications'), path: '/medications', icon: Pill },
    { name: t('nav.appointments', 'Appointments'), path: '/appointments', icon: Calendar },
    { name: t('nav.timeline', 'Timeline'), path: '/timeline', icon: Clock },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        {/* Brand Header */}
        <div style={{
          height: 'var(--header-height)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.15rem',
          borderBottom: '1px solid var(--border-subtle)',
        }}>
          <Link
            to="/dashboard"
            onClick={onClose}
            style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}
          >
            <div style={{
              backgroundColor: 'var(--primary)',
              color: '#ffffff',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <HeartPulse size={17} strokeWidth={2.2} />
            </div>
            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.025em' }}>
              Health<span style={{ color: 'var(--primary)' }}>Copilot</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="mobile-close-btn"
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        {/* Workspace Navigation */}
        <nav style={{ padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.15rem', flex: 1, overflowY: 'auto' }}>
          <div style={{
            fontSize: '0.66rem',
            fontWeight: 600,
            color: 'var(--text-subtle)',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            padding: '0 0.7rem 0.5rem',
          }}>
            Workspace
          </div>
          {primaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.52rem 0.7rem',
                  borderRadius: '8px',
                  color: isActive ? 'var(--primary)' : '#475569',
                  backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.86rem',
                  textDecoration: 'none',
                  transition: 'background-color 0.14s ease, color 0.14s ease',
                })}
              >
                <Icon size={16} strokeWidth={2} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.45rem 0.5rem',
            borderRadius: '8px',
          }}>
            <Link
              to="/profile"
              onClick={onClose}
              title={t('nav.profile', 'Profile & Settings')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                overflow: 'hidden',
                textDecoration: 'none',
                flex: 1,
                minWidth: 0,
              }}
            >
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
                fontSize: '0.78rem',
                flexShrink: 0,
              }}>
                {user?.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div style={{ overflow: 'hidden' }}>
                <p style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', margin: 0, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {user?.name || 'Patient'}
                </p>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', margin: 0, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {t('nav.profile', 'Profile & Settings')}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={logout}
              title={t('nav.logout', 'Sign Out')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-subtle)',
                padding: '0.35rem',
                display: 'flex',
                borderRadius: '6px',
                transition: 'color 0.14s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--danger)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-subtle)'; }}
              aria-label={t('nav.logout', 'Sign Out')}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
