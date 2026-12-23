import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pill, ArrowUpRight, Check } from 'lucide-react';
import useLanguage from '../../hooks/useLanguage';
import medicationService from '../../services/medicationService';
import { notify } from '../../context/ToastContext';

const MedicationOverview = ({ medications = [], onActionDone }) => {
  const { t, tClin, isTelugu } = useLanguage();
  const [busyId, setBusyId] = useState(null);
  const [doneMap, setDoneMap] = useState({});

  const isTakenToday = (med) => {
    if (doneMap[med._id] === 'TAKEN') return true;
    const todayStr = new Date().toDateString();
    return (med.confirmationHistory || []).some(
      (h) => h.action === 'TAKEN' && h.timestamp && new Date(h.timestamp).toDateString() === todayStr
    );
  };

  const handleDoseAction = async (med, action) => {
    try {
      setBusyId(`${med._id}_${action}`);
      await medicationService.recordAction(med._id, {
        action,
        snoozeMinutes: action === 'SNOOZED' ? 15 : undefined,
      });
      setDoneMap((prev) => ({ ...prev, [med._id]: action }));
      if (action === 'TAKEN') {
        notify.success(`Marked ${med.name} dose as taken.`);
      } else {
        notify.info(`Snoozed ${med.name} reminder for 15 minutes.`);
      }
      if (onActionDone) onActionDone();
    } catch (err) {
      notify.error(err.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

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
          {t('dashboard.activeMedicationsTitle', "Today's Medications")}
        </h3>
        <Link
          to="/medications"
          style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--primary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.2rem',
          }}
        >
          {t('dashboard.viewAll', 'View all')} <ArrowUpRight size={13} />
        </Link>
      </div>

      {medications.length === 0 ? (
        <div style={{ padding: '2rem 1.25rem', textAlign: 'center' }}>
          <Pill size={24} color="#94a3b8" style={{ marginBottom: '0.45rem' }} />
          <p style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
            {isTelugu ? 'మందులు జోడించబడలేదు' : 'No active medications'}
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
            {isTelugu ? 'మోతాదులు మరియు షెడ్యూల్‌లను నిర్వహించండి' : 'Track daily prescriptions and schedules.'}
          </p>
          <Link to="/medications" className="btn btn-secondary btn-sm">
            {isTelugu ? 'మందును జోడించండి' : 'Add Medication'}
          </Link>
        </div>
      ) : (
        <div>
          {medications.map((med, idx) => {
            const taken = isTakenToday(med);
            const snoozed = doneMap[med._id] === 'SNOOZED';
            return (
              <div
                key={med._id}
                style={{
                  padding: '0.8rem 1.25rem',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {med.name}
                    <span style={{ fontWeight: 500, color: 'var(--text-muted)', marginLeft: '0.4rem', fontSize: '0.78rem' }}>
                      {med.dosage}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                    {tClin(med.frequency)}{med.instructions ? ` · ${tClin(med.instructions)}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                  {taken ? (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      backgroundColor: '#ecfdf5',
                      color: '#047857',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                    }}>
                      <Check size={11} strokeWidth={2.5} /> Taken
                    </span>
                  ) : snoozed ? (
                    <span style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      backgroundColor: '#fffbeb',
                      color: '#b45309',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                    }}>
                      Snoozed 15m
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => handleDoseAction(med, 'TAKEN')}
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          backgroundColor: '#0f766e',
                          border: '1px solid #0f766e',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: busyId ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {busyId === `${med._id}_TAKEN` ? '…' : 'Take'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => handleDoseAction(med, 'SNOOZED')}
                        style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '6px',
                          backgroundColor: '#ffffff',
                          border: '1px solid #e5e7eb',
                          color: '#64748b',
                          fontSize: '0.72rem',
                          fontWeight: 500,
                          cursor: busyId ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Snooze
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MedicationOverview;
