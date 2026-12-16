import { useMemo } from 'react';
import { Heart, Search } from 'lucide-react';
import { useDoctors, useFavorites } from '../../hooks/index.js';
import { buildDoctorMap } from '../../utils/doctorFilters.js';
import { PageHeader, Button, SkeletonCards, EmptyState, ErrorState } from '../../components/ui/index.js';
import { DoctorCard } from '../../components/cards/DoctorCard.jsx';

export default function FavoritesPage() {
  const { doctors, loading, error, reload } = useDoctors();
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  // Map gives fast id -> doctor lookup; doctors that no longer exist are skipped
  const favorites = useMemo(() => {
    const byId = buildDoctorMap(doctors);
    return favoriteIds.map((id) => byId.get(id)).filter(Boolean);
  }, [doctors, favoriteIds]);

  return (
    <>
      <PageHeader title="Favourite doctors" description="Doctors you saved for quick booking. Saved in this browser (localStorage)." actions={<Button variant="secondary" icon={Search} to="/patient/doctors">Find more doctors</Button>} />
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : favorites.length === 0 ? (
        <div className="card"><EmptyState icon={Heart} title="No favourites yet" message="Tap the heart on a doctor card to save them here." action={<Button to="/patient/doctors">Browse doctors</Button>} /></div>
      ) : (
        <div className="grid grid-auto">
          {favorites.map((d) => <DoctorCard key={d.id} doctor={d} isFavorite={isFavorite(d.id)} onToggleFavorite={toggleFavorite} />)}
        </div>
      )}
    </>
  );
}
