import React, { useState, useEffect } from 'react';
import Layout from '../components/common/Layout';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import useAuth from '../hooks/useAuth';
import useLanguage from '../hooks/useLanguage';
import profileService from '../services/profileService';
import { notify } from '../context/ToastContext';
import {
  User,
  Shield,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Globe,
  Download,
} from 'lucide-react';

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const { setLanguage, t } = useLanguage();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
    gender: user?.gender || '',
    preferredLanguage: user?.preferredLanguage || 'en',
  });

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmEmailInput, setConfirmEmailInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportData = async () => {
    try {
      setIsExporting(true);
      const exportPayload = await profileService.exportData();
      const jsonText = JSON.stringify(exportPayload, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateSlug = new Date().toISOString().split('T')[0];
      link.href = url;
      link.download = `health-copilot-export-${dateSlug}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify.success('Your health data export has been downloaded.');
    } catch (err) {
      notify.error(err.message || 'Failed to export your data.');
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        gender: user.gender || '',
        preferredLanguage: user.preferredLanguage || 'en',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLanguageChange = async (lang) => {
    setFormData((prev) => ({ ...prev, preferredLanguage: lang }));
    setLanguage(lang);
    try {
      setLoading(true);
      const res = await profileService.updateProfile({ preferredLanguage: lang });
      setUser(res.data.user);
      localStorage.setItem('health_copilot_user', JSON.stringify(res.data.user));
      setSuccessMsg(
        lang === 'te'
          ? t('profile.langSavedNotice', 'Default language set to Telugu (తెలుగు).')
          : t('profile.langSavedNoticeEn', 'Default language set to English.')
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update preferred language.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    try {
      setLoading(true);
      const res = await profileService.updateProfile(formData);
      setUser(res.data.user);
      localStorage.setItem('health_copilot_user', JSON.stringify(res.data.user));
      setSuccessMsg('Profile updated successfully.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const expectedEmail = (user?.email || '').trim().toLowerCase();
  const emailMatches = Boolean(expectedEmail) && confirmEmailInput.trim().toLowerCase() === expectedEmail;

  const openDeleteModal = () => {
    setConfirmEmailInput('');
    setDeleteModalOpen(true);
  };

  const handleDeleteAccount = async (e) => {
    if (e) e.preventDefault();
    if (!emailMatches) return;

    try {
      setIsDeleting(true);
      await profileService.deleteAccount();
      setDeleteModalOpen(false);
      await logout();
      window.location.href = '/login?deleted=1';
    } catch (err) {
      notify.error(err.message || 'Failed to delete account');
      setIsDeleting(false);
    }
  };

  return (
    <Layout pageTitle={t('profile.pageTitle', 'Profile & Settings')}>
      <div style={{ maxWidth: '760px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ marginBottom: '0.25rem' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.025em', margin: 0 }}>
            {t('profile.pageTitle', 'Profile & Privacy Settings')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '0.2rem' }}>
            {t('profile.subtitle', 'Manage your personal profile, language preferences, and data controls.')}
          </p>
        </div>

        <ErrorMessage message={errorMsg} onDismiss={() => setErrorMsg('')} />

        {successMsg && (
          <div
            style={{
              padding: '0.7rem 0.95rem',
              backgroundColor: '#ecfdf5',
              border: '1px solid #d1fae5',
              borderRadius: '8px',
              color: '#065f46',
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Profile Information */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.1rem' }}>
            <User size={17} color="var(--primary)" />
            <h3 style={{ fontSize: '0.98rem', fontWeight: 600, margin: 0 }}>
              {t('profile.infoSection', 'Personal Information')}
            </h3>
          </div>

          <form onSubmit={handleUpdate}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-name">{t('profile.fullName', 'Full Name')}</label>
                <input
                  id="profile-name"
                  type="text"
                  name="name"
                  className="form-input"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profile-email">{t('profile.email', 'Email Address')}</label>
                <input
                  id="profile-email"
                  type="email"
                  className="form-input"
                  value={user?.email || ''}
                  disabled
                  style={{ backgroundColor: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-dob">{t('profile.dob', 'Date of Birth')}</label>
                <input
                  id="profile-dob"
                  type="date"
                  name="dateOfBirth"
                  className="form-input"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profile-gender">{t('profile.gender', 'Gender')}</label>
                <select
                  id="profile-gender"
                  name="gender"
                  className="form-select"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="">{t('profile.genderPreferNot', 'Prefer not to say')}</option>
                  <option value="male">{t('profile.genderMale', 'Male')}</option>
                  <option value="female">{t('profile.genderFemale', 'Female')}</option>
                  <option value="other">{t('profile.genderOther', 'Other / Non-binary')}</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
              <Button type="submit" variant="primary" size="sm" isLoading={loading}>
                {t('profile.saveChanges', 'Save Changes')}
              </Button>
            </div>
          </form>
        </div>

        {/* Language Preferences */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Globe size={17} color="var(--primary)" /> {t('profile.langSection', 'Language Preferences')}
            </h3>
            <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
              {t('profile.langBadge', 'Bilingual AI')}
            </span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1rem' }}>
            {t('profile.langSubtitle', 'Select your default language for the interface, document summaries, and AI chat. Lab values, units, and medicine names always remain clinically accurate.')}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {[
              {
                code: 'en',
                title: t('profile.langEnglish', 'English'),
                desc: t('profile.langEnglishDesc', 'Standard English interface, summaries, and AI consultations.'),
              },
              {
                code: 'te',
                title: t('profile.langTelugu', 'తెలుగు (Telugu)'),
                desc: t('profile.langTeluguDesc', 'తెలుగులో యాప్, AI సంప్రదింపులు మరియు ఆరోగ్య సారాంశాలు.'),
              },
            ].map((lang) => {
              const selected = formData.preferredLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguageChange(lang.code)}
                  style={{
                    textAlign: 'left',
                    border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border-light)'}`,
                    backgroundColor: selected ? 'var(--primary-light)' : '#ffffff',
                    borderRadius: '10px',
                    padding: '0.9rem 1rem',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.14s ease, background-color 0.14s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.92rem', color: selected ? 'var(--primary)' : 'var(--text-main)' }}>
                      {lang.title}
                    </span>
                    {selected && <CheckCircle2 size={16} color="var(--primary)" />}
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                    {lang.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Security & Privacy */}
        <div className="card">
          <h3 style={{ fontSize: '0.98rem', fontWeight: 600, margin: '0 0 0.45rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={17} color="#059669" /> {t('profile.securitySection', 'Privacy & Data Isolation')}
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '0.9rem' }}>
            {t('profile.securitySubtitle', 'Your documents, lab measurements, prescriptions, and conversations are kept strictly separate for your account and each family profile. When you upload a report or ask a question, only the content needed for your request is processed securely by the AI service.')}
          </p>
          <div style={{
            padding: '0.75rem 0.95rem',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}>
            <Lock size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
            <span>Protected with encrypted passwords, private sessions, and verified email sign-in.</span>
          </div>
        </div>

        {/* Data Export (Portability) */}
        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div style={{ maxWidth: '480px' }}>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 600, margin: '0 0 0.25rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Download size={16} color="var(--primary)" /> Download My Data
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                Export a clean JSON copy of your profile, family profiles, lab summaries, medications, appointments, timeline, and chat history. Passwords and tokens are never included.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={Download}
              isLoading={isExporting}
              onClick={handleExportData}
            >
              Export JSON
            </Button>
          </div>
        </div>

        {/* Account Deletion */}
        <div className="card" style={{ borderColor: '#fecaca' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div style={{ maxWidth: '480px' }}>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#991b1b', margin: '0 0 0.25rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Trash2 size={16} color="#dc2626" /> Delete Account
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                Permanently erase your account, uploaded medical files, lab trends, medications, visits, chats, and family profiles. This action cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={openDeleteModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.95rem',
                borderRadius: '8px',
                border: '1px solid #fca5a5',
                backgroundColor: '#ffffff',
                color: '#b91c1c',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fef2f2'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <Trash2 size={14} /> Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Professional Account Deletion Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => !isDeleting && setDeleteModalOpen(false)}
        title="Permanently delete your account"
        maxWidth="480px"
      >
        <form onSubmit={handleDeleteAccount}>
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start',
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fee2e2',
            marginBottom: '1rem',
          }}>
            <AlertTriangle size={18} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '0.83rem', color: '#991b1b', lineHeight: 1.5 }}>
              <strong>This action is permanent and cannot be undone.</strong> Once confirmed, your access is revoked immediately and all data below is erased from our servers.
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', margin: '0 0 0.4rem' }}>
            What will be permanently deleted:
          </p>
          <ul style={{
            margin: '0 0 1.15rem',
            paddingLeft: '1.2rem',
            fontSize: '0.82rem',
            color: '#475569',
            lineHeight: 1.65,
          }}>
            <li>All uploaded medical PDFs, images, and stored files</li>
            <li>Structured lab results, summaries, and biomarker trends</li>
            <li>Medications, reminders, appointments, and health timeline</li>
            <li>AI assistant conversations and family member profiles</li>
            <li>Your login credentials and active sessions</li>
          </ul>

          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" htmlFor="confirm-delete-email" style={{ fontSize: '0.82rem' }}>
              To confirm, type <strong style={{ color: '#0f172a', userSelect: 'all' }}>{user?.email}</strong> below:
            </label>
            <input
              id="confirm-delete-email"
              type="text"
              className="form-input"
              placeholder={user?.email || 'your@email.com'}
              value={confirmEmailInput}
              onChange={(e) => setConfirmEmailInput(e.target.value)}
              disabled={isDeleting}
              autoComplete="off"
              autoFocus
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              disabled={!emailMatches || isDeleting}
              isLoading={isDeleting}
              icon={Trash2}
            >
              Permanently Delete Account
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default Profile;
