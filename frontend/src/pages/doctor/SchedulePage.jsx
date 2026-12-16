// Weekly calendar + daily slot view of the doctor's schedule.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, CalendarClock, Plus, Pencil, Trash2, Coffee, CalendarDays } from 'lucide-react';
import { useAppointments, useAuth, useFetch, useToast } from '../../hooks/index.js';
import { doctorPortalService, doctorService } from '../../services/index.js';
import { weekDates, toDateKey, addDays, WEEKDAYS_SHORT, todayKey } from '../../utils/dates.js';
import { formatTime, formatLongDate, formatDate } from '../../utils/format.js';
import { PageHeader, Card, Button, IconButton, PageLoader, ErrorState, Badge, ConfirmDialog, EmptyState, Tabs } from '../../components/ui/index.js';
import { TimeOffModal } from '../../components/forms/TimeOffModal.jsx';

function DaySlots({ doctorId, date, appointments }) {
  const { data, loading, error, reload } = useFetch(() => doctorService.availability(doctorId, date), [doctorId, date, appointments.length]);
  if (loading) return <p className="text-sm text-muted">Loading slots…</p>;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data.slots.length) return <EmptyState icon={Coffee} title="No working slots" message={data.message} />;
  const byTime = new Map(appointments.filter((a) => a.date === date && ['pending', 'confirmed', 'completed'].includes(a.status)).map((a) => [a.time, a]));
  return (
    <ul className="list-plain">
      {data.slots.map((slot) => {
        const appt = byTime.get(slot.time);
        return (
          <li key={slot.time} className="list-row">
            <strong className="nowrap" style={{ width: 80 }}>{formatTime(slot.time)}</strong>
            <span className="list-row__main">
              {appt ? <Link to={`/doctor/appointments/${appt.id}`}><strong>{appt.patient?.name}</strong></Link> : <span className="text-sm text-muted">{slot.available ? 'Free' : slot.reason}</span>}
              {appt && <small>{appt.reason}</small>}
            </span>
            {appt ? <Badge tone={appt.status === 'pending' ? 'warning' : appt.status === 'completed' ? 'success' : 'info'}>{appt.status}</Badge>
              : <Badge tone={slot.available ? 'success' : 'neutral'}>{slot.available ? 'Open' : 'Closed'}</Badge>}
          </li>
        );
      })}
    </ul>
  );
}

export default function SchedulePage() {
  const { user } = useAuth();
  const toast = useToast();
  const { appointments } = useAppointments();
  const schedule = useFetch(() => doctorPortalService.schedule(), []);
  const [anchor, setAnchor] = useState(new Date());
  const [view, setView] = useState('week');
  const [selectedDay, setSelectedDay] = useState(todayKey());
  const [modal, setModal] = useState(null); // { item?, date? }
  const [deleting, setDeleting] = useState(null);

  const days = useMemo(() => weekDates(anchor), [anchor]);

  if (schedule.loading) return <PageLoader label="Loading schedule…" />;
  if (schedule.error) return <ErrorState message={schedule.error.message} onRetry={schedule.reload} />;

  const { schedule: weekly, unavailable } = schedule.data;
  const upcomingOff = unavailable.filter((u) => u.date >= todayKey());

  const onSaved = (item, isEdit) => schedule.setData((d) => ({
    ...d,
    unavailable: (isEdit ? d.unavailable.map((u) => (u.id === item.id ? item : u)) : [...d.unavailable, item]).sort((a, b) => a.date.localeCompare(b.date)),
  }));

  const remove = async () => {
    try {
      await doctorPortalService.removeUnavailable(deleting.id);
      schedule.setData((d) => ({ ...d, unavailable: d.unavailable.filter((u) => u.id !== deleting.id) }));
      toast.success('Time off removed');
    } catch (error) {
      toast.error(error.message);
    }
    setDeleting(null);
  };

  return (
    <>
      <PageHeader title="Schedule" description="Your week at a glance, plus holidays and blocked hours."
        actions={<><Button variant="secondary" icon={CalendarClock} to="/doctor/availability">Working hours</Button><Button icon={Plus} onClick={() => setModal({ date: selectedDay })}>Add time off</Button></>} />
      <Tabs tabs={[{ id: 'week', label: 'Weekly calendar' }, { id: 'day', label: 'Daily schedule' }]} active={view} onChange={setView} label="Schedule view" />

      {view === 'week' ? (
        <Card>
          <div className="row row--between mb-4">
            <IconButton icon={ChevronLeft} label="Previous week" onClick={() => setAnchor((d) => addDays(d, -7))} />
            <strong>{formatDate(days[0])} – {formatDate(days[6])}</strong>
            <div className="row"><Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())}>Today</Button><IconButton icon={ChevronRight} label="Next week" onClick={() => setAnchor((d) => addDays(d, 7))} /></div>
          </div>
          <div className="week-grid">
            {days.map((day) => {
              const key = toDateKey(day);
              const hours = weekly.days[day.getDay()];
              const holiday = unavailable.find((u) => u.date === key && u.type === 'holiday');
              const blocks = unavailable.filter((u) => u.date === key && u.type === 'block');
              const appts = appointments.filter((a) => a.date === key && ['pending', 'confirmed', 'completed'].includes(a.status)).sort((a, b) => a.time.localeCompare(b.time));
              return (
                <section key={key} className={`week-col ${key === todayKey() ? 'week-col--today' : ''}`} aria-label={formatLongDate(key)}>
                  <h4><button type="button" className="btn btn--ghost btn--sm" style={{ padding: 0, minHeight: 0 }} onClick={() => { setSelectedDay(key); setView('day'); }}>{WEEKDAYS_SHORT[day.getDay()]} {day.getDate()}</button></h4>
                  {holiday ? <span className="week-item week-item--block">Holiday · {holiday.reason || 'Off'}</span>
                    : !hours.enabled ? <span className="week-item week-item--off">Not working</span>
                      : <span className="week-item week-item--off">{hours.start}–{hours.end}</span>}
                  {blocks.map((b) => <span key={b.id} className="week-item week-item--block">{b.startTime}–{b.endTime} blocked</span>)}
                  {appts.map((a) => <Link key={a.id} to={`/doctor/appointments/${a.id}`} className="week-item">{formatTime(a.time)} · {a.patient?.name.split(' ')[0]}{a.status === 'pending' ? ' (pending)' : ''}</Link>)}
                </section>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card title={formatLongDate(selectedDay)} icon={CalendarDays}
          actions={<><IconButton icon={ChevronLeft} label="Previous day" onClick={() => setSelectedDay(toDateKey(addDays(`${selectedDay}T00:00:00`, -1)))} />
            <input type="date" className="input" style={{ width: 'auto', minHeight: 40 }} value={selectedDay} onChange={(e) => e.target.value && setSelectedDay(e.target.value)} aria-label="Choose day" />
            <IconButton icon={ChevronRight} label="Next day" onClick={() => setSelectedDay(toDateKey(addDays(`${selectedDay}T00:00:00`, 1)))} /></>}>
          {selectedDay < todayKey() ? <p className="text-sm text-muted">Past days show booked appointments only.</p> : null}
          <DaySlots doctorId={user.doctorId} date={selectedDay} appointments={appointments} />
        </Card>
      )}

      <Card title="Upcoming holidays & blocked time" icon={Coffee} className="mt-6">
        {upcomingOff.length === 0 ? <p className="text-sm text-muted mb-0">No time off planned.</p> : (
          <ul className="list-plain">
            {upcomingOff.map((u) => (
              <li key={u.id} className="list-row">
                <Badge tone={u.type === 'holiday' ? 'danger' : 'warning'}>{u.type === 'holiday' ? 'Holiday' : 'Blocked'}</Badge>
                <span className="list-row__main"><strong>{formatLongDate(u.date)}{u.type === 'block' ? ` · ${u.startTime}–${u.endTime}` : ''}</strong><small>{u.reason || 'No reason given'}</small></span>
                <IconButton icon={Pencil} label="Edit" size="sm" onClick={() => setModal({ item: u })} />
                <IconButton icon={Trash2} label="Delete" size="sm" onClick={() => setDeleting(u)} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <TimeOffModal open={Boolean(modal)} item={modal?.item} defaultDate={modal?.date >= todayKey() ? modal?.date : ''} onClose={() => setModal(null)} onSaved={onSaved} />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Remove time off?" message="Patients will be able to book this time again." confirmLabel="Remove" />
    </>
  );
}
