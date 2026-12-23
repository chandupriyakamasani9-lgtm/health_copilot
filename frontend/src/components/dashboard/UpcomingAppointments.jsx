import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowUpRight, Clock } from 'lucide-react';
import useLanguage from '../../hooks/useLanguage';

const UpcomingAppointments = ({ appointments = [] }) => {
  const { t, isTelugu } = useLanguage();

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.95rem 1.25rem',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <h3 style={{ fontSize: '0.92rem', fontWeight: 600, margin: 0, color: 'var(--text-main)' }}>
          {t('dashboard.upcomingAppointmentsTitle', 'Upcoming Visits')}
        </h3>
        <Link
          to="/appointments"
          style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--primary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.2rem',
          }}
        >
          {isTelugu ? 'నిర్వహించండి' : 'Manage'} <ArrowUpRight size={13} />
        </Link>
      </div>

      {appointments.length === 0 ? (
        <div style={{ padding: '2rem 1.25rem', textAlign: 'center' }}>
          <Calendar size={24} color="#94a3b8" style={{ marginBottom: '0.45rem' }} />
          <p style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
            {isTelugu ? 'రాబోయే అపాయింట్‌మెంట్లు లేవు' : 'No upcoming visits'}
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
            {isTelugu ? 'వైద్యుల సందర్శనలను ట్రాక్ చేయండి' : 'Track consultations and follow-ups.'}
          </p>
          <Link to="/appointments" className="btn btn-secondary btn-sm">
            {isTelugu ? 'షెడ్యూల్ చేయండి' : 'Schedule Visit'}
          </Link>
        </div>
      ) : (
        <div>
          {appointments.map((apt, idx) => {
            const d = new Date(apt.date);
            const month = d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase();
            const day = d.getDate();

            return (
              <div
                key={apt._id}
                style={{
                  padding: '0.8rem 1.25rem',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.8rem',
                }}
              >
                <div style={{
                  width: '40px',
                  height: '42px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-light)',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  lineHeight: 1.05,
                }}>
                  <span style={{ fontSize: '0.6rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.04em' }}>
                    {month}
                  </span>
                  <span className="tabular" style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {day}
                  </span>
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {apt.doctorName}
                  </div>
                  <div style={{
                    fontSize: '0.74rem',
                    color: 'var(--text-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {apt.specialty || 'General Practitioner'}
                  </div>
                </div>

                <div className="tabular" style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.74rem',
                  fontWeight: 500,
                  color: 'var(--text-muted)',
                  flexShrink: 0,
                }}>
                  <Clock size={12} color="#94a3b8" />
                  {apt.time}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UpcomingAppointments;
