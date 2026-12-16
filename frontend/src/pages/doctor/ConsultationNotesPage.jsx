// Notes are linked to appointments. This page lists appointments with or needing notes.
import { useMemo, useState } from 'react';
import { NotebookPen, Eye } from 'lucide-react';
import { useAppointments } from '../../hooks/index.js';
import { searchAppointments } from '../../utils/appointments.js';
import { formatDate, formatTime, relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Avatar, Button, Tabs, EmptyState, SkeletonCards, ErrorState, Alert, StatusBadge } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';

export default function ConsultationNotesPage() {
  const { appointments, loading, error, reload } = useAppointments();
  const [tab, setTab] = useState('with');
  const [search, setSearch] = useState('');

  const relevant = useMemo(() => appointments.filter((a) => ['completed', 'confirmed'].includes(a.status)), [appointments]);
  const withNotes = relevant.filter((a) => a.notes.length > 0);
  const missing = relevant.filter((a) => a.status === 'completed' && a.notes.length === 0);
  const list = searchAppointments(tab === 'with' ? withNotes : missing, search).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader title="Consultation notes" description="Notes you wrote for each appointment." />
      <Alert type="demo" title="Simulated academic environment">These notes are fictional and this is not a real electronic medical record system.</Alert>
      <Tabs tabs={[{ id: 'with', label: 'With notes', count: withNotes.length }, { id: 'missing', label: 'Completed without notes', count: missing.length }]} active={tab} onChange={setTab} label="Notes filter" />
      <div className="toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Search patient or reason" label="Search notes" /></div>
      {loading ? <SkeletonCards count={3} height={150} className="stack" /> : error ? <ErrorState message={error} onRetry={reload} /> : list.length === 0 ? (
        <Card><EmptyState icon={NotebookPen} title={tab === 'with' ? 'No notes yet' : 'Every completed visit has notes'} /></Card>
      ) : (
        <div className="stack">
          {list.map((a) => (
            <Card key={a.id} as="article">
              <div className="row row--between row--wrap">
                <div className="row"><Avatar name={a.patient?.name} size={40} /><div><strong style={{ display: 'block' }}>{a.patient?.name}</strong><span className="text-xs text-muted">{formatDate(a.date)} · {formatTime(a.time)} · {a.reference}</span></div></div>
                <div className="row"><StatusBadge status={a.status} /><Button size="sm" variant={a.notes.length ? 'secondary' : 'primary'} icon={a.notes.length ? Eye : NotebookPen} to={`/doctor/appointments/${a.id}`}>{a.notes.length ? 'Open' : 'Add note'}</Button></div>
              </div>
              {a.notes.length > 0 && (
                <ul className="list-plain mt-4">
                  {a.notes.map((n) => <li key={n.id} className="list-row"><span className="list-row__main"><p className="mb-0 text-sm">{n.text}</p><small>{relativeTime(n.updatedAt || n.createdAt)}</small></span></li>)}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
