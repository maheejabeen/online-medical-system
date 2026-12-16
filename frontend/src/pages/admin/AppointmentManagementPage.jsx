import { useState } from 'react';
import { Eye, CalendarX, Download } from 'lucide-react';
import { useFetch, useDebounce, useDoctors } from '../../hooks/index.js';
import { appointmentService, patientService } from '../../services/index.js';
import { formatDate, formatTime, modeLabel, formatCurrency } from '../../utils/format.js';
import { downloadCSV } from '../../utils/csv.js';
import { PageHeader, Card, Avatar, StatusBadge, Button } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';

export default function AppointmentManagementPage() {
  const { doctors } = useDoctors();
  const patients = useFetch(() => patientService.list({}), []);
  const [filters, setFilters] = useState({ search: '', doctorId: '', patientId: '', status: '', from: '', to: '' });
  const debounced = useDebounce(filters.search, 300);
  const { data, loading, error, reload } = useFetch(
    () => appointmentService.list({ ...filters, search: debounced }),
    [debounced, filters.doctorId, filters.patientId, filters.status, filters.from, filters.to],
  );
  const set = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const rows = data || [];

  const exportCsv = () => downloadCSV('appointments-demo.csv', rows.map((a) => ({
    reference: a.reference, date: a.date, time: a.time, patient: a.patient?.name, doctor: a.doctor?.name, specialty: a.doctor?.specialty, type: a.mode, status: a.status, fee: a.fee,
  })));

  const columns = [
    { key: 'reference', header: 'Reference', sortable: true },
    { key: 'patient', header: 'Patient', sortable: true, sortValue: (a) => a.patient?.name, render: (a) => <div className="cell-user"><Avatar name={a.patient?.name} size={32} /><strong>{a.patient?.name}</strong></div> },
    { key: 'doctor', header: 'Doctor', sortable: true, sortValue: (a) => a.doctor?.name, render: (a) => <span>{a.doctor?.name}<br /><small className="text-muted">{a.doctor?.specialty}</small></span> },
    { key: 'date', header: 'Date', sortable: true, sortValue: (a) => `${a.date}${a.time}`, render: (a) => <span className="nowrap">{formatDate(a.date)}<br /><small className="text-muted">{formatTime(a.time)} · {modeLabel(a.mode)}</small></span> },
    { key: 'fee', header: 'Fee', sortable: true, render: (a) => formatCurrency(a.fee) },
    { key: 'status', header: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (a) => (
      <div className="table-actions"><AppointmentActions appointment={a} role="admin" onChanged={reload} /><Button variant="ghost" size="sm" icon={Eye} to={`/admin/appointments/${a.id}`}>View</Button></div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Appointment management" description="Every appointment on the platform." actions={<Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!rows.length}>Export CSV</Button>} />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={filters.search} onChange={(v) => setFilters((f) => ({ ...f, search: v }))} placeholder="Search reference, doctor, patient" label="Search appointments" />
          <select className="select" name="doctorId" value={filters.doctorId} onChange={set} aria-label="Doctor">
            <option value="">All doctors</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="select" name="patientId" value={filters.patientId} onChange={set} aria-label="Patient">
            <option value="">All patients</option>{(patients.data || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="select" name="status" value={filters.status} onChange={set} aria-label="Status">
            <option value="">All statuses</option>{['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
          </select>
          <input type="date" className="input" style={{ width: 'auto' }} name="from" value={filters.from} onChange={set} aria-label="From date" />
          <input type="date" className="input" style={{ width: 'auto' }} name="to" value={filters.to} onChange={set} aria-label="To date" />
          <Button variant="ghost" size="sm" onClick={() => setFilters({ search: '', doctorId: '', patientId: '', status: '', from: '', to: '' })}>Clear</Button>
        </div>
      </Card>
      <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} emptyIcon={CalendarX} emptyTitle="No appointments match" caption="All appointments" initialSort={{ key: 'date', dir: 'desc' }} />
    </>
  );
}
