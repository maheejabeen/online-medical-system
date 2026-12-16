import { useState } from 'react';
import { EyeOff, Eye, Trash2, Star } from 'lucide-react';
import { useFetch, useDebounce, useToast } from '../../hooks/index.js';
import { reviewService } from '../../services/index.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, Card, RatingStars, IconButton, ToneBadge, ConfirmDialog } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

export default function ReviewsManagementPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');
  const [visibility, setVisibility] = useState('');
  const [deleting, setDeleting] = useState(null);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload, setData } = useFetch(() => reviewService.list({ search: debounced, rating, visibility }), [debounced, rating, visibility]);

  const toggle = async (r) => {
    try {
      const res = await reviewService.update(r.id, { hidden: !r.hidden });
      setData((list) => list.map((x) => (x.id === r.id ? { ...x, hidden: !r.hidden } : x)));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };
  const remove = async () => {
    try {
      await reviewService.remove(deleting.id);
      setData((list) => list.filter((x) => x.id !== deleting.id));
      toast.success('Review deleted');
    } catch (err) {
      toast.error(err.message);
    }
    setDeleting(null);
  };

  const columns = [
    { key: 'doctorName', header: 'Doctor', sortable: true },
    { key: 'patientName', header: 'Patient', sortable: true },
    { key: 'rating', header: 'Rating', sortable: true, render: (r) => <RatingStars value={r.rating} showValue={false} size={13} /> },
    { key: 'comment', header: 'Comment', render: (r) => <span className="text-sm" style={{ display: 'inline-block', maxWidth: 320 }}>{r.comment}</span> },
    { key: 'createdAt', header: 'Date', sortable: true, render: (r) => formatDate(r.createdAt) },
    { key: 'hidden', header: 'Visibility', sortable: true, render: (r) => <ToneBadge value={r.hidden ? 'hidden' : 'visible'} /> },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (r) => (
      <div className="table-actions">
        <IconButton icon={r.hidden ? Eye : EyeOff} label={r.hidden ? 'Show review' : 'Hide review'} size="sm" onClick={() => toggle(r)} />
        <IconButton icon={Trash2} label="Delete review" size="sm" onClick={() => setDeleting(r)} />
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Reviews management" description="Moderate patient reviews. Hidden reviews do not count towards ratings." />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search comment, doctor or patient" label="Search reviews" />
          <select className="select" value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Rating">
            <option value="">All ratings</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
          </select>
          <select className="select" value={visibility} onChange={(e) => setVisibility(e.target.value)} aria-label="Visibility">
            <option value="">All</option><option value="visible">Visible</option><option value="hidden">Hidden</option>
          </select>
        </div>
      </Card>
      <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload} emptyIcon={Star} emptyTitle="No reviews found" caption="Reviews" initialSort={{ key: 'createdAt', dir: 'desc' }} />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete review?" message="The review will be removed permanently and the doctor's rating recalculated." confirmLabel="Delete" />
    </>
  );
}
