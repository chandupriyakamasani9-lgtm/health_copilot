import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { ShieldAlert } from 'lucide-react';
import useLanguage from '../../hooks/useLanguage';

const Layout = ({ children, pageTitle = 'Dashboard' }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="app-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="app-main">
        <Navbar onOpenSidebar={() => setSidebarOpen(true)} pageTitle={pageTitle} />

        <main className="app-content animate-fade-in">
          {children}

          {/* Persistent Minimal Healthcare Advisory Footer */}
          <footer style={{
            marginTop: '2.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.78rem',
            color: 'var(--text-subtle)',
          }}>
            <ShieldAlert size={14} color="var(--text-subtle)" style={{ flexShrink: 0 }} />
            <span>
              <strong style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t('disclaimer.title', 'Advisory:')}</strong>{' '}
              {t('disclaimer.text', 'Informational tool only — not medical diagnosis or emergency care. Consult a licensed clinician.')}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default Layout;
