import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/common/Layout';
import HealthStats from '../components/dashboard/HealthStats';
import RecentDocuments from '../components/dashboard/RecentDocuments';
import UpcomingAppointments from '../components/dashboard/UpcomingAppointments';
import MedicationOverview from '../components/dashboard/MedicationOverview';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import dashboardService from '../services/dashboardService';
import useAuth from '../hooks/useAuth';
import useProfile from '../hooks/useProfile';
import useLanguage from '../hooks/useLanguage';
import { Bot, ArrowRight, ArrowUpRight, AlertTriangle, Printer } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { activeProfile, loading: profileLoading } = useProfile();
  const { t, isTelugu } = useLanguage();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quickQuestion, setQuickQuestion] = useState('');

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await dashboardService.getDashboard({ patientProfileId: activeProfile?._id });
      setData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
      setError(err.message || 'Failed to load health overview');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (profileLoading) return;
    fetchDashboardData();
  }, [activeProfile?._id, profileLoading]);

  const handleAskAI = (e) => {
    e.preventDefault();
    if (!quickQuestion.trim()) return;
    navigate('/assistant', { state: { initialPrompt: quickQuestion.trim() } });
  };

  const greeting = data?.greeting || (isTelugu ? 'నమస్కారం' : 'Good day');
  const displayName = activeProfile?.name || user?.name || (isTelugu ? 'రోగి' : 'Patient');

  const getLabFlagStyle = (flag = 'NORMAL') => {
    const f = String(flag).toUpperCase();
    if (f === 'HIGH' || f === 'CRITICAL' || f === 'ELEVATED' || f === 'ABNORMAL') {
      return { bg: '#fef2f2', color: '#b91c1c', dot: '#dc2626', label: f };
    }
    if (f === 'BORDERLINE') {
      return { bg: '#fffbeb', color: '#b45309', dot: '#d97706', label: f };
    }
    if (f === 'LOW') {
      return { bg: '#f0f9ff', color: '#0369a1', dot: '#0284c7', label: f };
    }
    return { bg: '#ecfdf5', color: '#047857', dot: '#059669', label: 'NORMAL' };
  };

  return (
    <Layout pageTitle={t('dashboard.pageTitle', 'Dashboard')}>
      {/* Header Row */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1.25rem',
      }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--text-main)', margin: 0 }}>
            {greeting}, {displayName}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: '0.2rem 0 0' }}>
            {activeProfile && !activeProfile.isPrimary
              ? `${activeProfile.relationship} profile · personal health overview`
              : t('dashboard.welcomeSubtitle', 'Your clinical snapshot and recent updates.')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', fontWeight: 500 }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <button
            type="button"
            onClick={() => navigate('/visit-summary')}
            className="btn btn-secondary btn-sm"
            style={{ gap: '0.35rem', fontSize: '0.78rem' }}
          >
            <Printer size={14} /> Visit Summary
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <Loader message={isTelugu ? 'ఆరోగ్య డేటాను సమకాలీకరిస్తోంది...' : 'Loading health overview...'} />
      ) : (
        <>
          {/* Minimal Overdue Alert Bar */}
          {data?.overdueFollowups && data.overdueFollowups.length > 0 && (
            <div style={{
              marginBottom: '1rem',
              backgroundColor: '#fef2f2',
              border: '1px solid #fee2e2',
              borderLeft: '3px solid #dc2626',
              borderRadius: '8px',
              padding: '0.62rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.83rem', color: '#991b1b' }}>
                <AlertTriangle size={15} color="#dc2626" style={{ flexShrink: 0 }} />
                <span>
                  <strong style={{ fontWeight: 600 }}>Overdue follow-up:</strong>{' '}
                  {data.overdueFollowups[0].doctorName || 'Doctor'} ·{' '}
                  <span className="tabular">{new Date(data.overdueFollowups[0].date).toLocaleDateString()}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/appointments')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#b91c1c',
                  fontWeight: 600,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                Schedule <ArrowRight size={13} />
              </button>
            </div>
          )}

          {/* Command-style AI Search Bar + Quick Personal Assistant Actions */}
          <div style={{ marginBottom: '1.25rem' }}>
            <form
              onSubmit={handleAskAI}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--border-light)',
                borderRadius: '10px',
                padding: '0.45rem 0.5rem 0.45rem 0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <Bot size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
              <input
                id="dashboard-ai-input"
                type="text"
                placeholder={t('dashboard.askAiPlaceholder', 'Ask anything about your lab reports, trends, or medications...')}
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontSize: '0.88rem',
                  color: 'var(--text-main)',
                  fontFamily: 'inherit',
                  padding: '0.35rem 0',
                }}
              />
              <button
                type="submit"
                className="btn btn-accent btn-sm"
                style={{ padding: '0.42rem 0.9rem', fontSize: '0.8rem' }}
              >
                {t('dashboard.askAiBtn', 'Ask AI')} <ArrowRight size={13} />
              </button>
            </form>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
              {[
                { label: 'Summarize latest report', prompt: 'Summarize my latest medical report in simple words.' },
                { label: 'Explain abnormal labs', prompt: 'Explain any values outside the normal range in my recent lab reports and what to ask my doctor.' },
                { label: 'Review medications', prompt: 'Review my current medications and key things to keep in mind.' },
                { label: 'Prep for next visit', prompt: 'Prepare a calm checklist of questions for my next doctor appointment based on my records.' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => navigate('/assistant', { state: { initialPrompt: chip.prompt } })}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '999px',
                    padding: '0.24rem 0.68rem',
                    fontSize: '0.73rem',
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    transition: 'all 0.14s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.color = 'var(--primary)';
                    e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.color = 'var(--text-muted)';
                    e.currentTarget.style.backgroundColor = '#ffffff';
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Column Precision KPI Strip */}
          <HealthStats stats={data?.stats} />

          {/* Asymmetric Clinical Workspace Split */}
          <div className="dashboard-split">
            {/* Primary Left Column: Labs & Documents */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 }}>
              {data?.recentLabObservations && data.recentLabObservations.length > 0 && (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.95rem 1.25rem',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}>
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 600, margin: 0, color: 'var(--text-main)' }}>
                      Recent Lab Results
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('/trends')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontWeight: 600,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                      }}
                    >
                      View trends <ArrowUpRight size={13} />
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="clinical-table">
                      <thead>
                        <tr>
                          <th>Marker</th>
                          <th>Value</th>
                          <th>Reference</th>
                          <th>Status</th>
                          <th>Source</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentLabObservations.map((obs, idx) => {
                          const flagStyle = getLabFlagStyle(obs.abnormalFlag);
                          const isOutOfRange = obs.abnormalFlag && String(obs.abnormalFlag).toUpperCase() !== 'NORMAL';
                          return (
                            <tr key={idx}>
                              <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                                {obs.testName}
                              </td>
                              <td className="tabular" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {obs.result}{obs.unit ? ` ${obs.unit}` : ''}
                              </td>
                              <td className="tabular" style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                                {obs.referenceRange || '—'}
                              </td>
                              <td>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  fontSize: '0.68rem',
                                  fontWeight: 600,
                                  padding: '0.16rem 0.5rem',
                                  borderRadius: '999px',
                                  backgroundColor: flagStyle.bg,
                                  color: flagStyle.color,
                                  letterSpacing: '0.02em',
                                }}>
                                  <span className="status-dot" style={{ backgroundColor: flagStyle.dot }} />
                                  {flagStyle.label}
                                </span>
                              </td>
                              <td style={{ maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/documents/${obs.documentId}`)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--text-muted)',
                                    fontSize: '0.78rem',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    padding: 0,
                                    textDecoration: 'underline',
                                    textDecorationColor: '#cbd5e1',
                                    textUnderlineOffset: '2px',
                                  }}
                                >
                                  {obs.documentName}
                                </button>
                              </td>
                              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  onClick={() => navigate('/assistant', {
                                    state: {
                                      initialPrompt: `Explain my ${obs.testName} result of ${obs.result}${obs.unit ? ` ${obs.unit}` : ''} (status: ${flagStyle.label}${obs.referenceRange ? `, reference: ${obs.referenceRange}` : ''}) in simple words and suggest questions to ask my doctor.`,
                                    },
                                  })}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: isOutOfRange ? 'var(--primary)' : 'var(--text-subtle)',
                                    fontSize: '0.74rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    padding: '0.15rem 0.25rem',
                                  }}
                                >
                                  Explain
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <RecentDocuments documents={data?.recentDocuments} />
            </div>

            {/* Secondary Right Column: Schedule, Meds & Activity */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 }}>
              <UpcomingAppointments appointments={data?.upcomingAppointments} />

              <MedicationOverview
                medications={data?.medications}
                onActionDone={() => fetchDashboardData(true)}
              />

              {/* Compact Activity Timeline */}
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.95rem 1.25rem',
                  borderBottom: '1px solid var(--border-subtle)',
                }}>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 600, margin: 0, color: 'var(--text-main)' }}>
                    Recent Activity
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate('/timeline')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.2rem',
                    }}
                  >
                    Timeline <ArrowUpRight size={13} />
                  </button>
                </div>

                {(!data?.recentTimeline || data.recentTimeline.length === 0) ? (
                  <div style={{ padding: '1.75rem 1.25rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Uploads and visits will appear here automatically.
                  </div>
                ) : (
                  <div style={{ padding: '0.85rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {data.recentTimeline.map((item, idx) => (
                      <div key={item._id} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '5px' }}>
                          <span style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            backgroundColor: idx === 0 ? 'var(--primary)' : '#cbd5e1',
                            flexShrink: 0,
                          }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.title}
                            </span>
                            <span className="tabular" style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                              {new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
};

export default Dashboard;
