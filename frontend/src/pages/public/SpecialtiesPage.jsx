import { useMemo, useState } from 'react';
import { Shapes } from 'lucide-react';
import { useDoctors } from '../../hooks/index.js';
import { PageHeader, SkeletonCards, ErrorState, EmptyState } from '../../components/ui/index.js';
import { SpecialtyCard } from '../../components/cards/Cards.jsx';
import { SearchInput } from '../../components/common/Common.jsx';

export default function SpecialtiesPage() {
  const { specialties, loading, error, reload } = useDoctors();
  const [search, setSearch] = useState('');
  const visible = useMemo(
    () => specialties.filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(search.toLowerCase())),
    [specialties, search],
  );
  const totalDoctors = specialties.reduce((sum, s) => sum + s.doctorCount, 0);

  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>
      <PageHeader
        title="Medical specialties"
        description={`${specialties.length} specialties · ${totalDoctors} verified doctors (demo data)`}
        breadcrumbs={[{ label: 'Specialties' }]}
      />
      <div className="toolbar" style={{ maxWidth: 480 }}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search specialties" label="Search specialties" />
      </div>
      {loading && !specialties.length ? <SkeletonCards count={8} height={170} className="grid grid-4" /> : error ? <ErrorState message={error} onRetry={reload} /> : visible.length === 0 ? (
        <EmptyState icon={Shapes} title="No specialty found" message={`Nothing matches "${search}".`} />
      ) : (
        <div className="grid grid-4">
          {visible.map((s) => <SpecialtyCard key={s.id} specialty={s} to={`/doctors?specialty=${encodeURIComponent(s.name)}`} />)}
        </div>
      )}
    </div>
  );
}
