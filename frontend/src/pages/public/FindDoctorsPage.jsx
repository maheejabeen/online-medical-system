import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, SlidersHorizontal, SearchX, RotateCcw } from 'lucide-react';
import { useDoctors, useDebounce, useFavorites, useAuth } from '../../hooks/index.js';
import { doctorService } from '../../services/index.js';
import { PageHeader, Button, Select, Input, Pagination, SkeletonCards, ErrorState, EmptyState, Card } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DoctorCard } from '../../components/cards/DoctorCard.jsx';
import { DEFAULT_FILTERS, filterDoctors, sortDoctors, SORT_OPTIONS, uniqueCities, countActiveFilters, paginateList } from '../../utils/doctorFilters.js';
import { todayKey } from '../../utils/dates.js';
import { local } from '../../utils/storage.js';

const PAGE_SIZE = 9;

export default function FindDoctorsPage({ embedded = false }) {
  const [params, setParams] = useSearchParams();
  const { doctors, specialties, loading, error, reload } = useDoctors();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { role } = useAuth();

  // Filters start from the URL, so search links can be shared
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    search: params.get('search') || '',
    specialty: params.get('specialty') || '',
    city: params.get('city') || '',
  }));
  const [availableOn, setAvailableOn] = useState('');
  const [availableIds, setAvailableIds] = useState(null); // Set of ids, or null = no date filter
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [sort, setSort] = useState('rating');
  const [layout, setLayout] = useState(() => local.get('doctor-layout', 'grid'));
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebounce(filters.search, 250);

  // keep URL in sync with the main filters
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch) next.set('search', debouncedSearch);
    if (filters.specialty) next.set('specialty', filters.specialty);
    if (filters.city) next.set('city', filters.city);
    setParams(next, { replace: true });
  }, [debouncedSearch, filters.specialty, filters.city, setParams]);

  // React to top-bar searches (URL changes from outside this page)
  const urlSearch = params.get('search') || '';
  useEffect(() => {
    setFilters((f) => (f.search === urlSearch || debouncedSearch === urlSearch ? f : { ...f, search: urlSearch }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch]);

  // Date availability needs the server (it knows the bookings)
  useEffect(() => {
    if (!availableOn) { setAvailableIds(null); return undefined; }
    let active = true;
    setAvailabilityLoading(true);
    doctorService.list({ availableOn })
      .then((res) => active && setAvailableIds(new Set(res.data.map((d) => d.id))))
      .catch(() => active && setAvailableIds(null))
      .finally(() => active && setAvailabilityLoading(false));
    return () => { active = false; };
  }, [availableOn]);

  useEffect(() => { local.set('doctor-layout', layout); }, [layout]);
  useEffect(() => { setPage(1); }, [debouncedSearch, filters.specialty, filters.city, filters.minExperience, filters.minRating, filters.mode, filters.maxFee, availableOn, sort]);

  // Derived data (array filter + sort), recalculated only when inputs change
  const results = useMemo(() => {
    let list = filterDoctors(doctors, { ...filters, search: debouncedSearch });
    if (availableIds) list = list.filter((d) => availableIds.has(d.id));
    return sortDoctors(list, sort);
  }, [doctors, filters, debouncedSearch, availableIds, sort]);

  const pageData = paginateList(results, page, PAGE_SIZE);
  const activeCount = countActiveFilters(filters) + (availableOn ? 1 : 0);
  const cities = useMemo(() => uniqueCities(doctors), [doctors]);

  const update = (event) => setFilters((f) => ({ ...f, [event.target.name]: event.target.value }));
  const clearAll = () => { setFilters(DEFAULT_FILTERS); setAvailableOn(''); setSort('rating'); };
  const bookTo = (id) => (role && role !== 'patient' ? `/doctors/${id}` : `/patient/book?doctor=${id}`);

  const content = (
    <>
      <PageHeader
        title="Find doctors"
        description="Search verified doctors and book a time that works for you."
        breadcrumbs={embedded ? undefined : [{ label: 'Find doctors' }]}
      />
      <div className="search-layout">
        <aside className={`card filter-panel ${showFilters ? '' : 'filter-panel--closed'}`} aria-label="Filters">
          <div className="row row--between mb-4">
            <h2 className="card__title"><SlidersHorizontal aria-hidden="true" /> Filters</h2>
            <button type="button" className="btn btn--ghost btn--sm filter-toggle" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              {showFilters ? 'Hide' : 'Show'}{activeCount ? ` (${activeCount})` : ''}
            </button>
          </div>
          <div className="filter-panel__body">
            <Select label="Specialty" name="specialty" value={filters.specialty} onChange={update} placeholder="All specialties" options={specialties.map((s) => s.name)} />
            <Select label="City" name="city" value={filters.city} onChange={update} placeholder="Any city" options={cities} />
            <Select label="Consultation type" name="mode" value={filters.mode} onChange={update} placeholder="Any type"
              options={[{ value: 'in-person', label: 'In-person' }, { value: 'video', label: 'Video call' }, { value: 'phone', label: 'Phone call' }]} />
            <Select label="Experience" name="minExperience" value={filters.minExperience} onChange={update} placeholder="Any experience"
              options={[{ value: '5', label: '5+ years' }, { value: '10', label: '10+ years' }, { value: '15', label: '15+ years' }]} />
            <Select label="Rating" name="minRating" value={filters.minRating} onChange={update} placeholder="Any rating"
              options={[{ value: '4.5', label: '4.5 ★ and above' }, { value: '4', label: '4 ★ and above' }, { value: '3', label: '3 ★ and above' }]} />
            <Select label="Maximum fee" name="maxFee" value={filters.maxFee} onChange={update} placeholder="Any fee"
              options={[{ value: '500', label: 'Up to ₹500' }, { value: '750', label: 'Up to ₹750' }, { value: '1000', label: 'Up to ₹1,000' }]} />
            <Input label="Available on" type="date" min={todayKey()} value={availableOn} onChange={(e) => setAvailableOn(e.target.value)}
              hint={availabilityLoading ? 'Checking free slots…' : 'Shows doctors with free slots that day'} />
            <Button variant="secondary" block icon={RotateCcw} onClick={clearAll} disabled={!activeCount && !filters.search}>
              Clear filters{activeCount ? ` (${activeCount})` : ''}
            </Button>
          </div>
        </aside>

        <section aria-label="Search results">
          <div className="toolbar">
            <SearchInput value={filters.search} onChange={(v) => setFilters((f) => ({ ...f, search: v }))} placeholder="Search by name, specialty, clinic or city" label="Search doctors" />
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="segmented" role="group" aria-label="Layout">
              <button type="button" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}><LayoutGrid aria-hidden="true" /> Grid</button>
              <button type="button" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><List aria-hidden="true" /> List</button>
            </div>
          </div>
          <p className="text-sm text-muted" aria-live="polite">{loading ? 'Loading doctors…' : `${results.length} doctor${results.length === 1 ? '' : 's'} found`}</p>

          {loading ? <SkeletonCards count={6} /> : error ? <Card><ErrorState message={error} onRetry={reload} /></Card> : results.length === 0 ? (
            <Card><EmptyState icon={SearchX} title="No doctors match your search" message="Try removing a filter or searching for a different specialty." action={<Button variant="secondary" onClick={clearAll}>Clear all filters</Button>} /></Card>
          ) : (
            <>
              <div className={`grid grid-auto ${layout === 'list' ? 'doctor-list--list' : ''}`}>
                {pageData.items.map((d) => (
                  <DoctorCard key={d.id} doctor={d} layout={layout} isFavorite={isFavorite(d.id)} onToggleFavorite={role === 'patient' ? toggleFavorite : undefined} bookTo={bookTo(d.id)} />
                ))}
              </div>
              <Pagination page={pageData.page} totalPages={pageData.totalPages} total={pageData.total} pageSize={PAGE_SIZE} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            </>
          )}
        </section>
      </div>
    </>
  );

  return embedded ? content : <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>{content}</div>;
}
