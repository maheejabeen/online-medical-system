// Patient details for doctors (their own patients) and admins (account view).
import { useParams } from 'react-router-dom';
import { User, CalendarDays, HeartPulse, FileText, ShieldAlert, ArrowLeft, UserX, Eye } from 'lucide-react';
import { useFetch } from '../../hooks/index.js';
import { patientService, recordService } from '../../services/index.js';
import { ageFrom, formatDate, formatTime, modeLabel } from '../../utils/format.js';
import { PageHeader, Card, Avatar, Button, PageLoader, ErrorState, EmptyState, Alert, Tag, StatusBadge, ToneBadge } from '../../components/ui/index.js';
import { DataTable } from '../../components/tables/DataTable.jsx';

function RecordsCard({ patientId }) {
  const { data, loading, error } = useFetch(() => recordService.list({ patientId }), [patientId]);
  return (
    <Card title="Medical records" icon={FileText}>
      {loading ? <p className="text-sm text-muted">Loading…</p> : error ? <p className="text-sm text-muted">{error.message}</p> : data.length === 0 ? <p className="text-sm text-muted">No records.</p> : (
        <ul className="list-plain">{data.map((r) => <li key={r.id} className="list-row"><span className="list-row__main"><strong>{r.title}</strong><small>{r.type} · {formatDate(r.date)}</small></span></li>)}</ul>
      )}
    </Card>
  );
}

export default function PatientDetailsPage({ role }) {
  const { id } = useParams();
  const { data: p, loading, error, reload } = useFetch(() => patientService.get(id), [id]);
  const back = role === 'doctor' ? '/doctor/patients' : '/admin/patients';

  if (loading) return <PageLoader label="Loading patient…" />;
  if (error) {
    return error.status === 403 || error.status === 404
      ? <EmptyState icon={UserX} title="Patient not available" message={error.message} action={<Button to={back}>Back to patients</Button>} />
      : <ErrorState message={error.message} onRetry={reload} />;
  }

  const columns = [
    { key: 'date', header: 'Date', sortable: true, sortValue: (a) => `${a.date}${a.time}`, render: (a) => `${formatDate(a.date)}, ${formatTime(a.time)}` },
    ...(role === 'admin' ? [{ key: 'doctor', header: 'Doctor', render: (a) => a.doctor?.name }] : []),
    { key: 'reason', header: 'Reason', render: (a) => <span className="truncate" style={{ display: 'inline-block', maxWidth: 240 }}>{a.reason}</span> },
    { key: 'mode', header: 'Type', render: (a) => modeLabel(a.mode) },
    { key: 'status', header: 'Status', sortable: true, render: (a) => <StatusBadge status={a.status} /> },
    { key: 'open', header: 'Open', hideLabel: true, align: 'right', render: (a) => <Button variant="ghost" size="sm" icon={Eye} to={`/${role}/appointments/${a.id}`}>View</Button> },
  ];

  return (
    <>
      <PageHeader title={p.name} description={role === 'doctor' ? 'Patient linked to your appointments' : 'Patient account'} actions={<Button variant="secondary" icon={ArrowLeft} to={back}>All patients</Button>} />
      <Alert type="warning" title="Privacy notice">
        {role === 'doctor'
          ? 'You can see this patient only because they booked with you. Use the information only for their care. (Fictional demo data.)'
          : 'Administrators see account and appointment details only. Health information and medical records are hidden from the admin role.'}
      </Alert>
      <div className="grid grid-main-side">
        <div className="stack">
          <Card title="Basic information" icon={User}>
            <div className="row mb-4">
              <Avatar name={p.name} size={64} />
              <div><strong style={{ fontSize: 'var(--fs-md)', display: 'block' }}>{p.name}</strong><ToneBadge value={p.status} /></div>
            </div>
            <dl className="info-list">
              <div><dt>Age</dt><dd>{p.dob ? `${ageFrom(p.dob)} years` : '—'}</dd></div>
              <div><dt>Gender</dt><dd className="capitalize">{p.gender || '—'}</dd></div>
              <div><dt>Phone</dt><dd>{p.phone || '—'}</dd></div>
              <div><dt>Email</dt><dd>{p.email}</dd></div>
              <div><dt>City</dt><dd>{p.city || '—'}</dd></div>
              <div><dt>Patient since</dt><dd>{formatDate(p.createdAt)}</dd></div>
            </dl>
          </Card>
          <Card title={`Appointment history (${p.appointments.length})`} icon={CalendarDays}>
            <DataTable columns={columns} rows={p.appointments} pageSize={5} emptyTitle="No appointments" initialSort={{ key: 'date', dir: 'desc' }} caption="Appointments" />
          </Card>
        </div>
        <div className="stack">
          {role === 'doctor' ? (
            <>
              <Card title="Health summary" icon={HeartPulse}>
                <dl className="stack">
                  <div><dt className="field__label">Blood group</dt><dd style={{ margin: 0 }}><Tag>{p.bloodGroup || 'Unknown'}</Tag></dd></div>
                  {[['Allergies', p.allergies], ['Conditions', p.conditions], ['Medical history', p.pastConditions], ['Current medication', p.medications]].map(([label, items]) => (
                    <div key={label}><dt className="field__label">{label}</dt><dd style={{ margin: '4px 0 0' }}>{items.length ? <ul className="tag-list">{items.map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul> : <span className="text-sm text-muted">None recorded</span>}</dd></div>
                  ))}
                </dl>
              </Card>
              <RecordsCard patientId={p.id} />
            </>
          ) : (
            <Card title="Restricted" icon={ShieldAlert}><p className="text-sm text-muted mb-0">Health information is visible only to the patient and their treating doctors.</p></Card>
          )}
          {p.emergencyContact?.name && (
            <Card title="Emergency contact">
              <p className="mb-0"><strong>{p.emergencyContact.name}</strong> ({p.emergencyContact.relation})<br /><span className="text-sm text-muted">{p.emergencyContact.phone}</span></p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
