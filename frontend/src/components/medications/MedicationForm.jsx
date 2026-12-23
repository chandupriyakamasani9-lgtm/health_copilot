import React, { useState, useEffect } from 'react';
import { Bell, Plus, X } from 'lucide-react';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import { useLanguage } from '../../hooks/useLanguage';

const MedicationForm = ({ initialData, onSubmit, onCancel, isLoading = false }) => {
  const { t, tClin } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    frequency: 'Once daily in morning',
    instructions: '',
    startDate: new Date().toISOString().split('T')[0],
    prescribedBy: '',
    notes: '',
    status: 'ACTIVE',
    isReminderActive: true,
    reminderTimes: ['08:00'],
  });
  const [newTime, setNewTime] = useState('20:00');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        dosage: initialData.dosage || '',
        frequency: initialData.frequency || 'Once daily in morning',
        instructions: initialData.instructions || '',
        startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : '',
        prescribedBy: initialData.prescribedBy || '',
        notes: initialData.notes || '',
        status: initialData.status || 'ACTIVE',
        isReminderActive: initialData.isReminderActive !== false,
        reminderTimes: Array.isArray(initialData.reminderTimes) && initialData.reminderTimes.length > 0
          ? initialData.reminderTimes
          : ['08:00'],
      });
    }
  }, [initialData]);

  const handleAddTime = () => {
    if (!newTime) return;
    setFormData((prev) => {
      if (prev.reminderTimes.includes(newTime)) return prev;
      return {
        ...prev,
        reminderTimes: [...prev.reminderTimes, newTime].sort(),
      };
    });
  };

  const handleRemoveTime = (timeToRemove) => {
    setFormData((prev) => ({
      ...prev,
      reminderTimes: prev.reminderTimes.filter((tm) => tm !== timeToRemove),
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.dosage.trim()) {
      setErrorMsg(t('common.error', 'Medication name and dosage are required.'));
      return;
    }
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <ErrorMessage message={errorMsg} onDismiss={() => setErrorMsg('')} />

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label" htmlFor="med-name">{t('medications.medName', 'Medication Name')} *</label>
          <input
            id="med-name"
            type="text"
            name="name"
            className="form-input"
            placeholder="e.g. Paracetamol, Metformin"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="med-dosage">{t('medications.dosage', 'Dosage')} *</label>
          <input
            id="med-dosage"
            type="text"
            name="dosage"
            className="form-input"
            placeholder="e.g. 500 mg, 1 tablet"
            value={formData.dosage}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label" htmlFor="med-frequency">{t('medications.frequency', 'Frequency / Schedule')} *</label>
          <select
            id="med-frequency"
            name="frequency"
            className="form-select"
            value={formData.frequency}
            onChange={handleChange}
          >
            <option value="Once daily in morning">{tClin('Once daily (Morning)')}</option>
            <option value="Once daily at night">{tClin('Once daily (Night / Bedtime)')}</option>
            <option value="Twice daily (Morning & Night)">{tClin('Twice daily (Morning & Night)')}</option>
            <option value="Three times daily with meals">{tClin('Three times daily (With meals)')}</option>
            <option value="Every 4 to 6 hours as needed">{tClin('As needed (PRN)')}</option>
            <option value="Weekly">{tClin('Weekly')}</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="med-status">{t('common.status', 'Status')}</label>
          <select
            id="med-status"
            name="status"
            className="form-select"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="ACTIVE">{t('common.active', 'Active')}</option>
            <option value="PAUSED">{t('common.paused', 'Paused')}</option>
            <option value="COMPLETED">{t('common.completed', 'Completed')}</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="med-instructions">{t('medications.instructions', 'Special Instructions')}</label>
        <input
          id="med-instructions"
          type="text"
          name="instructions"
          className="form-input"
          placeholder="e.g. Take with food, drink full glass of water"
          value={formData.instructions}
          onChange={handleChange}
        />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label" htmlFor="med-start-date">{t('medications.startDate', 'Start Date')}</label>
          <input
            id="med-start-date"
            type="date"
            name="startDate"
            className="form-input"
            value={formData.startDate}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="med-prescriber">{t('medications.prescribedBy', 'Prescribed By Doctor')}</label>
          <input
            id="med-prescriber"
            type="text"
            name="prescribedBy"
            className="form-input"
            placeholder="e.g. Dr. Emily Thorne"
            value={formData.prescribedBy}
            onChange={handleChange}
          />
        </div>
      </div>

      <div style={{
        padding: '0.85rem 1rem',
        backgroundColor: '#f8fafc',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        marginBottom: '1rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: formData.isReminderActive ? '0.65rem' : 0 }}>
          <label
            htmlFor="med-reminder-active"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}
          >
            <Bell size={15} color={formData.isReminderActive ? 'var(--primary)' : 'var(--text-subtle)'} />
            Enable daily reminder schedule
          </label>
          <input
            id="med-reminder-active"
            type="checkbox"
            checked={formData.isReminderActive}
            onChange={(e) => setFormData((prev) => ({ ...prev, isReminderActive: e.target.checked }))}
            style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
          />
        </div>

        {formData.isReminderActive && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.6rem' }}>
              {formData.reminderTimes.length === 0 ? (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                  No custom times added (default time will be set from schedule).
                </span>
              ) : (
                formData.reminderTimes.map((tm) => (
                  <span
                    key={tm}
                    className="tabular"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.24rem 0.55rem',
                      borderRadius: '999px',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary-dark)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                    }}
                  >
                    {tm}
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(tm)}
                      aria-label={`Remove ${tm}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'inherit' }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="time"
                aria-label="Add reminder time"
                className="form-input tabular"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                style={{ maxWidth: '140px', padding: '0.32rem 0.55rem', fontSize: '0.82rem' }}
              />
              <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={handleAddTime}>
                Add Time
              </Button>
            </div>
          </>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="med-notes">{t('common.notes', 'Notes')}</label>
        <textarea
          id="med-notes"
          rows={2}
          name="notes"
          className="form-textarea"
          placeholder="e.g. Refill needed after 30 days"
          value={formData.notes}
          onChange={handleChange}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            {t('common.cancel', 'Cancel')}
          </Button>
        )}
        <Button id="save-medication-btn" type="submit" variant="primary" isLoading={isLoading}>
          {initialData ? t('common.save', 'Update Medication') : t('medications.addMedication', 'Add Medication')}
        </Button>
      </div>
    </form>
  );
};

export default MedicationForm;
