import { useMemo, useState } from 'react';
import { History, Eye } from 'lucide-react';
import { useAppointments } from '../../hooks/index.js';
import { isPast, searchAppointments } from '../../utils/appointments.js';
import { formatDate, formatTime, modeLabel, formatCurrency } from '../../utils/format.js';
import { PageHeader, StatusBadge, Avatar, Button, Card } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';

export default function AppointmentHistoryPage() {
  const { appointments, loading, error, reload } = useAppointments();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');

  const rows = useMemo(() => {
    let list = appointments.filter((a) => isPast(a));
    if (status) list = list.filter((a) => (status === 'cancelled' ? ['cancelled', 'rejected'].includes(a.status) : a.status === status));
    if (from) list = list.filter((a) => a.date >= from);
    return searchAppointments(list, search);
  }, [appointments, search, status, from]);

  const totalSpent = rows.filter((a) => a.status === 'completed').reduce((sum, a) => sum + a.fee, 0);

  const columns = [
    { key: 'doctor', header: 'Doctor', sortable: true, sortValue: (a) => a.doctor?.name, render: (a) => (
      <div className="cell-user"><Avatar name={a.doctor?.name} size={36} /><div><strong>{a.doctor?.name}</strong><small>{a.doctor?.specialty}</small></div></div>
    ) },
    { key: 'date', header: 'Date & time', sortable: true, sortValue: (a) => `${a.date}${a.time}`, render: (a) => <span className="nowrap">{formatDate(a.date)}<br /><small className="text-muted">{formatTime(a.time)}</small></span> },
    { key: 'mode', header: 'Type', render: (a) => modeLabel(a.mode) },
    { key: 'fee', header: 'Fee', sortable: true, render: (a) => formatCurrency(a.fee) },
    { key: 'status', header: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (a) => (
      <div className="table-actions">
        <AppointmentActions appointment={a} role="patient" />
        <Button variant="ghost" size="sm" icon={Eye} to={`/patient/appointments/${a.id}`}>View</Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Appointment history" description="Your past, completed and cancelled appointments." />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search doctor, reason or reference" label="Search history" />
          <label className="sr-only" htmlFor="h-status">Status</label>
          <select id="h-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled / declined</option>
            <option value="pending">Pending (past)</option>
          </select>
          <label className="sr-only" htmlFor="h-from">From date</label>
          <input id="h-from" type="date" className="input" style={{ width: 'auto' }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        </div>
        <p className="text-sm text-muted mt-4 mb-0">{rows.length} record(s) · {formatCurrency(totalSpent)} spent on completed consultations (demo)</p>
      </Card>
      <DataTable columns={columns} rows={rows} loading={loading} error={error && { message: error }} onRetry={reload} emptyIcon={History} emptyTitle="No history yet" initialSort={{ key: 'date', dir: 'desc' }} caption="Appointment history" />
    </>
  );
}
