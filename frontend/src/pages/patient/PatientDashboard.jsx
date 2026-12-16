import { useMemo } from 'react';
import { CalendarDays, CalendarCheck, Clock, CheckCircle2, Heart, Search, CalendarPlus, FileText, Pill, HeartPulse, Megaphone, ArrowRight, Droplet } from 'lucide-react';
import { useAppointments, useAuth, useFavorites, useNotifications, useFetch, useDocumentTitle } from '../../hooks/index.js';
import { patientService, notificationService } from '../../services/index.js';
import { computeStats, isUpcoming, monthlyCounts } from '../../utils/appointments.js';
import { formatLongDate, greeting, relativeTime } from '../../utils/format.js';
import { Card, Button, EmptyState, SkeletonCards, Skeleton, ErrorState, Badge, DemoNotice } from '../../components/ui/index.js';
import { StatCard, AppointmentCard } from '../../components/cards/Cards.jsx';
import { BarChart } from '../../components/charts/Charts.jsx';
import { NOTIF_ICONS } from '../../components/layout/DashboardLayout.jsx';
import { Link } from 'react-router-dom';

export default function PatientDashboard() {
  useDocumentTitle('Patient dashboard');
  const { user } = useAuth();
  const { appointments, loading, error, reload } = useAppointments();
  const { favoriteIds } = useFavorites();
  const { notifications } = useNotifications({ poll: false });
  const profile = useFetch(() => patientService.get('me'), []);
  const announcements = useFetch(() => notificationService.announcements(), []);

  const stats = useMemo(() => computeStats(appointments), [appointments]);
  const upcoming = useMemo(() => appointments.filter((a) => isUpcoming(a)).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 3), [appointments]);
  const chart = useMemo(() => monthlyCounts(appointments), [appointments]);
  const firstName = user.name.split(' ')[0];

  return (
    <>
      <section className="welcome" aria-label="Welcome">
        <div>
          <h1>{greeting()}, {firstName}</h1>
          <p>{formatLongDate(new Date())} · {stats.next ? `Your next appointment is on ${formatLongDate(stats.next.date)}.` : 'You have no upcoming appointments.'}</p>
        </div>
        <Button icon={CalendarPlus} to="/patient/book">Book appointment</Button>
      </section>

      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid grid-4 mb-6">
          <StatCard icon={CalendarDays} label="Upcoming" value={loading ? '…' : stats.upcoming} to="/patient/appointments" />
          <StatCard icon={CalendarCheck} label="Total appointments" value={loading ? '…' : stats.total} tone="info" to="/patient/history" />
          <StatCard icon={CheckCircle2} label="Completed consultations" value={loading ? '…' : stats.completed} tone="success" />
          <StatCard icon={Clock} label="Pending confirmation" value={loading ? '…' : stats.pending} tone="warning" hint={`${favoriteIds.length} favourite doctor(s)`} />
        </div>
      )}

      <div className="grid grid-main-side">
        <div className="stack">
          <Card title="Upcoming appointments" icon={CalendarDays} actions={<Button variant="ghost" size="sm" to="/patient/appointments" iconRight={ArrowRight}>View all</Button>}>
            {loading ? <SkeletonCards count={2} height={160} className="stack" /> : upcoming.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No upcoming appointments" message="Book a doctor in a few steps." action={<Button to="/patient/book" icon={CalendarPlus}>Book now</Button>} />
            ) : <div className="stack">{upcoming.map((a) => <AppointmentCard key={a.id} appointment={a} to={`/patient/appointments/${a.id}`} />)}</div>}
          </Card>
          <Card title="Appointments per month" icon={CalendarCheck}>
            {loading ? <Skeleton height={200} /> : <BarChart data={chart} series={[{ key: 'value', label: 'Appointments' }]} title="Your appointments per month, last 6 months" />}
          </Card>
        </div>

        <div className="stack">
          <Card title="Quick actions">
            <div className="quick-actions">
              <Link className="quick-action" to="/patient/doctors"><Search aria-hidden="true" />Find a doctor</Link>
              <Link className="quick-action" to="/patient/book"><CalendarPlus aria-hidden="true" />Book visit</Link>
              <Link className="quick-action" to="/patient/records"><FileText aria-hidden="true" />My records</Link>
              <Link className="quick-action" to="/patient/prescriptions"><Pill aria-hidden="true" />Prescriptions</Link>
              <Link className="quick-action" to="/patient/favorites"><Heart aria-hidden="true" />Favourites</Link>
              <Link className="quick-action" to="/patient/health"><HeartPulse aria-hidden="true" />Health info</Link>
            </div>
          </Card>

          <Card title="Health overview" icon={HeartPulse} actions={<Badge tone="warning">Demo data</Badge>}>
            {profile.loading ? <Skeleton height={100} /> : profile.error ? <ErrorState message={profile.error.message} onRetry={profile.reload} /> : (
              <dl className="info-list" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div><dt>Blood group</dt><dd className="row" style={{ gap: 4 }}><Droplet size={14} aria-hidden="true" />{profile.data.bloodGroup || '—'}</dd></div>
                <div><dt>Allergies</dt><dd>{profile.data.allergies.length || 0}</dd></div>
                <div><dt>Conditions</dt><dd>{profile.data.conditions.length || 'None'}</dd></div>
                <div><dt>Medications</dt><dd>{profile.data.medications.length || 'None'}</dd></div>
              </dl>
            )}
            <Button variant="ghost" size="sm" className="mt-4" to="/patient/health" iconRight={ArrowRight}>Update health info</Button>
          </Card>

          <Card title="Recent activity" icon={Clock}>
            {notifications.length === 0 ? <p className="text-sm text-muted">No activity yet.</p> : (
              <ul className="list-plain">
                {notifications.slice(0, 4).map((n) => {
                  const Icon = NOTIF_ICONS[n.type] || Clock;
                  return (
                    <li key={n.id} className="list-row">
                      <span className="notif__icon"><Icon aria-hidden="true" /></span>
                      <span className="list-row__main"><strong>{n.title}</strong><small>{relativeTime(n.createdAt)}</small></span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {announcements.data?.length > 0 && (
            <Card title="Announcements" icon={Megaphone}>
              {announcements.data.slice(0, 2).map((a) => (
                <div key={a.id} className="mb-4"><strong className="text-sm">{a.title}</strong><p className="text-sm text-muted mb-0">{a.message}</p></div>
              ))}
            </Card>
          )}
        </div>
      </div>
      <div className="mt-6"><DemoNotice /></div>
    </>
  );
}
