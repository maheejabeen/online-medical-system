import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { UserCheck, CheckCircle2, XCircle, Eye, BadgeCheck, GraduationCap } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { fetchDoctors } from '../../features/doctors/doctorsSlice.js';
import { fetchAdminDashboard } from '../../features/admin/adminSlice.js';
import { formatDate, relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Avatar, Button, Tabs, ToneBadge, EmptyState, SkeletonCards, ErrorState, Modal, Textarea, Alert, ConfirmDialog, Tag } from '../../components/ui/index.js';
import { DoctorDetailsModal } from './DoctorManagementPage.jsx';

export default function DoctorVerificationPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const { data, loading, error, reload } = useFetch(() => adminService.doctors({ verification: tab }), [tab]);
  const [viewing, setViewing] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [busy, setBusy] = useState(false);

  const decide = async (doctor, status, why = '') => {
    setBusy(true);
    try {
      const res = await adminService.verifyDoctor(doctor.id, status, why);
      toast.success(res.message);
      reload();
      dispatch(fetchDoctors());
      dispatch(fetchAdminDashboard());
      setApproving(null);
      setRejecting(null);
      setViewing(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReject = () => {
    if (reason.trim().length < 5) { setReasonError('Please give a reason (at least 5 characters)'); return; }
    decide(rejecting, 'rejected', reason.trim());
  };
  const openReject = (d) => { setReason(''); setReasonError(''); setRejecting(d); };
  const list = data || [];

  return (
    <>
      <PageHeader title="Doctor verification" description="Review applications before doctors become visible to patients." />
      <Tabs tabs={[{ id: 'pending', label: 'Pending' }, { id: 'approved', label: 'Approved' }, { id: 'rejected', label: 'Rejected' }]} active={tab} onChange={setTab} label="Application status" />
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState message={error.message} onRetry={reload} /> : list.length === 0 ? (
        <Card><EmptyState icon={UserCheck} title={`No ${tab} applications`} message={tab === 'pending' ? 'New doctor applications from the Register page appear here.' : undefined} /></Card>
      ) : (
        <div className="grid grid-auto">
          {list.map((d) => (
            <Card key={d.id} as="article">
              <div className="row mb-4">
                <Avatar name={d.name} size={52} rounded />
                <div className="flex-1"><strong style={{ display: 'block' }}>{d.name}</strong><span className="text-sm text-muted">{d.specialty} · {d.location.city}</span></div>
                <ToneBadge value={d.verificationStatus} />
              </div>
              <dl className="info-list" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div><dt>License</dt><dd className="row" style={{ gap: 4 }}><BadgeCheck size={14} aria-hidden="true" />{d.licenseNumber}</dd></div>
                <div><dt>Experience</dt><dd>{d.experience} years</dd></div>
                <div><dt>Applied</dt><dd title={formatDate(d.createdAt)}>{relativeTime(d.createdAt)}</dd></div>
                <div><dt>Email</dt><dd className="truncate">{d.email}</dd></div>
              </dl>
              <p className="text-xs fw-600 text-muted mt-4 mb-2 row" style={{ gap: 4 }}><GraduationCap size={14} aria-hidden="true" /> QUALIFICATIONS</p>
              <ul className="tag-list">{d.qualifications.map((q) => <li key={q}><Tag>{q}</Tag></li>)}</ul>
              {d.verificationNote && tab !== 'pending' && <p className="text-xs text-muted mt-4 mb-0">{d.verificationNote}</p>}
              <div className="row row--wrap mt-4">
                <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewing(d)}>Details</Button>
                {d.verificationStatus === 'pending' && (
                  <>
                    <Button variant="success" size="sm" icon={CheckCircle2} onClick={() => setApproving(d)}>Approve</Button>
                    <Button variant="danger" size="sm" icon={XCircle} onClick={() => openReject(d)}>Reject</Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {viewing && <DoctorDetailsModal doctor={viewing} onClose={() => setViewing(null)} />}
      <ConfirmDialog open={Boolean(approving)} onClose={() => setApproving(null)} onConfirm={() => decide(approving, 'approved')} loading={busy} tone="warning"
        title="Approve this doctor?" confirmLabel="Approve" message={`${approving?.name} will be able to log in and will appear in search results.`}>
        <Alert type="info">Demo reminder: in a real system you would check the license with the medical council first.</Alert>
      </ConfirmDialog>
      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title={`Reject ${rejecting?.name || ''}`}
        footer={<><Button variant="secondary" onClick={() => setRejecting(null)} disabled={busy}>Cancel</Button><Button variant="danger" onClick={submitReject} loading={busy}>Reject application</Button></>}>
        <p className="text-muted">The applicant will see this reason.</p>
        <Textarea label="Rejection reason" required name="reason" value={reason} onChange={(e) => setReason(e.target.value)} error={reasonError} maxLength={300} placeholder="e.g. License number could not be verified" />
      </Modal>
    </>
  );
}
