import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Users, Stethoscope, UserCheck, CalendarDays, CheckCircle2, Ban, Activity, TrendingUp, PieChart, BarChart3, Ticket, Megaphone, Shapes, UserCog, FileBarChart, User } from 'lucide-react';
import { fetchAdminDashboard } from '../../features/admin/adminSlice.js';
import { useDocumentTitle } from '../../hooks/index.js';
import { relativeTime, formatLongDate } from '../../utils/format.js';
import { Card, PageLoader, ErrorState, Button, Badge } from '../../components/ui/index.js';
import { StatCard } from '../../components/cards/Cards.jsx';
import { BarChart, LineChart, DonutChart } from '../../components/charts/Charts.jsx';

export default function AdminDashboard() {
  useDocumentTitle('Admin dashboard');
  const dispatch = useDispatch();
  const { dashboard: d, status, error } = useSelector((s) => s.admin);

  useEffect(() => { dispatch(fetchAdminDashboard()); }, [dispatch]);

  if (!d && (status === 'loading' || status === 'idle')) return <PageLoader label="Loading platform statistics…" />;
  if (!d && error) return <ErrorState message={error} onRetry={() => dispatch(fetchAdminDashboard())} />;

  return (
    <>
      <section className="welcome" aria-label="Overview">
        <div>
          <h1>Platform overview</h1>
          <p>{formatLongDate(new Date())} · {d.pendingApprovals} doctor application{d.pendingApprovals === 1 ? '' : 's'} and {d.openTickets} support ticket{d.openTickets === 1 ? '' : 's'} need attention.</p>
        </div>
        <Button icon={UserCheck} to="/admin/verification">Review applications</Button>
      </section>

      <div className="grid grid-4 mb-6">
        <StatCard icon={Users} label="Total users" value={d.totalUsers} to="/admin/users" hint={`${d.totalPatients} patients`} />
        <StatCard icon={Stethoscope} label="Verified doctors" value={d.totalDoctors} tone="info" to="/admin/doctors" />
        <StatCard icon={UserCheck} label="Pending approvals" value={d.pendingApprovals} tone="warning" to="/admin/verification" />
        <StatCard icon={CalendarDays} label="Total appointments" value={d.totalAppointments} to="/admin/appointments" hint={`${d.pendingAppointments} pending · ${d.confirmedAppointments} confirmed`} />
        <StatCard icon={CheckCircle2} label="Completed" value={d.completedAppointments} tone="success" />
        <StatCard icon={Ban} label="Cancelled / declined" value={d.cancelledAppointments} tone="danger" />
        <StatCard icon={User} label="Patients" value={d.totalPatients} tone="info" to="/admin/patients" />
        <StatCard icon={Ticket} label="Open tickets" value={d.openTickets} tone="warning" to="/admin/support" />
      </div>

      <div className="grid grid-2 mb-6">
        <Card title="Monthly appointments" icon={BarChart3}>
          <BarChart data={d.monthly} series={[{ key: 'total', label: 'All appointments' }, { key: 'completed', label: 'Completed' }]} title="Appointments per month, last 6 months" />
        </Card>
        <Card title="User growth" icon={TrendingUp}>
          <LineChart data={d.userGrowth} series={[{ key: 'patients', label: 'Patients' }, { key: 'doctors', label: 'Doctors' }]} title="Total registered users by month" />
        </Card>
        <Card title="Appointments by specialty" icon={PieChart}>
          <DonutChart data={d.specialtyDistribution} title="Appointment share by specialty" />
        </Card>
        <Card title="Appointment status" icon={Activity}>
          <DonutChart data={d.statusBreakdown.filter((x) => x.value > 0)} title="Appointments by status" />
        </Card>
      </div>

      <div className="grid grid-main-side">
        <Card title="Recent activity" icon={Activity} actions={<Button variant="ghost" size="sm" to="/admin/activity">View audit log</Button>}>
          <ul className="list-plain">
            {d.recentActivity.map((a) => (
              <li key={a.id} className="list-row">
                <Badge tone="neutral" className="capitalize">{a.type}</Badge>
                <span className="list-row__main"><strong>{a.userName} · {a.action}</strong><small>{a.details} · {relativeTime(a.createdAt)}</small></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Quick actions">
          <div className="quick-actions">
            <Link className="quick-action" to="/admin/users"><UserCog aria-hidden="true" />Manage users</Link>
            <Link className="quick-action" to="/admin/specialties"><Shapes aria-hidden="true" />Specialties</Link>
            <Link className="quick-action" to="/admin/announcements"><Megaphone aria-hidden="true" />Announce</Link>
            <Link className="quick-action" to="/admin/reports"><FileBarChart aria-hidden="true" />Reports</Link>
          </div>
        </Card>
      </div>
    </>
  );
}
