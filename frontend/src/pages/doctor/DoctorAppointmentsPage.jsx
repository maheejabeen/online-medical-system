import { useMemo, useState } from 'react';
import { Eye, CalendarX } from 'lucide-react';
import { useAppointments } from '../../hooks/index.js';
import { searchAppointments, sortAppointments, isUpcoming } from '../../utils/appointments.js';
import { todayKey } from '../../utils/dates.js';
import { formatDate, formatTime, modeLabel } from '../../utils/format.js';
import { PageHeader, Tabs, Avatar, StatusBadge, Button, Card } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';

const TABS = [
  ['all', 'All', () => true],
  ['today', 'Today', (a, t) => a.date === t],
  ['upcoming', 'Upcoming', (a) => isUpcoming(a)],
  ['pending', 'Pending', (a) => a.status === 'pending'],
  ['confirmed', 'Confirmed', (a) => a.status === 'confirmed'],
  ['completed', 'Completed', (a) => a.status === 'completed'],
  ['cancelled', 'Cancelled', (a) => ['cancelled', 'rejected'].includes(a.status)],
];

export default function DoctorAppointmentsPage() {
  const { appointments, loading, error, reload } = useAppointments();
  const [tab, setTab] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('');
  const [date, setDate] = useState('');
  const today = todayKey();

  const rows = useMemo(() => {
    const test = TABS.find(([id]) => id === tab)[2];
    let list = appointments.filter((a) => test(a, today));
    if (mode) list = list.filter((a) => a.mode === mode);
    if (date) list = list.filter((a) => a.date === date);
    return sortAppointments(searchAppointments(list, search), tab === 'upcoming' || tab === 'today' ? 'date-asc' : 'date-desc');
  }, [appointments, tab, search, mode, date, today]);

  const columns = [
    { key: 'patient', header: 'Patient', sortable: true, sortValue: (a) => a.patient?.name, render: (a) => (
      <div className="cell-user"><Avatar name={a.patient?.name} size={36} /><div><strong>{a.patient?.name}</strong><small>{a.reference}</small></div></div>
    ) },
    { key: 'date', header: 'Date & time', sortable: true, sortValue: (a) => `${a.date}${a.time}`, render: (a) => <span className="nowrap">{formatDate(a.date)} · {formatTime(a.time)}</span> },
    { key: 'mode', header: 'Type', sortable: true, render: (a) => modeLabel(a.mode) },
    { key: 'reason', header: 'Reason', render: (a) => <span className="truncate" style={{ display: 'inline-block', maxWidth: 200 }} title={a.reason}>{a.reason}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (a) => (
      <div className="table-actions"><AppointmentActions appointment={a} role="doctor" /><Button variant="ghost" size="sm" icon={Eye} to={`/doctor/appointments/${a.id}`}>View</Button></div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Appointments" description="All appointments booked with you." />
      <Tabs tabs={TABS.map(([id, label, test]) => ({ id, label, count: appointments.filter((a) => test(a, today)).length }))} active={tab} onChange={setTab} label="Appointment filter" />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search patient, reason or reference" label="Search appointments" />
          <label htmlFor="d-mode" className="sr-only">Consultation type</label>
          <select id="d-mode" className="select" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">All types</option><option value="in-person">In-person</option><option value="video">Video</option><option value="phone">Phone</option>
          </select>
          <input type="date" className="input" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
          {(mode || date || search) && <Button variant="ghost" size="sm" onClick={() => { setMode(''); setDate(''); setSearch(''); }}>Clear</Button>}
        </div>
      </Card>
      <DataTable key={tab} columns={columns} rows={rows} loading={loading} error={error && { message: error }} onRetry={reload} emptyIcon={CalendarX} emptyTitle="No appointments here" caption="Doctor appointments" />
    </>
  );
}
