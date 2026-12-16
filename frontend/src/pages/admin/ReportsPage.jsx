import { useMemo, useState } from 'react';
import { Download, FileBarChart, BarChart3, PieChart } from 'lucide-react';
import { useFetch } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { downloadCSV } from '../../utils/csv.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, Card, Button, Tabs, Badge, Alert } from '../../components/ui/index.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { BarChart, DonutChart } from '../../components/charts/Charts.jsx';

const TYPES = [{ id: 'appointments', label: 'Appointments' }, { id: 'users', label: 'Users' }, { id: 'doctors', label: 'Doctors' }];

// Group rows by a key and count (reduce)
const countBy = (rows, key) => Object.entries(rows.reduce((acc, r) => ({ ...acc, [r[key]]: (acc[r[key]] || 0) + 1 }), {})).map(([label, value]) => ({ label, value }));

export default function ReportsPage() {
  const [type, setType] = useState('appointments');
  const [range, setRange] = useState({ from: '', to: '' });
  const { data, loading, error, reload } = useFetch(() => adminService.reports({ type, ...range }), [type, range.from, range.to]);
  const rows = useMemo(() => data?.rows || [], [data]);

  const charts = useMemo(() => {
    if (type === 'appointments') return { a: countBy(rows, 'status'), aTitle: 'By status', b: countBy(rows, 'specialty').sort((x, y) => y.value - x.value).slice(0, 6), bTitle: 'By specialty (top 6)' };
    if (type === 'users') return { a: countBy(rows, 'role'), aTitle: 'By role', b: countBy(rows, 'status'), bTitle: 'By status' };
    return { a: countBy(rows, 'verification'), aTitle: 'By verification', b: [...rows].sort((x, y) => y.appointments - x.appointments).slice(0, 6).map((r) => ({ label: r.name.replace('Dr. ', '').split(' ')[0], value: r.appointments })), bTitle: 'Most booked doctors' };
  }, [rows, type]);

  const columns = rows.length ? Object.keys(rows[0]).map((key) => ({
    key, header: key.charAt(0).toUpperCase() + key.slice(1), sortable: true,
    render: (r) => (key === 'status' || key === 'verification' ? <Badge className="capitalize">{r[key]}</Badge> : String(r[key] ?? '—')),
  })) : [];

  return (
    <>
      <PageHeader title="Reports & analytics" description="Generate reports from the demonstration data and export them as CSV."
        actions={<Button icon={Download} onClick={() => downloadCSV(`${type}-report-demo.csv`, rows)} disabled={!rows.length}>Export CSV</Button>} />
      <Tabs tabs={TYPES} active={type} onChange={setType} label="Report type" />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <label className="text-sm fw-600" htmlFor="r-from">From</label>
          <input id="r-from" type="date" className="input" style={{ width: 'auto' }} value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          <label className="text-sm fw-600" htmlFor="r-to">To</label>
          <input id="r-to" type="date" className="input" style={{ width: 'auto' }} value={range.to} min={range.from} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          {(range.from || range.to) && <Button variant="ghost" size="sm" onClick={() => setRange({ from: '', to: '' })}>Clear dates</Button>}
          <span className="text-sm text-muted" style={{ marginLeft: 'auto' }}>{rows.length} rows{data?.generatedAt ? ` · generated ${formatDate(data.generatedAt)}` : ''}</span>
        </div>
      </Card>
      {rows.length > 0 && (
        <div className="grid grid-2 mb-6">
          <Card title={charts.aTitle} icon={PieChart}><DonutChart data={charts.a} title={`${type} ${charts.aTitle}`} /></Card>
          <Card title={charts.bTitle} icon={BarChart3}><BarChart data={charts.b} series={[{ key: 'value', label: 'Count' }]} title={`${type} ${charts.bTitle}`} /></Card>
        </div>
      )}
      <DataTable key={type} columns={columns} rows={rows.map((r, i) => ({ ...r, _id: i }))} keyField="_id" loading={loading} error={error} onRetry={reload} emptyIcon={FileBarChart} emptyTitle="No data for this range" caption={`${type} report`} />
      <Alert type="demo" className="mt-6">CSV values that start with = + - @ are escaped to prevent spreadsheet formula injection.</Alert>
    </>
  );
}
