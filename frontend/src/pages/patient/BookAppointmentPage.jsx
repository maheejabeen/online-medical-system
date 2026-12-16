// Step-by-step booking workflow.
// Progress is saved in sessionStorage, so a page refresh does not lose it.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Check, ChevronLeft, ChevronRight, Building2, Video, Phone, CalendarCheck, Download, Eye, CalendarPlus, Stethoscope, MapPin,
} from 'lucide-react';
import { useDoctors, useToast, useDocumentTitle } from '../../hooks/index.js';
import { doctorService } from '../../services/index.js';
import { createAppointment } from '../../features/appointments/appointmentsSlice.js';
import { session } from '../../utils/storage.js';
import { todayKey, buildIcs } from '../../utils/dates.js';
import { downloadFile } from '../../utils/csv.js';
import { filterDoctors, sortDoctors } from '../../utils/doctorFilters.js';
import { formatCurrency, formatLongDate, formatTime, modeLabel } from '../../utils/format.js';
import { PageHeader, Card, Button, Avatar, RatingStars, RadioGroup, Textarea, Alert, Checkbox, SkeletonCards, ErrorState, EmptyState, Badge, DemoNotice } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { Calendar } from '../../components/common/Calendar.jsx';
import { TimeSlotPicker, makeDateFilter } from '../../components/common/TimeSlotPicker.jsx';

const STEPS = ['Doctor', 'Consultation type', 'Date', 'Time', 'Reason', 'Review', 'Confirm'];
const MODE_OPTIONS = {
  'in-person': { icon: Building2, description: 'Visit the clinic' },
  video: { icon: Video, description: 'Online video call (simulated)' },
  phone: { icon: Phone, description: 'Doctor calls you (simulated)' },
};
const EMPTY_DRAFT = { doctorId: '', mode: '', date: '', time: '', reason: '', step: 0 };

function Stepper({ step }) {
  return (
    <ol className="stepper" aria-label="Booking progress">
      {STEPS.map((label, i) => (
        <li key={label} data-state={i < step ? 'done' : i === step ? 'current' : 'todo'} aria-current={i === step ? 'step' : undefined}>
          <span className="stepper__num">{i < step ? <Check size={14} aria-hidden="true" /> : i + 1}</span>
          <span className="stepper__label">{label}</span>
          {i < STEPS.length - 1 && <span className="stepper__line" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

export default function BookAppointmentPage() {
  useDocumentTitle('Book appointment');
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const toast = useToast();
  const { doctors, loading, error, reload } = useDoctors();

  // Initial draft: from sessionStorage, or a doctor given in the URL
  const [draft, setDraft] = useState(() => {
    const saved = session.get('booking-draft', EMPTY_DRAFT);
    const fromUrl = params.get('doctor');
    if (fromUrl && fromUrl !== saved.doctorId) return { ...EMPTY_DRAFT, doctorId: fromUrl, step: 1 };
    return saved;
  });
  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState(null);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [booked, setBooked] = useState(null);

  useEffect(() => { session.set('booking-draft', draft); }, [draft]);

  const doctor = useMemo(() => doctors.find((d) => d.id === draft.doctorId), [doctors, draft.doctorId]);

  // Load working days / holidays so the calendar can disable dates
  useEffect(() => {
    if (!draft.doctorId) return;
    doctorService.availability(draft.doctorId, todayKey()).then((res) => setAvailability(res.data)).catch(() => setAvailability(null));
  }, [draft.doctorId]);

  const update = (changes) => setDraft((d) => ({ ...d, ...changes }));
  const goTo = (step) => { setErrors({}); update({ step }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // Validation for each step before moving forward
  const validateStep = () => {
    const e = {};
    if (draft.step === 0 && !doctor) e.doctor = 'Please choose a doctor';
    if (draft.step === 1 && !draft.mode) e.mode = 'Please choose a consultation type';
    if (draft.step === 2 && !draft.date) e.date = 'Please choose a date';
    if (draft.step === 3 && !draft.time) e.time = 'Please choose a time';
    if (draft.step === 4 && draft.reason.trim().length < 5) e.reason = 'Please describe the reason (at least 5 characters)';
    if (draft.step === 5 && !agree) e.agree = 'Please confirm you understand this is a demo booking';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const next = () => { if (validateStep()) goTo(draft.step + 1); };

  const confirm = async () => {
    if (submitting) return; // prevent double submission
    setSubmitting(true);
    setSubmitError('');
    const result = await dispatch(createAppointment({ doctorId: draft.doctorId, date: draft.date, time: draft.time, mode: draft.mode, reason: draft.reason.trim() }));
    setSubmitting(false);
    if (createAppointment.fulfilled.match(result)) {
      setBooked(result.payload);
      session.remove('booking-draft');
      toast.success(`Reference ${result.payload.reference}`, 'Appointment requested');
    } else {
      setSubmitError(result.payload?.message || 'Booking failed');
      // slot was taken meanwhile: send the patient back to choose another time
      if (result.payload?.status === 409) update({ time: '', step: 3 });
    }
  };

  const startOver = () => { setBooked(null); setDraft(EMPTY_DRAFT); setAgree(false); };

  const addToCalendar = () => {
    const ics = buildIcs({
      title: `Appointment with ${booked.doctor.name}`, date: booked.date, time: booked.time, duration: booked.duration,
      description: `Reference ${booked.reference} (demo)`, location: booked.mode === 'in-person' ? booked.doctor.location.clinic : modeLabel(booked.mode),
    });
    downloadFile(`appointment-${booked.reference}.ics`, ics, 'text/calendar');
  };

  // ---------- Confirmation screen ----------
  if (booked) {
    return (
      <>
        <PageHeader title="Booking confirmed" />
        <Card className="text-center" style={{ maxWidth: 620, margin: '0 auto' }}>
          <div className="success-mark"><CalendarCheck aria-hidden="true" /></div>
          <h2>Your request has been sent</h2>
          <p className="text-muted">{booked.doctor.name} will confirm your appointment soon. You will get a notification.</p>
          <p>Reference number</p>
          <p className="reference" aria-label={`Reference ${booked.reference.split('').join(' ')}`}>{booked.reference}</p>
          <dl className="info-list mt-6 text-left" style={{ textAlign: 'left' }}>
            <div><dt>Date</dt><dd>{formatLongDate(booked.date)}</dd></div>
            <div><dt>Time</dt><dd>{formatTime(booked.time)}</dd></div>
            <div><dt>Type</dt><dd>{modeLabel(booked.mode)}</dd></div>
            <div><dt>Status</dt><dd><Badge tone="warning">Pending confirmation</Badge></dd></div>
          </dl>
          <div className="row row--wrap mt-6" style={{ justifyContent: 'center' }}>
            <Button icon={Eye} to={`/patient/appointments/${booked.id}`}>View appointment</Button>
            <Button variant="secondary" icon={Download} onClick={addToCalendar}>Add to calendar (.ics)</Button>
            <Button variant="ghost" icon={CalendarPlus} onClick={startOver}>Book another</Button>
          </div>
        </Card>
      </>
    );
  }

  const doctorList = sortDoctors(filterDoctors(doctors, { search }), 'rating');

  return (
    <>
      <PageHeader title="Book an appointment" description="Seven short steps. Your progress is saved for this browser tab." />
      <Stepper step={draft.step} />
      {submitError && <Alert type="danger" title="Could not book">{submitError}</Alert>}

      <div className="grid grid-main-side">
        <Card as="section" aria-labelledby="step-title">
          <h2 id="step-title" className="card__title mb-4">Step {draft.step + 1}: {STEPS[draft.step]}</h2>

          {draft.step === 0 && (
            <>
              <div className="toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Search by name or specialty" label="Search doctors" /></div>
              {errors.doctor && <Alert type="danger">{errors.doctor}</Alert>}
              {loading ? <SkeletonCards count={3} height={120} className="stack" /> : error ? <ErrorState message={error} onRetry={reload} /> : doctorList.length === 0 ? <EmptyState title="No doctors found" /> : (
                <div className="stack-sm" role="radiogroup" aria-label="Doctors" style={{ maxHeight: 520, overflowY: 'auto', paddingRight: 4 }}>
                  {doctorList.map((d) => (
                    <label key={d.id} className="radio-card" style={{ justifyContent: 'space-between' }}>
                      <input type="radio" name="doctor" value={d.id} checked={draft.doctorId === d.id} onChange={() => update({ doctorId: d.id, mode: '', date: '', time: '' })} />
                      <span className="row">
                        <Avatar name={d.name} size={44} />
                        <span><strong style={{ display: 'block' }}>{d.name}</strong><span className="text-xs text-muted">{d.specialty} · {d.location.city} · {d.experience} yrs</span></span>
                      </span>
                      <span className="text-right"><strong className="text-sm">{formatCurrency(d.fee)}</strong><br /><RatingStars value={d.rating} size={12} /></span>
                    </label>
                  ))}
                </div>
              )}
            </>
          )}

          {draft.step === 1 && doctor && (
            <RadioGroup legend="How would you like to consult?" name="mode" value={draft.mode} error={errors.mode}
              onChange={(e) => update({ mode: e.target.value })}
              options={['in-person', 'video', 'phone'].map((m) => ({ value: m, label: modeLabel(m), icon: MODE_OPTIONS[m].icon, description: doctor.consultationModes.includes(m) ? MODE_OPTIONS[m].description : 'Not offered by this doctor', disabled: !doctor.consultationModes.includes(m) }))} />
          )}

          {draft.step === 2 && (
            <>
              <Calendar value={draft.date} onChange={(date) => update({ date, time: '' })} isDisabled={makeDateFilter(availability)} />
              {errors.date && <p className="field__error mt-2" role="alert">{errors.date}</p>}
              <p className="text-xs text-muted mt-4 mb-0">Greyed-out dates are holidays, non-working days or outside the {availability?.advanceBookingDays ?? 30}-day booking window.</p>
            </>
          )}

          {draft.step === 3 && (
            <>
              <p className="text-sm text-muted">{formatLongDate(draft.date)}</p>
              <TimeSlotPicker doctorId={draft.doctorId} date={draft.date} value={draft.time} onChange={(time) => update({ time })} />
              {errors.time && <p className="field__error mt-2" role="alert">{errors.time}</p>}
            </>
          )}

          {draft.step === 4 && (
            <>
              <Textarea label="Reason for appointment" required name="reason" rows={5} maxLength={300} value={draft.reason} error={errors.reason}
                onChange={(e) => update({ reason: e.target.value })} placeholder="e.g. Follow-up for mild headaches over the last week" />
              <Alert type="info">Please do not include sensitive details you would not want stored in a demo system.</Alert>
            </>
          )}

          {draft.step === 5 && doctor && (
            <>
              <dl className="info-list">
                <div><dt>Doctor</dt><dd>{doctor.name}</dd></div>
                <div><dt>Specialty</dt><dd>{doctor.specialty}</dd></div>
                <div><dt>Type</dt><dd>{modeLabel(draft.mode)}</dd></div>
                <div><dt>Date</dt><dd>{formatLongDate(draft.date)}</dd></div>
                <div><dt>Time</dt><dd>{formatTime(draft.time)}</dd></div>
                <div><dt>Fee</dt><dd>{formatCurrency(doctor.fee)} <span className="text-xs text-muted">(pay at clinic — demo)</span></dd></div>
                <div style={{ gridColumn: '1 / -1' }}><dt>Reason</dt><dd style={{ fontWeight: 400 }}>{draft.reason}</dd></div>
              </dl>
              <div className="row row--wrap mt-4">
                {[['Doctor', 0], ['Type', 1], ['Date', 2], ['Time', 3], ['Reason', 4]].map(([label, s]) => <Button key={label} variant="ghost" size="sm" onClick={() => goTo(s)}>Edit {label.toLowerCase()}</Button>)}
              </div>
              <hr />
              <Checkbox label="I understand this is a demonstration booking and not real medical care." checked={agree} onChange={(e) => setAgree(e.target.checked)} error={errors.agree} />
            </>
          )}

          {draft.step === 6 && doctor && (
            <div className="text-center">
              <div className="success-mark" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}><CalendarCheck aria-hidden="true" /></div>
              <h3>Ready to book?</h3>
              <p className="text-muted">{doctor.name} · {formatLongDate(draft.date)} at {formatTime(draft.time)} · {modeLabel(draft.mode)}</p>
              <Button size="lg" icon={Check} onClick={confirm} loading={submitting}>Confirm booking</Button>
            </div>
          )}

          <div className="form-actions" style={{ justifyContent: 'space-between' }}>
            <Button variant="secondary" icon={ChevronLeft} onClick={() => goTo(draft.step - 1)} disabled={draft.step === 0 || submitting}>Back</Button>
            {draft.step < 6 && <Button iconRight={ChevronRight} onClick={next}>Continue</Button>}
          </div>
        </Card>

        <aside className="stack">
          <Card title="Your booking" icon={Stethoscope}>
            {doctor ? (
              <>
                <div className="row mb-4">
                  <Avatar name={doctor.name} size={52} rounded />
                  <div><strong style={{ display: 'block' }}>{doctor.name}</strong><span className="text-sm text-muted">{doctor.specialty}</span></div>
                </div>
                <ul className="list-plain text-sm">
                  <li className="list-row"><MapPin size={16} aria-hidden="true" /><span className="list-row__main">{doctor.location.clinic}, {doctor.location.city}</span></li>
                  <li className="list-row"><span className="list-row__main">Type</span><strong>{draft.mode ? modeLabel(draft.mode) : '—'}</strong></li>
                  <li className="list-row"><span className="list-row__main">Date</span><strong>{draft.date ? formatLongDate(draft.date) : '—'}</strong></li>
                  <li className="list-row"><span className="list-row__main">Time</span><strong>{draft.time ? formatTime(draft.time) : '—'}</strong></li>
                  <li className="list-row"><span className="list-row__main">Fee</span><strong>{formatCurrency(doctor.fee)}</strong></li>
                </ul>
              </>
            ) : <p className="text-sm text-muted mb-0">Choose a doctor to begin.</p>}
          </Card>
          <DemoNotice>Bookings are fictional. In an emergency, call 112.</DemoNotice>
        </aside>
      </div>
    </>
  );
}
