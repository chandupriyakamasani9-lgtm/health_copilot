import React from 'react';
import { FileText, Pill, Calendar, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import useLanguage from '../../hooks/useLanguage';

const HealthStats = ({
  stats = {
    documents: 0,
    medications: 0,
    appointments: 0,
    totalLabResults: 0,
    abnormalLabs: 0,
  },
}) => {
  const { t, isTelugu } = useLanguage();
  const hasFlags = (stats.abnormalLabs || 0) > 0;

  const cards = [
    {
      title: t('dashboard.totalDocuments', 'Documents'),
      count: stats.documents || 0,
      icon: FileText,
      link: '/documents',
      meta: isTelugu ? 'సురక్షిత ఫైళ్లు' : 'uploaded',
      metaTone: 'neutral',
    },
    {
      title: t('dashboard.labResultsRecorded', 'Lab Results'),
      count: stats.totalLabResults || 0,
      icon: Activity,
      link: '/trends',
      meta: hasFlags
        ? (isTelugu ? `${stats.abnormalLabs} హెచ్చరికలు` : `${stats.abnormalLabs} out of range`)
        : (isTelugu ? 'అన్నీ సాధారణం' : 'all within range'),
      metaTone: hasFlags ? 'danger' : 'success',
    },
    {
      title: t('dashboard.activeMedications', 'Active Medications'),
      count: stats.medications || 0,
      icon: Pill,
      link: '/medications',
      meta: isTelugu ? 'ప్రస్తుత మందులు' : 'prescribed',
      metaTone: 'neutral',
    },
    {
      title: t('dashboard.upcomingAppointments', 'Upcoming Visits'),
      count: stats.appointments || 0,
      icon: Calendar,
      link: '/appointments',
      meta: stats.overdueFollowups > 0
        ? (isTelugu ? `${stats.overdueFollowups} పెండింగ్` : `${stats.overdueFollowups} overdue`)
        : (isTelugu ? 'షెడ్యూల్' : 'scheduled'),
      metaTone: stats.overdueFollowups > 0 ? 'warning' : 'neutral',
    },
  ];

  const getToneStyle = (tone) => {
    if (tone === 'danger') return { color: '#b91c1c', backgroundColor: '#fef2f2', border: '1px solid #fee2e2' };
    if (tone === 'warning') return { color: '#b45309', backgroundColor: '#fffbeb', border: '1px solid #fef3c7' };
    if (tone === 'success') return { color: '#047857', backgroundColor: '#ecfdf5', border: '1px solid #d1fae5' };
    return { color: '#64748b', backgroundColor: '#f8fafc', border: '1px solid #eef0f3' };
  };

  return (
    <div className="dashboard-kpi-grid">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <Link
            key={idx}
            to={card.link}
            className="card"
            style={{
              textDecoration: 'none',
              padding: '1.05rem 1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: 500,
                color: 'var(--text-muted)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {card.title}
              </span>
              <Icon size={15} color="#94a3b8" strokeWidth={2} style={{ flexShrink: 0 }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="tabular" style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}>
                {card.count}
              </span>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '0.16rem 0.5rem',
                borderRadius: '999px',
                whiteSpace: 'nowrap',
                ...getToneStyle(card.metaTone),
              }}>
                {card.meta}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default HealthStats;
