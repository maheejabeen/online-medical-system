// Month calendar used for booking and schedules.
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthMatrix, toDateKey, WEEKDAYS_SHORT } from '../../utils/dates.js';

/**
 * props:
 *  value        selected "YYYY-MM-DD"
 *  onChange     (dateKey) => void
 *  isDisabled   (date) => boolean
 *  markedDates  Set of dateKeys to show a dot (e.g. days with appointments)
 */
export function Calendar({ value, onChange, isDisabled = () => false, markedDates = new Set(), minMonth, maxMonth }) {
  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [view, setView] = useState({ year: initial.getFullYear(), month: initial.getMonth() });
  const cells = useMemo(() => monthMatrix(view.year, view.month), [view]);
  const todayKeyValue = toDateKey(new Date());
  const title = new Date(view.year, view.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const monthIndex = view.year * 12 + view.month;
  const canPrev = minMonth === undefined || monthIndex > minMonth.getFullYear() * 12 + minMonth.getMonth();
  const canNext = maxMonth === undefined || monthIndex < maxMonth.getFullYear() * 12 + maxMonth.getMonth();

  const move = (delta) => setView(({ year, month }) => {
    const d = new Date(year, month + delta, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  return (
    <div className="calendar">
      <div className="calendar__head">
        <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={() => move(-1)} disabled={!canPrev} aria-label="Previous month"><ChevronLeft /></button>
        <strong aria-live="polite">{title}</strong>
        <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={() => move(1)} disabled={!canNext} aria-label="Next month"><ChevronRight /></button>
      </div>
      <div className="calendar__grid" role="grid" aria-label={title}>
        {WEEKDAYS_SHORT.map((d) => <div key={d} className="calendar__dow" role="columnheader">{d.slice(0, 2)}</div>)}
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} className="calendar__day calendar__day--empty" aria-hidden="true" />;
          const key = toDateKey(date);
          const disabled = isDisabled(date);
          const classes = [
            'calendar__day',
            key === todayKeyValue && 'calendar__day--today',
            key === value && 'calendar__day--selected',
            markedDates.has(key) && 'calendar__day--marked',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={key}
              type="button"
              className={classes}
              disabled={disabled}
              onClick={() => onChange(key)}
              aria-pressed={key === value}
              aria-label={`${date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}${disabled ? ', not available' : ''}`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
