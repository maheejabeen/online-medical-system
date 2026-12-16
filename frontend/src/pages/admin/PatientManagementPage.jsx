import { useState } from 'react';
import { Eye, Pencil, UserX, UserCheck, Users } from 'lucide-react';
import { useFetch, useDebounce, useToast } from '../../hooks/index.js';
import { adminService, patientService } from '../../services/index.js';
import { formatDate } from '../../utils/format.js';
import { validateForm, required, phone, minLength, maxLength } from '../../utils/validation.js';
import { PageHeader, Card, Avatar, ToneBadge, IconButton, Modal, Button, Input, Alert, ConfirmDialog } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

function EditPatientModal({ patient, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({ name: patient.name, phone: patient.phone || '', city: patient.city || '', address: patient.address || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const save = async () => {
    const found = validateForm(values, { name: [required('Name'), minLength(2), maxLength(60)], phone: [required('Phone'), phone()], address: [maxLength(200)] });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await patientService.update(patient.id, values);
      toast.success('Patient updated');
      onSaved();
      onClose();
    } catch (err) {
      setErrors({ form: err.message, ...(err.errors || {}) });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal open onClose={onClose} title={`Edit ${patient.name}`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Save</Button></>}>
      <Alert type="demo">Admins can edit contact details only. Health information is managed by the patient.</Alert>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <Input label="Name" name="name" required value={values.name} onChange={set} error={errors.name} />
      <Input label="Phone" name="phone" type="tel" required value={values.phone} onChange={set} error={errors.phone} />
      <div className="form-grid">
        <Input label="City" name="city" value={values.city} onChange={set} />
        <Input label="Address" name="address" value={values.address} onChange={set} error={errors.address} />
      </div>
    </Modal>
  );
}

export default function PatientManagementPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload } = useFetch(() => patientService.list({ search: debounced, status }), [debounced, status]);

  const toggle = async () => {
    setBusy(true);
    try {
      const next = toggling.status === 'active' ? 'inactive' : 'active';
      await adminService.updateUser(toggling.userId, { status: next });
      toast.success(`${toggling.name} is now ${next}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setToggling(null);
    }
  };

  const columns = [
    { key: 'name', header: 'Patient', sortable: true, render: (p) => <div className="cell-user"><Avatar name={p.name} size={36} /><div><strong>{p.name}</strong><small>{p.email}</small></div></div> },
    { key: 'phone', header: 'Phone' },
    { key: 'city', header: 'City', sortable: true, render: (p) => p.city || '—' },
    { key: 'appointmentCount', header: 'Appointments', sortable: true },
    { key: 'lastVisit', header: 'Last visit', sortable: true, render: (p) => (p.lastVisit ? formatDate(p.lastVisit) : '—') },
    { key: 'status', header: 'Status', sortable: true, render: (p) => <ToneBadge value={p.status} /> },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (p) => (
      <div className="table-actions">
        <Button variant="ghost" size="sm" icon={Eye} to={`/admin/patients/${p.id}`}>View</Button>
        <IconButton icon={Pencil} label={`Edit ${p.name}`} size="sm" onClick={() => setEditing(p)} />
        <IconButton icon={p.status === 'active' ? UserX : UserCheck} label={p.status === 'active' ? `Deactivate ${p.name}` : `Activate ${p.name}`} size="sm" onClick={() => setToggling(p)} />
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Patient management" description="Patient accounts and appointment history. Health records are hidden from admins." />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or phone" label="Search patients" />
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>
      </Card>
      <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload} emptyIcon={Users} emptyTitle="No patients found" caption="Patients" />
      {editing && <EditPatientModal patient={editing} onClose={() => setEditing(null)} onSaved={reload} />}
      <ConfirmDialog open={Boolean(toggling)} onClose={() => setToggling(null)} onConfirm={toggle} loading={busy} tone="warning"
        title={toggling?.status === 'active' ? 'Deactivate patient?' : 'Activate patient?'} confirmLabel={toggling?.status === 'active' ? 'Deactivate' : 'Activate'}
        message={toggling?.status === 'active' ? `${toggling?.name} will not be able to log in.` : `${toggling?.name} will be able to log in again.`} />
    </>
  );
}
