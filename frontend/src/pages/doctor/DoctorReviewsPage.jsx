import { useState } from 'react';
import { Star } from 'lucide-react';
import { useFetch } from '../../hooks/index.js';
import { reviewService } from '../../services/index.js';
import { PageHeader, Card, RatingStars, SkeletonCards, ErrorState, EmptyState, Tabs } from '../../components/ui/index.js';
import { ReviewCard } from '../../components/cards/Cards.jsx';

export default function DoctorReviewsPage() {
  const { data, loading, error, reload } = useFetch(() => reviewService.list(), []);
  const [filter, setFilter] = useState('all');
  const reviews = data || [];
  const average = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0;
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  const visible = filter === 'all' ? reviews : reviews.filter((r) => r.rating === Number(filter));

  return (
    <>
      <PageHeader title="Patient reviews" description="Feedback from your consultations." />
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <div className="grid grid-main-side">
          <div className="stack">
            <Tabs tabs={[{ id: 'all', label: 'All', count: reviews.length }, ...counts.map((c) => ({ id: String(c.star), label: `${c.star}★`, count: c.count }))]} active={filter} onChange={setFilter} label="Filter by rating" />
            {visible.length === 0 ? <Card><EmptyState icon={Star} title="No reviews in this group" /></Card> : visible.map((r) => <ReviewCard key={r.id} review={r} />)}
          </div>
          <Card title="Rating overview" icon={Star}>
            <p style={{ fontSize: '3rem', margin: 0, color: 'var(--color-text-heading)' }}>{average || '—'}</p>
            <RatingStars value={average} count={reviews.length} showValue={false} />
            <div className="stack-sm mt-6">
              {counts.map(({ star, count }) => (
                <div key={star} className="row text-sm">
                  <span style={{ width: 32 }}>{star}★</span>
                  <div className="progress flex-1"><div className="progress__bar" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} /></div>
                  <span className="text-muted" style={{ width: 24, textAlign: 'right' }}>{count}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
