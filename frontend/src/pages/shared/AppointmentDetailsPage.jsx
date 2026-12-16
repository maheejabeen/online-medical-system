// Appointment details for all three roles. Actions depend on the role.
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, Clock, User, Stethoscope, NotebookPen, History, Download, ArrowLeft, Trash2, ShieldAlert, Pencil, Save, CalendarX } from 'lucide-react';
import { fetchAppointment, addAppointmentNote, editAppointmentNote } from '../../features/appointments/appointmentsSlice.js';
import { appointmentService } from '../../services/index.js';
import { useToast } from '../../hooks/index.js';
import { PageHeader, Card, StatusBadge, Avatar, Button, PageLoader, ErrorState, EmptyState, Textarea, Alert, ConfirmDialog, Badge } from '../../components/ui/index.js';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';
import { formatLongDate, formatTime, modeLabel, formatCurrency, ageFrom, relativeTime, formatDate } from '../../utils/format.js';
import { buildIcs } from '../../utils/dates.js';
import { downloadFile } from '../../utils/csv.js';
import { isActive } from '../../utils/appointments.js';

function NotesSection({ appointment }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null); // { id, text }
  const [error, setError] = useState('');
  const saving = useSelector((s) => s.appointments.saving);

  const add = async (event) => {
    event.preventDefault();
    if (text.trim().length < 3) { setError('Write at least 3 characters'); return; }
    const res = await dispatch(addAppointmentNote({ id: appointment.id, text: text.trim() }));
    if (addAppointmentNote.fulfilled.match(res)) { setText(''); setError(''); toast.success('Note saved'); } else setError(res.payload?.message);
  };
  const saveEdit = async () => {
    if (editing.text.trim().length < 3) { setError('Write at least 3 characters'); return; }
    const res = await dispatch(editAppointmentNote({ id: appointment.id, noteId: editing.id, text: editing.text.trim() }));
    if (editAppointmentNote.fulfilled.match(res)) { setEditing(null); setError(''); toast.success('Note updated'); } else setError(res.payload?.message);
  };

  return (
    <Card title="Consultation notes" icon={NotebookPen} actions={<Badge tone="warning">Simulated record</Badge>}>
      <Alert type="demo">Academic simulation only — this is not a real medical record system.</Alert>
      {error && <Alert type="danger">{error}</Alert>}
      {appointment.notes.length === 0 ? <p className="text-sm text-muted">No notes yet.</p> : (
        <ul className="list-plain mb-4">
          {appointment.notes.map((n) => (
            <li key={n.id} className="list-row" style={{ alignItems: 'flex-start' }}>
              <div className="list-row__main">
                {editing?.id === n.id ? (
                  <Textarea label="Edit note" name="edit-note" value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} maxLength={2000} rows={3} />
                ) : <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{n.text}</p>}
                <small>{relativeTime(n.createdAt)}{n.updatedAt ? ` · edited ${relativeTime(n.updatedAt)}` : ''}</small>
              </div>
              {editing?.id === n.id
                ? <div className="row"><Button size="sm" icon={Save} onClick={saveEdit} loading={saving}>Save</Button><Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
                : <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing({ id: n.id, text: n.text })}>Edit</Button>}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add}>
        <Textarea label="Add a note" name="note" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Observations, advice given, follow-up plan (simulated)…" />
        <div className="form-actions"><Button type="submit" icon={NotebookPen} loading={saving}>Save note</Button></div>
      </form>
    </Card>
  );
}

export default function AppointmentDetailsPage({ role }) {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { current, currentStatus, currentError } = useSelector((s) => s.appointments);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { dispatch(fetchAppointment(id)); }, [dispatch, id]);

  const listPath = { patient: '/patient/appointments', doctor: '/doctor/appointments', admin: '/admin/appointments' }[role];

  if (currentStatus === 'loading' || (currentStatus === 'idle') || (current && current.id !== id && currentStatus !== 'failed')) return <PageLoader label="Loading appointment…" />;
  if (currentStatus === 'failed') {
    return currentError?.status === 404 || currentError?.status === 403
      ? <EmptyState icon={CalendarX} title="Appointment not found" message="It may have been removed, or you do not have access." action={<Button to={listPath}>Back to appointments</Button>} />
      : <ErrorState message={currentError?.message} onRetry={() => dispatch(fetchAppointment(id))} />;
  }

  const a = current;
  const addToCalendar = () => downloadFile(`appointment-${a.reference}.ics`, buildIcs({
    title: `Appointment with ${role === 'patient' ? a.doctor.name : a.patient.name}`, date: a.date, time: a.time, duration: a.duration,
    description: `Reference ${a.reference} (demo)`, location: a.mode === 'in-person' ? a.doctor.location.clinic : modeLabel(a.mode),
  }), 'text/calendar');

  const remove = async () => {
    setDeleting(true);
    try {
      await appointmentService.remove(a.id);
      toast.success('Appointment deleted');
      navigate(listPath);
    } catch (error) {
      toast.error(error.message);
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title={`Appointment ${a.reference}`}
        description={`${formatLongDate(a.date)} at ${formatTime(a.time)}`}
        actions={<Button variant="secondary" icon={ArrowLeft} to={listPath}>All appointments</Button>}
      />
      <div className="grid grid-main-side">
        <div className="stack">
          <Card>
            <div className="row row--between row--wrap mb-4">
              <StatusBadge status={a.status} />
              <span className="text-xs text-muted">Booked {formatDate(a.createdAt)}</span>
            </div>
            <dl className="info-list">
              <div><dt>Reference</dt><dd>{a.reference}</dd></div>
              <div><dt>Date</dt><dd className="row" style={{ gap: 6 }}><CalendarDays size={16} aria-hidden="true" />{formatLongDate(a.date)}</dd></div>
              <div><dt>Time</dt><dd className="row" style={{ gap: 6 }}><Clock size={16} aria-hidden="true" />{formatTime(a.time)} ({a.duration} min)</dd></div>
              <div><dt>Consultation type</dt><dd>{modeLabel(a.mode)}</dd></div>
              <div><dt>Fee</dt><dd>{formatCurrency(a.fee)}</dd></div>
              <div style={{ gridColumn: '1 / -1' }}><dt>Reason for visit</dt><dd style={{ fontWeight: 400 }}>{a.reason}</dd></div>
              {a.cancellationReason && <div style={{ gridColumn: '1 / -1' }}><dt>{a.status === 'rejected' ? 'Decline reason' : 'Cancellation reason'}</dt><dd style={{ fontWeight: 400 }}>{a.cancellationReason}</dd></div>}
            </dl>
            <div className="row row--wrap mt-6">
              <AppointmentActions appointment={a} role={role} size={undefined} />
              {isActive(a) && <Button variant="ghost" icon={Download} onClick={addToCalendar}>Add to calendar</Button>}
              {role === 'admin' && <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete</Button>}
            </div>
          </Card>

          {role === 'doctor' && <NotesSection appointment={a} />}

          <Card title="Status history" icon={History}>
            <ol className="timeline">
              {a.history.map((h, i) => (
                <li key={`${h.at}-${i}`}>
                  <span className="timeline__dot" aria-hidden="true" />
                  <div className="timeline__title">{h.status}</div>
                  <div className="text-sm">{h.note}</div>
                  <div className="timeline__meta">by {h.by} · {relativeTime(h.at)}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="stack">
          {role !== 'patient' && a.patient && (
            <Card title="Patient" icon={User}>
              <div className="row mb-4">
                <Avatar name={a.patient.name} size={52} />
                <div><strong style={{ display: 'block' }}>{a.patient.name}</strong><span className="text-sm text-muted capitalize">{[a.patient.gender, ageFrom(a.patient.dob) && `${ageFrom(a.patient.dob)} yrs`].filter(Boolean).join(' · ')}</span></div>
              </div>
              <dl className="info-list" style={{ gridTemplateColumns: '1fr' }}>
                <div><dt>Phone</dt><dd>{a.patient.phone}</dd></div>
                <div><dt>Email</dt><dd>{a.patient.email}</dd></div>
              </dl>
              <Button variant="secondary" size="sm" block className="mt-4" to={`/${role}/patients/${a.patient.id}`}>Open patient details</Button>
              <p className="text-xs text-muted mt-4 mb-0 row" style={{ gap: 6 }}><ShieldAlert size={14} aria-hidden="true" /> Shown only to the treating doctor and administrators.</p>
            </Card>
          )}
          {role !== 'doctor' && a.doctor && (
            <Card title="Doctor" icon={Stethoscope}>
              <div className="row mb-4">
                <Avatar name={a.doctor.name} size={52} rounded />
                <div><strong style={{ display: 'block' }}>{a.doctor.name}</strong><span className="text-sm text-muted">{a.doctor.specialty}</span></div>
              </div>
              <address className="text-sm text-muted" style={{ fontStyle: 'normal' }}>{a.doctor.location.clinic}<br />{a.doctor.location.address}</address>
              <Button variant="secondary" size="sm" block className="mt-4" to={`/doctors/${a.doctor.id}`}>View doctor profile</Button>
            </Card>
          )}
          {a.mode !== 'in-person' && isActive(a) && (
            <Alert type="info" title={`${modeLabel(a.mode)} (simulated)`}>In a real system a join link would appear here 10 minutes before the appointment.</Alert>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={remove} loading={deleting}
        title="Delete this appointment?" message={`${a.reference} will be permanently removed. This cannot be undone.`} confirmLabel="Delete" />
    </>
  );
}
