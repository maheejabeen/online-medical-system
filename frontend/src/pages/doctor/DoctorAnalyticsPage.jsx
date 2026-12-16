import { BarChart3, TrendingUp, PieChart, Star, CalendarCheck, Ban, Users, Percent } from 'lucide-react';
import { useFetch } from '../../hooks/index.js';
import { doctorPortalService } from '../../services/index.js';
import { PageHeader, Card, PageLoader, ErrorState, Alert } from '../../components/ui/index.js';
import { StatCard } from '../../components/cards/Cards.jsx';
import { BarChart, LineChart, DonutChart } from '../../components/charts/Charts.jsx';
import { modeLabel } from '../../utils/format.js';

export default function DoctorAnalyticsPage() {
  const { data: s, loading, error, reload } = useFetch(() => doctorPortalService.stats(), []);
  if (loading) return <PageLoader label="Calculating analytics…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Analytics" description="Calculated from your appointment data (demonstration)." />
      <div className="grid grid-4 mb-6">
        <StatCard icon={CalendarCheck} label="Total appointments" value={s.total} />
        <StatCard icon={Users} label="Unique patients" value={s.totalPatients} tone="info" />
        <StatCard icon={Ban} label="Cancelled / declined" value={s.cancelled} tone="danger" />
        <StatCard icon={Percent} label="Cancellation rate" value={`${s.cancellationRate}%`} tone="warning" hint="of finished appointments" />
      </div>
      <div className="grid grid-2">
        <Card title="Monthly activity" icon={TrendingUp}>
          <LineChart data={s.months} series={[{ key: 'total', label: 'All' }, { key: 'completed', label: 'Completed' }, { key: 'cancelled', label: 'Cancelled' }]} title="Appointments per month by outcome" />
        </Card>
        <Card title="Last 7 days" icon={BarChart3}>
          <BarChart data={s.week} series={[{ key: 'value', label: 'Appointments' }]} title="Appointments per day, last 7 days" />
        </Card>
        <Card title="Consultation types" icon={PieChart}>
          <DonutChart data={s.modes.map((m) => ({ label: modeLabel(m.label), value: m.value }))} title="Appointments by consultation type" />
        </Card>
        <Card title="Rating breakdown" icon={Star}>
          <BarChart data={s.ratingBreakdown} series={[{ key: 'value', label: 'Reviews' }]} title="Number of reviews per star rating" />
        </Card>
      </div>
      <Alert type="demo" className="mt-6">All figures come from fictional demonstration data.</Alert>
    </>
  );
}
