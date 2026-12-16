import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Users, CheckCircle2, ClipboardList, CalendarClock, Clock, NotebookPen, BarChart3, ArrowRight, Star, Bell } from 'lucide-react';
import { useAppointments, useAuth, useFetch, useNotifications, useDocumentTitle } from '../../hooks/index.js';
import { doctorPortalService } from '../../services/index.js';
import { todayKey } from '../../utils/dates.js';
import { formatLongDate, formatTime, greeting, modeLabel, relativeTime, formatDate } from '../../utils/format.js';
import { Card, Button, EmptyState, Skeleton, Avatar, StatusBadge, ErrorState, RatingStars } from '../../components/ui/index.js';
import { StatCard } from '../../components/cards/Cards.jsx';
import { BarChart } from '../../components/charts/Charts.jsx';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';

export default function DoctorDashboard() {
  useDocumentTitle('Doctor dashboard');
  const { user } = useAuth();
  const { appointments, loading, error, reload } = useAppointments();
  const stats = useFetch(() => doctorPortalService.stats(), [appointments.length]);
  const { notifications, unread } = useNotifications({ poll: false });
  const today = todayKey();

  const todays = useMemo(() => appointments.filter((a) => a.date === today && ['pending', 'confirmed', 'completed'].includes(a.status)).sort((a, b) => a.time.localeCompare(b.time)), [appointments, today]);
  const pending = useMemo(() => appointments.filter((a) => a.status === 'pending').sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), [appointments]);
  const recentPatients = useMemo(() => {
    const seen = new Map();
    [...appointments].sort((a, b) => b.date.localeCompare(a.date)).forEach((a) => { if (a.patient && !seen.has(a.patient.id)) seen.set(a.patient.id, a); });
    return [...seen.values()].slice(0, 5);
  }, [appointments]);
  const s = stats.data;

  return (
    <>
      <section className="welcome" aria-label="Welcome">
        <div>
          <h1>{greeting()}, {user.name.replace(/^Dr\.\s*/, 'Dr. ').split(' ').slice(0, 2).join(' ')}</h1>
          <p>{formatLongDate(new Date())} · You have {todays.length} appointment{todays.length === 1 ? '' : 's'} today and {pending.length} request{pending.length === 1 ? '' : 's'} waiting.</p>
        </div>
        <Button icon={ClipboardList} to="/doctor/requests">Review requests</Button>
      </section>

      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid grid-4 mb-6">
          <StatCard icon={CalendarDays} label="Today's appointments" value={loading ? '…' : todays.length} to="/doctor/schedule" />
          <StatCard icon={ClipboardList} label="Pending requests" value={loading ? '…' : pending.length} tone="warning" to="/doctor/requests" />
          <StatCard icon={Users} label="Total patients" value={s ? s.totalPatients : '…'} tone="info" to="/doctor/patients" />
          <StatCard icon={CheckCircle2} label="Completed consultations" value={s ? s.completed : '…'} tone="success" hint={s ? `${s.upcoming} upcoming` : undefined} />
        </div>
      )}

      <div className="grid grid-main-side">
        <div className="stack">
          <Card title="Today's schedule" icon={Clock} actions={<Button variant="ghost" size="sm" to="/doctor/schedule" iconRight={ArrowRight}>Full schedule</Button>}>
            {loading ? <Skeleton height={140} /> : todays.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments today" message="Enjoy a lighter day." /> : (
              <ul className="list-plain">
                {todays.map((a) => (
                  <li key={a.id} className="list-row" style={{ flexWrap: 'wrap' }}>
                    <strong className="nowrap" style={{ width: 76 }}>{formatTime(a.time)}</strong>
                    <Avatar name={a.patient?.name} size={36} />
                    <Link to={`/doctor/appointments/${a.id}`} className="list-row__main" style={{ textDecoration: 'none' }}><strong>{a.patient?.name}</strong><small>{modeLabel(a.mode)} · {a.reason}</small></Link>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Appointments this week" icon={BarChart3} actions={<Button variant="ghost" size="sm" to="/doctor/analytics" iconRight={ArrowRight}>Analytics</Button>}>
            {s ? <BarChart data={s.week} title="Appointments in the last 7 days" series={[{ key: 'value', label: 'Appointments' }]} /> : <Skeleton height={200} />}
          </Card>
          <Card title="Pending requests" icon={ClipboardList}>
            {pending.length === 0 ? <p className="text-sm text-muted mb-0">No pending requests.</p> : (
              <ul className="list-plain">
                {pending.slice(0, 4).map((a) => (
                  <li key={a.id} className="list-row" style={{ flexWrap: 'wrap' }}>
                    <Avatar name={a.patient?.name} size={36} />
                    <span className="list-row__main"><strong>{a.patient?.name}</strong><small>{formatDate(a.date)} at {formatTime(a.time)} · {modeLabel(a.mode)}</small></span>
                    <div className="row row--wrap"><AppointmentActions appointment={a} role="doctor" /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="stack">
          <Card title="Quick actions">
            <div className="quick-actions">
              <Link className="quick-action" to="/doctor/requests"><ClipboardList aria-hidden="true" />Requests</Link>
              <Link className="quick-action" to="/doctor/availability"><CalendarClock aria-hidden="true" />Availability</Link>
              <Link className="quick-action" to="/doctor/notes"><NotebookPen aria-hidden="true" />Notes</Link>
              <Link className="quick-action" to="/doctor/patients"><Users aria-hidden="true" />Patients</Link>
            </div>
          </Card>
          <Card title="Rating" icon={Star}>
            {s ? <><RatingStars value={s.rating} count={s.reviewCount} size={20} /><Button variant="ghost" size="sm" className="mt-4" to="/doctor/reviews" iconRight={ArrowRight}>Read reviews</Button></> : <Skeleton height={40} />}
          </Card>
          <Card title="Recent patients" icon={Users}>
            {recentPatients.length === 0 ? <p className="text-sm text-muted">No patients yet.</p> : (
              <ul className="list-plain">
                {recentPatients.map((a) => (
                  <li key={a.patient.id} className="list-row">
                    <Avatar name={a.patient.name} size={34} />
                    <Link to={`/doctor/patients/${a.patient.id}`} className="list-row__main"><strong>{a.patient.name}</strong><small>Last: {formatDate(a.date)}</small></Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={`Notifications (${unread} unread)`} icon={Bell}>
            <ul className="list-plain">
              {notifications.slice(0, 3).map((n) => <li key={n.id} className="list-row"><span className="list-row__main"><strong>{n.title}</strong><small>{relativeTime(n.createdAt)}</small></span></li>)}
            </ul>
            <Button variant="ghost" size="sm" to="/doctor/notifications" iconRight={ArrowRight}>All notifications</Button>
          </Card>
        </div>
      </div>
    </>
  );
}
