import { useState } from 'react';
import { Activity } from 'lucide-react';
import { useFetch, useDebounce } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { formatDate, relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Badge, Avatar, Alert } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

export default function AuditActivityPage() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [role, setRole] = useState('');
  const [from, setFrom] = useState('');
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload } = useFetch(async () => {
    const res = await adminService.activity({ search: debounced, type, role, from });
    return { data: { rows: res.data, types: res.types } };
  }, [debounced, type, role, from]);

  const columns = [
    { key: 'createdAt', header: 'When', sortable: true, render: (a) => <span title={new Date(a.createdAt).toLocaleString()}>{relativeTime(a.createdAt)}<br /><small className="text-muted">{formatDate(a.createdAt)}</small></span> },
    { key: 'userName', header: 'User', sortable: true, render: (a) => <div className="cell-user"><Avatar name={a.userName} size={32} /><div><strong>{a.userName}</strong><small className="capitalize">{a.role}</small></div></div> },
    { key: 'action', header: 'Action', sortable: true },
    { key: 'type', header: 'Type', sortable: true, render: (a) => <Badge className="capitalize">{a.type}</Badge> },
    { key: 'details', header: 'Details', render: (a) => a.details || '—' },
  ];

  return (
    <>
      <PageHeader title="Audit activity" description="Recent actions on the platform (newest first)." />
      <Alert type="info">The log stores short action descriptions only — never passwords or medical details.</Alert>
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search user, action or details" label="Search activity" />
          <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Activity type">
            <option value="">All types</option>{(data?.types || []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
            <option value="">All roles</option><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="admin">Admin</option>
          </select>
          <input type="date" className="input" style={{ width: 'auto' }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        </div>
      </Card>
      <DataTable columns={columns} rows={data?.rows || []} loading={loading} error={error} onRetry={reload} emptyIcon={Activity} emptyTitle="No activity found" pageSize={15} caption="Audit log" />
    </>
  );
}
