import { useEffect, useState } from 'react';
import { Eye, Pencil, Power, Stethoscope, Save } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useFetch, useDebounce, useToast, useDoctors } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { fetchDoctors } from '../../features/doctors/doctorsSlice.js';
import { formatCurrency, modeLabel } from '../../utils/format.js';
import { validateForm, required, numberRange, minLength } from '../../utils/validation.js';
import { WEEKDAYS_SHORT } from '../../utils/dates.js';
import { PageHeader, Card, Avatar, Badge, ToneBadge, IconButton, Modal, Button, Input, Select, Alert, ConfirmDialog, RatingStars } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

function EditDoctorModal({ doctor, specialties, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({ name: doctor.name, specialty: doctor.specialty, experience: String(doctor.experience), fee: String(doctor.fee) });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const save = async () => {
    const found = validateForm(values, { name: [required('Name'), minLength(2)], specialty: [required('Specialty')], experience: [required('Experience'), numberRange(0, 60)], fee: [required('Fee'), numberRange(0, 100000)] });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await adminService.updateDoctor(doctor.id, { ...values, experience: Number(values.experience), fee: Number(values.fee) });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors({ form: err.message, ...(err.errors || {}) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Edit ${doctor.name}`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} onClick={save} loading={saving}>Save</Button></>}>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <Input label="Name" name="name" required value={values.name} onChange={set} error={errors.name} />
      <Select label="Specialty" name="specialty" required value={values.specialty} onChange={set} options={specialties.map((s) => s.name)} error={errors.specialty} />
      <div className="form-grid">
        <Input label="Experience (years)" type="number" name="experience" value={values.experience} onChange={set} error={errors.experience} />
        <Input label="Fee (₹)" type="number" name="fee" value={values.fee} onChange={set} error={errors.fee} />
      </div>
    </Modal>
  );
}

export function DoctorDetailsModal({ doctor, onClose, footer }) {
  const d = doctor; // the admin list already has every detail
  return (
    <Modal open onClose={onClose} title={d.name} size="lg" footer={footer || <Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="row mb-4">
        <Avatar name={d.name} size={64} rounded />
        <div>
          <strong style={{ display: 'block' }}>{d.specialty}</strong>
          <span className="text-sm text-muted">{d.email}</span>
          <div className="row mt-2"><ToneBadge value={d.verificationStatus} />{d.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}</div>
        </div>
      </div>
      <dl className="info-list">
        <div><dt>License number</dt><dd>{d.licenseNumber}</dd></div>
        <div><dt>Experience</dt><dd>{d.experience} years</dd></div>
        <div><dt>Fee</dt><dd>{formatCurrency(d.fee)}</dd></div>
        <div><dt>Location</dt><dd>{d.location?.clinic}, {d.location?.city}</dd></div>
        <div><dt>Qualifications</dt><dd>{d.qualifications?.join(', ')}</dd></div>
        <div><dt>Languages</dt><dd>{d.languages?.join(', ')}</dd></div>
        <div><dt>Consultation types</dt><dd>{d.consultationModes?.map(modeLabel).join(', ')}</dd></div>
        <div><dt>Rating</dt><dd><RatingStars value={d.rating} count={d.reviewCount} size={13} /></dd></div>
        {d.schedule && <div style={{ gridColumn: '1 / -1' }}><dt>Working days</dt><dd>{Object.entries(d.schedule.days).filter(([, x]) => x.enabled).map(([k, x]) => `${WEEKDAYS_SHORT[k]} ${x.start}–${x.end}`).join(' · ')}</dd></div>}
        {d.verificationNote && <div style={{ gridColumn: '1 / -1' }}><dt>Verification note</dt><dd style={{ fontWeight: 400 }}>{d.verificationNote}</dd></div>}
      </dl>
    </Modal>
  );
}

export default function DoctorManagementPage() {
  const toast = useToast();
  const dispatch = useDispatch();
  const { specialties } = useDoctors();
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [status, setStatus] = useState('');
  const [verification, setVerification] = useState('approved');
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload } = useFetch(() => adminService.doctors({ search: debounced, specialty, status, verification }), [debounced, specialty, status, verification]);

  // keep the public doctor list (Redux) fresh after admin changes
  const refresh = () => { reload(); dispatch(fetchDoctors()); };
  useEffect(() => () => { dispatch(fetchDoctors()); }, [dispatch]);

  const toggle = async () => {
    try {
      const res = await adminService.updateDoctor(toggling.id, { active: !toggling.active });
      toast.success(`${toggling.name} ${toggling.active ? 'deactivated' : 'activated'}`);
      refresh();
      return res;
    } catch (err) {
      toast.error(err.message);
    } finally {
      setToggling(null);
    }
    return null;
  };

  const columns = [
    { key: 'name', header: 'Doctor', sortable: true, render: (d) => <div className="cell-user"><Avatar name={d.name} size={36} rounded /><div><strong>{d.name}</strong><small>{d.email}</small></div></div> },
    { key: 'specialty', header: 'Specialty', sortable: true },
    { key: 'experience', header: 'Experience', sortable: true, render: (d) => `${d.experience} yrs` },
    { key: 'qualifications', header: 'Qualifications', render: (d) => <span className="text-sm">{d.qualifications.join(', ')}</span> },
    { key: 'workingDays', header: 'Availability', sortable: true, render: (d) => `${d.workingDays} days/week` },
    { key: 'status', header: 'Status', sortable: true, sortValue: (d) => `${d.verificationStatus}${d.active}`, render: (d) => (d.verificationStatus !== 'approved' ? <ToneBadge value={d.verificationStatus} /> : <ToneBadge value={d.active ? 'active' : 'inactive'} />) },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (d) => (
      <div className="table-actions">
        <IconButton icon={Eye} label={`View ${d.name}`} size="sm" onClick={() => setViewing(d)} />
        <IconButton icon={Pencil} label={`Edit ${d.name}`} size="sm" onClick={() => setEditing(d)} />
        {d.verificationStatus === 'approved' && <IconButton icon={Power} label={d.active ? `Deactivate ${d.name}` : `Activate ${d.name}`} size="sm" onClick={() => setToggling(d)} />}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Doctor management" description="Manage doctor profiles and visibility." actions={<Button variant="secondary" icon={Stethoscope} to="/admin/verification">Verification queue</Button>} />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or city" label="Search doctors" />
          <select className="select" value={specialty} onChange={(e) => setSpecialty(e.target.value)} aria-label="Specialty">
            <option value="">All specialties</option>{specialties.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <select className="select" value={verification} onChange={(e) => setVerification(e.target.value)} aria-label="Verification">
            <option value="">All applications</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option>
          </select>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Active & inactive</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>
      </Card>
      <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload} emptyIcon={Stethoscope} emptyTitle="No doctors found" caption="Doctors" />
      {viewing && <DoctorDetailsModal doctor={viewing} onClose={() => setViewing(null)} />}
      {editing && <EditDoctorModal doctor={editing} specialties={specialties} onClose={() => setEditing(null)} onSaved={refresh} />}
      <ConfirmDialog open={Boolean(toggling)} onClose={() => setToggling(null)} onConfirm={toggle} tone="warning"
        title={toggling?.active ? 'Deactivate doctor?' : 'Activate doctor?'} confirmLabel={toggling?.active ? 'Deactivate' : 'Activate'}
        message={toggling?.active ? `${toggling?.name} will be hidden from patients and cannot log in. Existing appointments stay unchanged.` : `${toggling?.name} will be visible to patients again.`} />
    </>
  );
}
