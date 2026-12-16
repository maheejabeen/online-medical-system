// Weekly working hours, slot length, breaks and advance booking window.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Clock, RotateCcw } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { doctorPortalService } from '../../services/index.js';
import { WEEKDAYS, minutesBetween } from '../../utils/dates.js';
import { PageHeader, Card, Button, Select, Input, Alert, PageLoader, ErrorState, Switch } from '../../components/ui/index.js';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

// Client-side check (the backend repeats it)
function validateSchedule(s) {
  const errors = {};
  if ((s.breakStart && !s.breakEnd) || (!s.breakStart && s.breakEnd)) errors.breakEnd = 'Give both break times, or neither';
  else if (s.breakStart && s.breakEnd <= s.breakStart) errors.breakEnd = 'Break end must be after break start';
  const enabled = ORDER.filter((d) => s.days[d].enabled);
  if (!enabled.length) errors.days = 'Enable at least one working day';
  enabled.forEach((d) => {
    const { start, end } = s.days[d];
    if (!start || !end) errors[`day${d}`] = 'Enter start and end times';
    else if (end <= start) errors[`day${d}`] = 'End must be after start';
    else if (minutesBetween(start, end) < Number(s.slotDuration)) errors[`day${d}`] = 'Shorter than one slot';
  });
  if (Number(s.advanceBookingDays) < 1 || Number(s.advanceBookingDays) > 90) errors.advanceBookingDays = 'Between 1 and 90 days';
  return errors;
}

export default function AvailabilityPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => doctorPortalService.schedule(), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setForm(structuredClone(data.schedule)); }, [data]);

  if (loading || (!form && !error)) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const setDay = (day, changes) => setForm((f) => ({ ...f, days: { ...f.days, [day]: { ...f.days[day], ...changes } } }));
  const copyMonday = () => setForm((f) => ({ ...f, days: Object.fromEntries(Object.entries(f.days).map(([d, v]) => [d, f.days[d].enabled && d !== '1' ? { ...v, start: f.days[1].start, end: f.days[1].end } : v])) }));

  const totalSlots = ORDER.reduce((sum, d) => {
    const day = form.days[d];
    if (!day.enabled || day.end <= day.start) return sum;
    let mins = minutesBetween(day.start, day.end);
    if (form.breakStart && form.breakEnd && form.breakEnd > form.breakStart) mins -= minutesBetween(form.breakStart, form.breakEnd);
    return sum + Math.max(0, Math.floor(mins / form.slotDuration));
  }, 0);

  const save = async (event) => {
    event.preventDefault();
    const found = validateSchedule(form);
    setErrors(found);
    if (Object.keys(found).length) { toast.error('Please fix the highlighted fields'); return; }
    setSaving(true);
    try {
      await doctorPortalService.updateSchedule({ ...form, slotDuration: Number(form.slotDuration), advanceBookingDays: Number(form.advanceBookingDays) });
      toast.success('Your availability has been saved');
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Availability" description="Set the hours patients can book. Changes apply to new bookings only." />
      <form onSubmit={save} noValidate>
        <div className="grid grid-main-side">
          <Card title="Weekly working hours" icon={Clock} actions={<Button variant="ghost" size="sm" onClick={copyMonday}>Copy Monday to all</Button>}>
            {errors.days && <Alert type="danger">{errors.days}</Alert>}
            {ORDER.map((d) => (
              <div key={d} className="day-row">
                <Switch label={WEEKDAYS[d]} checked={form.days[d].enabled} onChange={(e) => setDay(d, { enabled: e.target.checked })} />
                <Input label="Start" type="time" step={900} name={`start-${d}`} value={form.days[d].start} disabled={!form.days[d].enabled} onChange={(e) => setDay(d, { start: e.target.value })} className="mb-0" />
                <Input label="End" type="time" step={900} name={`end-${d}`} value={form.days[d].end} disabled={!form.days[d].enabled} onChange={(e) => setDay(d, { end: e.target.value })} error={errors[`day${d}`]} className="mb-0" />
              </div>
            ))}
          </Card>
          <div className="stack">
            <Card title="Consultation settings">
              <Select label="Consultation duration" name="slotDuration" value={String(form.slotDuration)} onChange={(e) => setForm({ ...form, slotDuration: Number(e.target.value) })}
                options={[15, 20, 30, 45, 60].map((m) => ({ value: String(m), label: `${m} minutes` }))} />
              <div className="form-grid">
                <Input label="Break start" type="time" name="breakStart" value={form.breakStart || ''} onChange={(e) => setForm({ ...form, breakStart: e.target.value })} />
                <Input label="Break end" type="time" name="breakEnd" value={form.breakEnd || ''} onChange={(e) => setForm({ ...form, breakEnd: e.target.value })} error={errors.breakEnd} />
              </div>
              <Input label="Advance booking (days)" type="number" min={1} max={90} name="advanceBookingDays" value={form.advanceBookingDays}
                onChange={(e) => setForm({ ...form, advanceBookingDays: e.target.value })} error={errors.advanceBookingDays} hint="How far ahead patients can book" />
            </Card>
            <Card>
              <p className="text-sm text-muted mb-2">Estimated weekly capacity</p>
              <p style={{ fontSize: 'var(--fs-2xl)', margin: 0, color: 'var(--color-text-heading)' }}>{totalSlots} slots</p>
              <div className="form-actions" style={{ justifyContent: 'stretch' }}>
                <Button variant="secondary" icon={RotateCcw} onClick={() => { setForm(structuredClone(data.schedule)); setErrors({}); }} disabled={saving}>Reset</Button>
                <Button type="submit" icon={Save} loading={saving}>Save availability</Button>
              </div>
            </Card>
            <Alert type="info">Need a day off? Add holidays and blocked hours on the <Link to="/doctor/schedule">Schedule</Link> page.</Alert>
          </div>
        </div>
      </form>
    </>
  );
}
