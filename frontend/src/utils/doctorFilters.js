// Client-side doctor search, filtering and sorting (array methods, Set, Map).

export const DEFAULT_FILTERS = {
  search: '',
  specialty: '',
  city: '',
  minExperience: '',
  minRating: '',
  mode: '',
  maxFee: '',
};

// Filter with array.filter + small predicate functions
export function filterDoctors(doctors, filters = DEFAULT_FILTERS) {
  const { search, specialty, city, minExperience, minRating, mode, maxFee } = { ...DEFAULT_FILTERS, ...filters };
  const term = search.trim().toLowerCase();

  return doctors.filter((doctor) => {
    if (term) {
      const haystack = `${doctor.name} ${doctor.specialty} ${doctor.location?.clinic ?? ''} ${doctor.location?.city ?? ''}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    if (specialty && doctor.specialty !== specialty) return false;
    if (city && doctor.location?.city !== city) return false;
    if (minExperience && doctor.experience < Number(minExperience)) return false;
    if (minRating && doctor.rating < Number(minRating)) return false;
    if (mode && !doctor.consultationModes.includes(mode)) return false;
    if (maxFee && doctor.fee > Number(maxFee)) return false;
    return true;
  });
}

// Comparator functions for array.sort
export const SORTERS = {
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  experience: (a, b) => b.experience - a.experience,
  'fee-asc': (a, b) => a.fee - b.fee,
  'fee-desc': (a, b) => b.fee - a.fee,
  name: (a, b) => a.name.localeCompare(b.name),
  availability: (a, b) => (a.nextAvailable ?? '9999').localeCompare(b.nextAvailable ?? '9999'),
};

export const SORT_OPTIONS = [
  { value: 'rating', label: 'Highest rated' },
  { value: 'experience', label: 'Most experienced' },
  { value: 'fee-asc', label: 'Fee: low to high' },
  { value: 'fee-desc', label: 'Fee: high to low' },
  { value: 'availability', label: 'Earliest available' },
  { value: 'name', label: 'Name (A–Z)' },
];

// Never mutate the original array: copy with spread, then sort
export const sortDoctors = (doctors, sortKey = 'rating') => [...doctors].sort(SORTERS[sortKey] || SORTERS.rating);

// Unique values using Set
export const uniqueSpecialties = (doctors) => [...new Set(doctors.map((d) => d.specialty))].sort();
export const uniqueCities = (doctors) => [...new Set(doctors.map((d) => d.location?.city).filter(Boolean))].sort();

// Fast id -> doctor lookup using Map
export const buildDoctorMap = (doctors) => new Map(doctors.map((d) => [d.id, d]));

// Count of active filters (for the "Clear filters (3)" button)
export const countActiveFilters = (filters) =>
  Object.entries(filters).filter(([key, value]) => key !== 'search' && value !== '' && value !== undefined).length;

export function paginateList(items, page = 1, pageSize = 9) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    page: safePage,
    totalPages,
    total: items.length,
  };
}
