import { useMemo, useState } from 'react';
import { Star, Pencil, Trash2, MessageSquarePlus } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useFetch, useAppointments, useToast } from '../../hooks/index.js';
import { reviewService } from '../../services/index.js';
import { markReviewed } from '../../features/appointments/appointmentsSlice.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, Card, Button, SkeletonCards, ErrorState, EmptyState, ConfirmDialog, Avatar } from '../../components/ui/index.js';
import { ReviewCard } from '../../components/cards/Cards.jsx';
import { ReviewModal } from '../../components/modals/AppointmentModals.jsx';

export default function ReviewsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const reviews = useFetch(() => reviewService.list(), []);
  const { appointments, reload: reloadAppointments } = useAppointments();
  const [modal, setModal] = useState(null); // { appointment?, review? }
  const [deleting, setDeleting] = useState(null);

  const list = useMemo(() => reviews.data || [], [reviews.data]);
  const reviewedIds = useMemo(() => new Set(list.map((r) => r.appointmentId)), [list]);
  const toReview = appointments.filter((a) => a.status === 'completed' && !reviewedIds.has(a.id));

  const onSaved = (review) => {
    reviews.setData((d) => {
      const exists = d.some((r) => r.id === review.id);
      return exists ? d.map((r) => (r.id === review.id ? review : r)) : [review, ...d];
    });
    if (review.appointmentId) dispatch(markReviewed(review.appointmentId));
  };

  const remove = async () => {
    try {
      await reviewService.remove(deleting.id);
      reviews.setData((d) => d.filter((r) => r.id !== deleting.id));
      reloadAppointments();
      toast.success('Review deleted');
    } catch (error) {
      toast.error(error.message);
    }
    setDeleting(null);
  };

  return (
    <>
      <PageHeader title="Reviews & ratings" description="Share feedback about completed consultations. You can edit or delete your reviews." />
      <Card title={`Waiting for your review (${toReview.length})`} icon={MessageSquarePlus} className="mb-6">
        {toReview.length === 0 ? <p className="text-sm text-muted mb-0">No completed consultations are waiting for a review.</p> : (
          <ul className="list-plain">
            {toReview.map((a) => (
              <li key={a.id} className="list-row">
                <Avatar name={a.doctor?.name} size={40} />
                <span className="list-row__main"><strong>{a.doctor?.name}</strong><small>{a.doctor?.specialty} · {formatDate(a.date)}</small></span>
                <Button size="sm" icon={Star} onClick={() => setModal({ appointment: a })}>Write review</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <h2>Your reviews</h2>
      {reviews.loading ? <SkeletonCards count={2} height={150} className="grid grid-2" /> : reviews.error ? <ErrorState message={reviews.error.message} onRetry={reviews.reload} /> : list.length === 0 ? (
        <div className="card"><EmptyState icon={Star} title="No reviews yet" message="After a completed consultation you can rate your doctor." /></div>
      ) : (
        <div className="grid grid-2">
          {list.map((r) => (
            <ReviewCard key={r.id} review={r} showDoctor actions={(
              <>
                <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setModal({ review: r })}>Edit</Button>
                <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(r)}>Delete</Button>
              </>
            )} />
          ))}
        </div>
      )}

      <ReviewModal open={Boolean(modal)} onClose={() => setModal(null)} appointment={modal?.appointment} review={modal?.review} onSaved={onSaved} />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete review?" message="Your review will be removed permanently." confirmLabel="Delete" />
    </>
  );
}
