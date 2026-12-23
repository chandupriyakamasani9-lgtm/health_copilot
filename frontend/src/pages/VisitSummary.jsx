import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Printer,
  ArrowLeft,
  Bot,
  HeartPulse,
  Calendar,
  Pill,
  Activity,
  HelpCircle,
} from 'lucide-react';
import Layout from '../components/common/Layout';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import Button from '../components/common/Button';
import useAuth from '../hooks/useAuth';
import useProfile from '../hooks/useProfile';
import dashboardService from '../services/dashboardService';
import medicationService from '../services/medicationService';
import appointmentService from '../services/appointmentService';
import trendService from '../services/trendService';

const VisitSummary = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeProfile, loading: profileLoading } = useProfile();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryData, setSummaryData] = useState({
    labs: [],
    medications: [],
    appointments: [],
    trends: [],
    documents: [],
  });

  useEffect(() => {
    if (profileLoading) return;
    let cancelled = false;

    const loadSummary = async () => {
      try {
        setLoading(true);
        setError(null);
        const profileId = activeProfile?._id || null;
        const [dashRes, medRes, aptRes, trendRes] = await Promise.all([
          dashboardService.getDashboard({ patientProfileId: profileId }),
          medicationService.getMedications('ACTIVE', profileId),
          appointmentService.getAppointments('UPCOMING', 'ALL', profileId),
          trendService.getTrends(profileId),
        ]);
        if (cancelled) return;

        const d = dashRes?.data || {};
        const rawTrends = trendRes?.data?.trends ?? [];

        setSummaryData({
          labs: d.recentLabObservations || [],
          documents: d.recentDocuments || [],
          medications: medRes?.data?.medications || [],
          appointments: aptRes?.data?.appointments || [],
          trends: Array.isArray(rawTrends)
            ? rawTrends.filter((t) => Array.isArray(t?.measurements) && t.measurements.length > 0)
            : [],
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not build visit summary.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [activeProfile?._id, profileLoading]);

  const abnormalLabs = useMemo(
    () => summaryData.labs.filter((l) => l.abnormalFlag && String(l.abnormalFlag).toUpperCase() !== 'NORMAL'),
    [summaryData.labs]
  );

  const nextAppointment = summaryData.appointments[0] || null;

  const suggestedQuestions = useMemo(() => {
    const qs = [];
    abnormalLabs.slice(0, 3).forEach((lab) => {
      qs.push(
        `My recent ${lab.testName} was ${lab.result}${lab.unit ? ` ${lab.unit}` : ''} (${String(lab.abnormalFlag).toLowerCase()}${lab.referenceRange ? `, target ${lab.referenceRange}` : ''}). What does this mean in my overall context?`
      );
    });
    if (summaryData.medications.length > 0) {
      qs.push('Should I continue my current medications and doses as scheduled, or are any adjustments needed?');
    }
    if (summaryData.trends.some((t) => t.direction === 'WORSENING')) {
      qs.push('Some of my tracked lab markers have moved outside target range recently—what lifestyle steps or follow-up tests do you recommend?');
    }
    qs.push('When should I repeat my next routine blood tests?');
    return qs.slice(0, 5);
  }, [abnormalLabs, summaryData.medications.length, summaryData.trends]);

  const patientName = activeProfile?.name || user?.name || 'Patient';
  const generatedOn = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const getFlagColor = (flag = 'NORMAL') => {
    const f = String(flag).toUpperCase();
    if (f === 'HIGH' || f === 'CRITICAL' || f === 'ELEVATED' || f === 'ABNORMAL') {
      return { bg: '#fef2f2', color: '#b91c1c' };
    }
    if (f === 'LOW') {
      return { bg: '#f0f9ff', color: '#0369a1' };
    }
    return { bg: '#ecfdf5', color: '#047857' };
  };

  return (
    <Layout pageTitle="Doctor Visit Summary">
      {/* Screen-only toolbar */}
      <div
        className="no-print"
        style={{
          maxWidth: '860px',
          margin: '0 auto 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            icon={Bot}
            onClick={() => navigate('/assistant', {
              state: {
                initialPrompt: `Help me personalize a short checklist for my next doctor visit based on my recent labs (${abnormalLabs.map((l) => `${l.testName}: ${l.result}`).join(', ') || 'all listed'}) and active medications (${summaryData.medications.map((m) => `${m.name} ${m.dosage}`).join(', ') || 'none listed'}).`,
              },
            })}
          >
            Personalize with AI
          </Button>
          <Button variant="primary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print / Save as PDF
          </Button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <Loader message="Preparing your printable clinical summary..." />
      ) : (
        <article
          className="visit-summary-sheet"
          style={{
            maxWidth: '860px',
            margin: '0 auto',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-light)',
            borderRadius: '14px',
            padding: '2rem 2.25rem',
            boxShadow: 'var(--shadow-sm)',
            color: '#0f172a',
          }}
        >
          {/* Sheet Header */}
          <header style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingBottom: '1.15rem',
            borderBottom: '2px solid #0f766e',
            marginBottom: '1.4rem',
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#0f766e', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                <HeartPulse size={16} />
                <span>HEALTHCOPILOT · VISIT PREPARATION SUMMARY</span>
              </div>
              <h1 style={{ fontSize: '1.55rem', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>
                {patientName}
              </h1>
              <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.25rem' }}>
                {activeProfile?.relationship || 'Self'}
                {activeProfile?.bloodGroup ? ` · Blood Group: ${activeProfile.bloodGroup}` : ''}
                {activeProfile?.age ? ` · Age: ${activeProfile.age}` : ''}
                {activeProfile?.gender ? ` · ${activeProfile.gender}` : ''}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#64748b' }}>
              <div style={{ fontWeight: 600, color: '#0f172a' }}>Generated on</div>
              <div>{generatedOn}</div>
            </div>
          </header>

          {/* Upcoming Visit */}
          {nextAppointment && (
            <section style={{
              backgroundColor: '#f0f7f5',
              border: '1px solid #cce7e0',
              borderRadius: '10px',
              padding: '0.9rem 1.15rem',
              marginBottom: '1.4rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.8rem',
            }}>
              <Calendar size={18} color="#0f766e" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', lineHeight: 1.45 }}>
                <strong style={{ color: '#0f172a' }}>Upcoming Visit:</strong>{' '}
                {nextAppointment.doctorName} ({nextAppointment.specialty || 'Consultation'}) —{' '}
                <span className="tabular">
                  {new Date(nextAppointment.date).toLocaleDateString()} at {nextAppointment.time}
                </span>
                {nextAppointment.location ? ` · ${nextAppointment.location}` : ''}
              </div>
            </section>
          )}

          {/* Lab Highlights */}
          <section style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#0f172a' }}>
              <Activity size={16} color="#0f766e" />
              Recent Laboratory Results ({summaryData.labs.length})
              {abnormalLabs.length > 0 && (
                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#b91c1c', backgroundColor: '#fef2f2', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                  {abnormalLabs.length} outside range
                </span>
              )}
            </h2>

            {summaryData.labs.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                No laboratory values recorded yet for this profile.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="clinical-table" style={{ fontSize: '0.82rem' }}>
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Result</th>
                      <th>Reference</th>
                      <th>Status</th>
                      <th>Source Report</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryData.labs.slice(0, 15).map((obs, i) => {
                      const c = getFlagColor(obs.abnormalFlag);
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 600 }}>{obs.testName}</td>
                          <td className="tabular" style={{ fontWeight: 600 }}>
                            {obs.result}{obs.unit ? ` ${obs.unit}` : ''}
                          </td>
                          <td className="tabular" style={{ color: '#64748b' }}>
                            {obs.referenceRange || '—'}
                          </td>
                          <td>
                            <span style={{
                              display: 'inline-block',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '0.14rem 0.45rem',
                              borderRadius: '999px',
                              backgroundColor: c.bg,
                              color: c.color,
                            }}>
                              {obs.abnormalFlag || 'NORMAL'}
                            </span>
                          </td>
                          <td style={{ color: '#64748b' }}>{obs.documentName || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Active Medications */}
          <section style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#0f172a' }}>
              <Pill size={16} color="#0f766e" />
              Active Medications ({summaryData.medications.length})
            </h2>

            {summaryData.medications.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                No active medications currently recorded.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="clinical-table" style={{ fontSize: '0.82rem' }}>
                  <thead>
                    <tr>
                      <th>Medication</th>
                      <th>Dosage</th>
                      <th>Schedule</th>
                      <th>Reminders</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryData.medications.map((med) => (
                      <tr key={med._id}>
                        <td style={{ fontWeight: 600 }}>{med.name}</td>
                        <td>{med.dosage}</td>
                        <td>{med.frequency}</td>
                        <td className="tabular" style={{ color: '#64748b' }}>
                          {med.isReminderActive !== false && Array.isArray(med.reminderTimes) && med.reminderTimes.length > 0
                            ? med.reminderTimes.join(', ')
                            : 'Off'}
                        </td>
                        <td style={{ color: '#64748b' }}>{med.instructions || med.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Questions for Clinician */}
          <section style={{ marginBottom: '1.4rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#0f172a' }}>
              <HelpCircle size={16} color="#0f766e" />
              Questions to Discuss With Your Doctor
            </h2>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.85rem', lineHeight: 1.55, color: '#334155' }}>
              {suggestedQuestions.map((q, idx) => (
                <li key={idx}>{q}</li>
              ))}
            </ul>
          </section>

          {/* Footer Note */}
          <footer style={{
            paddingTop: '0.9rem',
            borderTop: '1px solid #e2e8f0',
            fontSize: '0.73rem',
            color: '#64748b',
            lineHeight: 1.5,
          }}>
            Generated for informational visit preparation from user-uploaded records. AI-extracted values should always be verified against original laboratory reports and prescriptions during your consultation.
          </footer>
        </article>
      )}
    </Layout>
  );
};

export default VisitSummary;
