// Loads a doctor's free time slots for a date from the API and lets the user pick one.
import { useEffect, useState } from 'react';
import { CalendarX } from 'lucide-react';
import { doctorService } from '../../services/index.js';
import { formatTime } from '../../utils/format.js';
import { Skeleton, ErrorState, EmptyState } from '../ui/index.js';

export function TimeSlotPicker({ doctorId, date, value, onChange, currentTime }) {
  const [state, setState] = useState({ loading: false, error: null, slots: [], message: '' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!doctorId || !date) return undefined;
    const controller = new AbortController(); // cancel the request if the date changes quickly
    setState((s) => ({ ...s, loading: true, error: null }));
    doctorService.availability(doctorId, date, controller.signal)
      .then((res) => setState({ loading: false, error: null, slots: res.data.slots, message: res.data.message }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ loading: false, error, slots: [], message: '' }); });
    return () => controller.abort();
  }, [doctorId, date, reloadKey]);

  if (!date) return <p className="text-muted text-sm">Choose a date to see available times.</p>;
  if (state.loading) {
    return <div className="slots" role="status" aria-label="Loading time slots">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height={44} radius={10} />)}</div>;
  }
  if (state.error) return <ErrorState title="Could not load times" message={state.error.message} onRetry={() => setReloadKey((k) => k + 1)} />;

  // When rescheduling, the patient's current slot counts as available
  const slots = state.slots.map((s) => (s.time === currentTime ? { ...s, available: true, reason: '' } : s));
  if (!slots.length || !slots.some((s) => s.available)) {
    return <EmptyState icon={CalendarX} title="No free times" message={state.message || 'All slots on this date are taken. Please choose another date.'} />;
  }

  const groups = [
    ['Morning', slots.filter((s) => s.time < '12:00')],
    ['Afternoon', slots.filter((s) => s.time >= '12:00' && s.time < '17:00')],
    ['Evening', slots.filter((s) => s.time >= '17:00')],
  ].filter(([, list]) => list.length);

  return (
    <div className="stack" role="radiogroup" aria-label="Available time slots">
      {groups.map(([label, list]) => (
        <div key={label}>
          <p className="text-xs fw-600 text-muted mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
          <div className="slots">
            {list.map((slot) => (
              <button
                key={slot.time}
                type="button"
                role="radio"
                aria-checked={value === slot.time}
                className={`slot ${value === slot.time ? 'slot--selected' : ''}`}
                disabled={!slot.available}
                title={slot.reason || 'Available'}
                onClick={() => onChange(slot.time)}
              >
                {formatTime(slot.time)}
                {!slot.available && <span className="sr-only">, {slot.reason}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted mb-0">Crossed-out times are booked or unavailable.</p>
    </div>
  );
}

// Helper used by booking/reschedule: is this calendar date selectable for the doctor?
export function makeDateFilter(availability) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last = new Date(today);
  last.setDate(last.getDate() + (availability?.advanceBookingDays ?? 30));
  const holidays = new Set(availability?.holidays ?? []);
  const working = new Set(availability?.workingDays ?? [0, 1, 2, 3, 4, 5, 6]);
  return (date) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return date < today || date > last || !working.has(date.getDay()) || holidays.has(key);
  };
}
