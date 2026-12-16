import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Pencil, Trash2, Shapes, Save } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { fetchSpecialties, fetchDoctors } from '../../features/doctors/doctorsSlice.js';
import { validateForm, required, minLength, maxLength } from '../../utils/validation.js';
import { PageHeader, Card, Button, IconButton, Modal, Input, Textarea, Select, Switch, Alert, ConfirmDialog, ToneBadge, SkeletonCards, ErrorState, EmptyState } from '../../components/ui/index.js';
import { SpecialtyIcon, SPECIALTY_ICON_NAMES, SearchInput } from '../../components/common/Common.jsx';

function SpecialtyModal({ item, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState(item ? { name: item.name, description: item.description, icon: item.icon, active: item.active } : { name: '', description: '', icon: 'Stethoscope', active: true });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const save = async () => {
    const found = validateForm(values, { name: [required('Name'), minLength(2), maxLength(40)], description: [required('Description'), minLength(10), maxLength(200)] });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = item ? await adminService.updateSpecialty(item.id, values) : await adminService.createSpecialty(values);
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
    <Modal open onClose={onClose} title={item ? `Edit ${item.name}` : 'New specialty'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} onClick={save} loading={saving}>Save</Button></>}>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <Input label="Name" name="name" required maxLength={40} value={values.name} onChange={set} error={errors.name} />
      <Textarea label="Description" name="description" required maxLength={200} rows={3} value={values.description} onChange={set} error={errors.description} />
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <Select className="flex-1" label="Icon" name="icon" value={values.icon} onChange={set} options={SPECIALTY_ICON_NAMES} />
        <span className="icon-chip" style={{ marginBottom: 16, width: 46, height: 46 }}><SpecialtyIcon name={values.icon} /></span>
      </div>
      <Switch label="Active" description="Inactive specialties are hidden from patients" name="active" checked={values.active} onChange={set} />
    </Modal>
  );
}

export default function SpecialtyManagementPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminService.specialties(), []);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');

  const refresh = () => { reload(); dispatch(fetchSpecialties()); dispatch(fetchDoctors()); };
  const remove = async () => {
    try {
      await adminService.deleteSpecialty(deleting.id);
      toast.success(`${deleting.name} deleted`);
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
    setDeleting(null);
  };
  const list = (data || []).filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Specialty management" description="Medical specialties shown on the public website." actions={<Button icon={Plus} onClick={() => setModal({})}>New specialty</Button>} />
      <div className="toolbar" style={{ maxWidth: 420 }}><SearchInput value={search} onChange={setSearch} placeholder="Search specialties" label="Search specialties" /></div>
      {loading ? <SkeletonCards count={6} height={160} /> : error ? <ErrorState message={error.message} onRetry={reload} /> : list.length === 0 ? <EmptyState icon={Shapes} title="No specialties" /> : (
        <div className="grid grid-auto">
          {list.map((s) => (
            <Card key={s.id} as="article">
              <div className="row row--between mb-4">
                <span className="icon-chip"><SpecialtyIcon name={s.icon} /></span>
                <ToneBadge value={s.active ? 'active' : 'inactive'} />
              </div>
              <h3 style={{ fontSize: 'var(--fs-md)', marginBottom: 4 }}>{s.name}</h3>
              <p className="text-sm text-muted">{s.description}</p>
              <div className="row row--between">
                <span className="text-sm fw-600">{s.doctorCount} doctor(s)</span>
                <div className="row" style={{ gap: 4 }}>
                  <IconButton icon={Pencil} label={`Edit ${s.name}`} size="sm" onClick={() => setModal({ item: s })} />
                  <IconButton icon={Trash2} label={`Delete ${s.name}`} size="sm" onClick={() => setDeleting(s)} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {modal && <SpecialtyModal item={modal.item} onClose={() => setModal(null)} onSaved={refresh} />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title={`Delete ${deleting?.name}?`} confirmLabel="Delete"
        message={deleting?.doctorCount ? `${deleting.doctorCount} doctor(s) use this specialty, so the server will refuse. Mark it inactive instead.` : 'This specialty will be removed permanently.'} />
    </>
  );
}
