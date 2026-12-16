import { useMemo } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useAppointments } from '../../hooks/index.js';
import { sortAppointments } from '../../utils/appointments.js';
import { ageFrom, formatLongDate, formatTime, modeLabel, relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Avatar, Badge, EmptyState, SkeletonCards, ErrorState, Button, Alert } from '../../components/ui/index.js';
import { AppointmentActions } from '../../components/common/AppointmentActions.jsx';

export default function AppointmentRequestsPage() {
  const { appointments, loading, error, reload } = useAppointments();
  const requests = useMemo(() => sortAppointments(appointments.filter((a) => a.status === 'pending'), 'date-asc'), [appointments]);

  return (
    <>
      <PageHeader title="Appointment requests" description="Confirm, decline (with a reason) or suggest a new time." />
      <Alert type="info">Patients are notified automatically when you confirm, decline or reschedule a request.</Alert>
      {loading ? <SkeletonCards count={3} height={180} className="stack" /> : error ? <ErrorState message={error} onRetry={reload} /> : requests.length === 0 ? (
        <Card><EmptyState icon={ClipboardCheck} title="All caught up" message="There are no pending requests right now." action={<Button variant="secondary" to="/doctor/appointments">View all appointments</Button>} /></Card>
      ) : (
        <div className="stack">
          {requests.map((a) => (
            <Card key={a.id} as="article" aria-label={`Request from ${a.patient?.name}`}>
              <div className="row row--between row--wrap" style={{ alignItems: 'flex-start' }}>
                <div className="row">
                  <Avatar name={a.patient?.name} size={52} />
                  <div>
                    <strong style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'var(--color-text-heading)' }}>{a.patient?.name}</strong>
                    <span className="text-sm text-muted capitalize">{[a.patient?.gender, a.patient?.dob && `${ageFrom(a.patient.dob)} yrs`].filter(Boolean).join(' · ')}</span>
                  </div>
                </div>
                <div className="text-right">
                  <Badge tone="warning">Requested {relativeTime(a.createdAt)}</Badge>
                  <p className="text-xs text-muted mt-2 mb-0">{a.reference}</p>
                </div>
              </div>
              <dl className="info-list mt-4">
                <div><dt>Date</dt><dd>{formatLongDate(a.date)}</dd></div>
                <div><dt>Time</dt><dd>{formatTime(a.time)}</dd></div>
                <div><dt>Type</dt><dd>{modeLabel(a.mode)}</dd></div>
                <div style={{ gridColumn: '1 / -1' }}><dt>Reason</dt><dd style={{ fontWeight: 400 }}>{a.reason}</dd></div>
              </dl>
              <div className="row row--wrap mt-4">
                <AppointmentActions appointment={a} role="doctor" size={undefined} />
                <Button variant="ghost" to={`/doctor/appointments/${a.id}`}>Details</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
