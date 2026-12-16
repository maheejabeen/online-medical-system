import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, CalendarX } from 'lucide-react';
import { useAppointments } from '../../hooks/index.js';
import { countByStatus, filterByTab, searchAppointments, sortAppointments } from '../../utils/appointments.js';
import { PageHeader, Button, Tabs, SkeletonCards, ErrorState, EmptyState, Pagination } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { AppointmentCard } from '../../components/cards/Cards.jsx';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';
import { paginateList } from '../../utils/doctorFilters.js';

const TABS = ['upcoming', 'pending', 'confirmed', 'completed', 'cancelled', 'all'];

export default function MyAppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'upcoming';
  const { appointments, loading, error, reload } = useAppointments();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('date-asc');
  const [page, setPage] = useState(1);

  const counts = useMemo(() => countByStatus(appointments), [appointments]);
  const visible = useMemo(
    () => sortAppointments(searchAppointments(filterByTab(appointments, tab), search), sort),
    [appointments, tab, search, sort],
  );
  const pageData = paginateList(visible, page, 8);

  return (
    <>
      <PageHeader title="My appointments" description="View, reschedule or cancel your appointments." actions={<Button icon={CalendarPlus} to="/patient/book">Book appointment</Button>} />
      <Tabs
        tabs={TABS.map((t) => ({ id: t, label: t[0].toUpperCase() + t.slice(1), count: counts[t] }))}
        active={tab}
        onChange={(t) => { setParams({ tab: t }); setPage(1); }}
        label="Appointment status"
      />
      <div className="toolbar">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search doctor, specialty, reason or reference" label="Search appointments" />
        <label htmlFor="appt-sort" className="sr-only">Sort</label>
        <select id="appt-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date-asc">Date: soonest first</option>
          <option value="date-desc">Date: latest first</option>
          <option value="status">Status</option>
        </select>
      </div>

      {loading ? <SkeletonCards count={4} height={180} className="grid grid-2" /> : error ? <ErrorState message={error} onRetry={reload} /> : visible.length === 0 ? (
        <div className="card"><EmptyState icon={CalendarX} title={search ? 'No matching appointments' : `No ${tab === 'all' ? '' : tab} appointments`} message={search ? 'Try a different search.' : 'When you book a doctor, it will appear here.'} action={<Button to="/patient/book" icon={CalendarPlus}>Book appointment</Button>} /></div>
      ) : (
        <>
          <div className="grid grid-2">
            {pageData.items.map((a) => (
              <AppointmentCard key={a.id} appointment={a} to={`/patient/appointments/${a.id}`} actions={<AppointmentActions appointment={a} role="patient" />} />
            ))}
          </div>
          <Pagination page={pageData.page} totalPages={pageData.totalPages} total={pageData.total} pageSize={8} onChange={setPage} />
        </>
      )}
    </>
  );
}
