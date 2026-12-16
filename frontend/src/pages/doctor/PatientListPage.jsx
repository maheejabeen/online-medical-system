import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, LayoutGrid, List, Eye } from 'lucide-react';
import { useFetch, useDebounce } from '../../hooks/index.js';
import { patientService } from '../../services/index.js';
import { ageFrom, formatDate } from '../../utils/format.js';
import { PageHeader, Card, Avatar, Button, SkeletonCards, ErrorState, EmptyState } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { PatientCard } from '../../components/cards/Cards.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

export default function PatientListPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [gender, setGender] = useState('');
  const [sort, setSort] = useState('recent');
  const [layout, setLayout] = useState('grid');
  const debounced = useDebounce(search, 300);
  useEffect(() => { setSearch(params.get('search') || ''); }, [params]);

  // Server-side search and filtering via query parameters
  const { data, loading, error, reload } = useFetch(() => patientService.list({ search: debounced, gender }), [debounced, gender]);
  const sorters = {
    recent: (a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || ''),
    name: (a, b) => a.name.localeCompare(b.name),
    appointments: (a, b) => b.appointmentCount - a.appointmentCount,
  };
  const patients = [...(data || [])].sort(sorters[sort]);

  const columns = [
    { key: 'name', header: 'Patient', sortable: true, render: (p) => <div className="cell-user"><Avatar name={p.name} size={36} /><div><strong>{p.name}</strong><small>{p.email}</small></div></div> },
    { key: 'age', header: 'Age', sortable: true, sortValue: (p) => ageFrom(p.dob) || 0, render: (p) => (p.dob ? `${ageFrom(p.dob)} yrs` : '—') },
    { key: 'gender', header: 'Gender', render: (p) => <span className="capitalize">{p.gender || '—'}</span> },
    { key: 'appointmentCount', header: 'Visits', sortable: true },
    { key: 'lastVisit', header: 'Last visit', sortable: true, render: (p) => (p.lastVisit ? formatDate(p.lastVisit) : '—') },
    { key: 'open', header: 'Open', hideLabel: true, align: 'right', render: (p) => <Button variant="ghost" size="sm" icon={Eye} to={`/doctor/patients/${p.id}`}>View</Button> },
  ];

  return (
    <>
      <PageHeader title="Patients" description="People who have booked appointments with you." />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email or phone" label="Search patients" />
          <label htmlFor="p-gender" className="sr-only">Gender</label>
          <select id="p-gender" className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="">All genders</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
          </select>
          <label htmlFor="p-sort" className="sr-only">Sort</label>
          <select id="p-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Most recent visit</option><option value="name">Name (A–Z)</option><option value="appointments">Most visits</option>
          </select>
          <div className="segmented" role="group" aria-label="Layout">
            <button type="button" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}><LayoutGrid aria-hidden="true" /> Cards</button>
            <button type="button" aria-pressed={layout === 'table'} onClick={() => setLayout('table')}><List aria-hidden="true" /> Table</button>
          </div>
        </div>
      </Card>
      {layout === 'table' ? (
        <DataTable columns={columns} rows={patients} loading={loading} error={error} onRetry={reload} emptyIcon={Users} emptyTitle="No patients found" caption="Patients" />
      ) : loading ? <SkeletonCards count={6} height={200} /> : error ? <ErrorState message={error.message} onRetry={reload} /> : patients.length === 0 ? (
        <Card><EmptyState icon={Users} title="No patients found" message={search ? 'Try a different search.' : 'Patients appear here after they book with you.'} /></Card>
      ) : (
        <div className="grid grid-auto">{patients.map((p) => <PatientCard key={p.id} patient={p} to={`/doctor/patients/${p.id}`} />)}</div>
      )}
    </>
  );
}
