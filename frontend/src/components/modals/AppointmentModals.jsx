// Organisms: modals for cancel / reject, reschedule and review.
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Modal, Button, Textarea, Alert, RatingInput, RadioGroup } from '../ui/index.js';
import { Calendar } from '../common/Calendar.jsx';
import { TimeSlotPicker, makeDateFilter } from '../common/TimeSlotPicker.jsx';
import { changeAppointmentStatus, rescheduleAppointment } from '../../features/appointments/appointmentsSlice.js';
import { doctorService, reviewService } from '../../services/index.js';
import { useToast } from '../../hooks/index.js';
import { formatDate, formatTime, modeLabel } from '../../utils/format.js';
import { todayKey } from '../../utils/dates.js';

// Cancel / reject / complete with an optional or required reason
export function StatusChangeModal({ appointment, status, open, onClose, onDone }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const needsReason = status === 'rejected';

  useEffect(() => { if (open) { setReason(''); setError(''); } }, [open]);

  const copy = {
    cancelled: { title: 'Cancel appointment', button: 'Cancel appointment', variant: 'danger', text: 'The time slot will be released for other patients.' },
    rejected: { title: 'Decline request', button: 'Decline request', variant: 'danger', text: 'The patient will see your reason and can book another time.' },
    confirmed: { title: 'Confirm appointment', button: 'Confirm', variant: 'primary', text: 'The patient will be notified that the appointment is confirmed.' },
    completed: { title: 'Mark as completed', button: 'Mark completed', variant: 'success', text: 'Use this after the consultation has taken place.' },
  }[status] || {};

  const submit = async () => {
    if (needsReason && reason.trim().length < 5) { setError('Please write a reason (at least 5 characters).'); return; }
    setSaving(true);
    const result = await dispatch(changeAppointmentStatus({ id: appointment.id, status, reason: reason.trim() }));
    setSaving(false);
    if (changeAppointmentStatus.fulfilled.match(result)) {
      toast.success(`${appointment.reference} is now ${status}.`, copy.title);
      onDone?.(result.payload);
      onClose();
    } else {
      setError(result.payload?.message || 'Could not update the appointment');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={copy.title}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Go back</Button><Button variant={copy.variant} onClick={submit} loading={saving}>{copy.button}</Button></>}>
      <p className="text-muted">{copy.text}</p>
      <p className="text-sm"><strong>{appointment.reference}</strong> · {formatDate(appointment.date)} at {formatTime(appointment.time)}</p>
      {error && <Alert type="danger">{error}</Alert>}
      {(status === 'cancelled' || status === 'rejected') && (
        <Textarea label={needsReason ? 'Reason' : 'Reason (optional)'} required={needsReason} name="reason" value={reason} maxLength={300}
          onChange={(e) => setReason(e.target.value)} placeholder={needsReason ? 'e.g. I am not available at this time' : 'e.g. Change of plans'} />
      )}
    </Modal>
  );
}

// Reschedule: pick new date + time (+ consultation type)
export function RescheduleModal({ appointment, open, onClose, onDone, doctorModes }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [mode, setMode] = useState(appointment.mode);
  const [reason, setReason] = useState('');
  const [availability, setAvailability] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDate(''); setTime(''); setError(''); setReason(''); setMode(appointment.mode);
    doctorService.availability(appointment.doctorId, todayKey()).then((res) => setAvailability(res.data)).catch(() => setAvailability(null));
  }, [open, appointment.doctorId, appointment.mode]);

  const submit = async () => {
    if (!date || !time) { setError('Please choose a new date and time.'); return; }
    setSaving(true);
    const result = await dispatch(rescheduleAppointment({ id: appointment.id, date, time, mode, reason }));
    setSaving(false);
    if (rescheduleAppointment.fulfilled.match(result)) {
      toast.success(`Moved to ${formatDate(date)} at ${formatTime(time)}.`, 'Appointment rescheduled');
      onDone?.(result.payload);
      onClose();
    } else {
      setError(result.payload?.message || 'Could not reschedule');
    }
  };

  const modes = doctorModes || [appointment.mode];
  return (
    <Modal open={open} onClose={onClose} title="Reschedule appointment" size="lg"
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Go back</Button><Button onClick={submit} loading={saving} disabled={!date || !time}>Save new time</Button></>}>
      <p className="text-sm text-muted">Current: {formatDate(appointment.date)} at {formatTime(appointment.time)} · {modeLabel(appointment.mode)}</p>
      {error && <Alert type="danger">{error}</Alert>}
      <div className="grid grid-2">
        <div>
          <p className="field__label">New date</p>
          <Calendar value={date} onChange={(d) => { setDate(d); setTime(''); }} isDisabled={makeDateFilter(availability)} />
        </div>
        <div>
          <p className="field__label">New time</p>
          <TimeSlotPicker doctorId={appointment.doctorId} date={date} value={time} onChange={setTime} currentTime={date === appointment.date ? appointment.time : undefined} />
        </div>
      </div>
      {modes.length > 1 && (
        <div className="mt-4">
          <RadioGroup legend="Consultation type" name="reschedule-mode" value={mode} onChange={(e) => setMode(e.target.value)} options={modes.map((m) => ({ value: m, label: modeLabel(m) }))} />
        </div>
      )}
      <div className="mt-4"><Textarea label="Note (optional)" name="note" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={2} /></div>
    </Modal>
  );
}

// Write or edit a review
export function ReviewModal({ open, onClose, appointment, review, onSaved }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setRating(review?.rating || 0); setComment(review?.comment || ''); setErrors({}); }
  }, [open, review]);

  const submit = async () => {
    const next = {};
    if (!rating) next.rating = 'Choose a star rating';
    if (comment.trim().length < 10) next.comment = 'Write at least 10 characters';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const res = review
        ? await reviewService.update(review.id, { rating, comment })
        : await reviewService.create({ appointmentId: appointment.id, rating, comment });
      toast.success(res.message);
      onSaved?.(res.data);
      onClose();
    } catch (error) {
      setErrors({ form: error.message, ...(error.errors || {}) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={review ? 'Edit your review' : 'Review your consultation'}
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button onClick={submit} loading={saving}>{review ? 'Save changes' : 'Submit review'}</Button></>}>
      {appointment && <p className="text-sm text-muted">{appointment.doctor?.name} · {formatDate(appointment.date)}</p>}
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <RatingInput value={rating} onChange={setRating} error={errors.rating} />
      <Textarea label="Your comments" required name="comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} error={errors.comment}
        placeholder="How was the consultation? Was the doctor clear and helpful?" />
    </Modal>
  );
}
