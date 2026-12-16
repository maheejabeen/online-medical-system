// Add or edit a holiday / blocked time for the logged-in doctor.
import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Modal, Button, Input, Alert, RadioGroup } from '../ui/index.js';
import { doctorPortalService } from '../../services/index.js';
import { useToast } from '../../hooks/index.js';
import { validateForm, required, notPastDate, timeAfter, maxLength } from '../../utils/validation.js';
import { todayKey } from '../../utils/dates.js';

const EMPTY = { type: 'block', date: '', startTime: '13:00', endTime: '14:00', reason: '' };

export function TimeOffModal({ open, onClose, onSaved, item, defaultDate }) {
  const toast = useToast();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setValues(item ? { ...EMPTY, ...item, startTime: item.startTime || '09:00', endTime: item.endTime || '10:00' } : { ...EMPTY, date: defaultDate || '' });
  }, [open, item, defaultDate]);

  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const submit = async () => {
    const schema = {
      date: [required('Date'), notPastDate()],
      reason: [maxLength(120)],
      ...(values.type === 'block' ? { startTime: [required('Start time')], endTime: [required('End time'), timeAfter('startTime')] } : {}),
    };
    const found = validateForm(values, schema);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const payload = { date: values.date, type: values.type, reason: values.reason, ...(values.type === 'block' && { startTime: values.startTime, endTime: values.endTime }) };
      const res = item ? await doctorPortalService.updateUnavailable(item.id, payload) : await doctorPortalService.addUnavailable(payload);
      (res.affectedAppointments?.length ? toast.info : toast.success)(res.message);
      onSaved(res.data, Boolean(item));
      onClose();
    } catch (error) {
      setErrors({ form: error.message, ...(error.errors || {}) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit time off' : 'Add time off'}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button icon={Save} onClick={submit} loading={saving}>Save</Button></>}>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <RadioGroup legend="Type" name="type" value={values.type} onChange={set}
        options={[{ value: 'block', label: 'Block some hours', description: 'e.g. surgery, meeting' }, { value: 'holiday', label: 'Full-day holiday', description: 'No bookings that day' }]} />
      <div className="form-grid mt-4">
        <Input label="Date" type="date" name="date" required min={todayKey()} value={values.date} onChange={set} error={errors.date} />
        <Input label="Reason (optional)" name="reason" maxLength={120} value={values.reason} onChange={set} error={errors.reason} />
        {values.type === 'block' && (
          <>
            <Input label="From" type="time" name="startTime" required step={900} value={values.startTime} onChange={set} error={errors.startTime} />
            <Input label="To" type="time" name="endTime" required step={900} value={values.endTime} onChange={set} error={errors.endTime} />
          </>
        )}
      </div>
      <p className="text-xs text-muted mb-0">Overlapping blocks are not allowed. Existing appointments in this time are not cancelled automatically.</p>
    </Modal>
  );
}
