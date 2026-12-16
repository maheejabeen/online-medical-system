import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserPlus, Pencil, Trash2, UserX, UserCheck, Users } from 'lucide-react';
import { useFetch, useDebounce, useToast, useAuth } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { adminService } from '../../services/index.js';
import { required, email, phone, minLength, maxLength, strongPassword } from '../../utils/validation.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, Card, Button, IconButton, Avatar, Badge, ToneBadge, Modal, Input, Select, PasswordInput, Alert, ConfirmDialog } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';

const createSchema = {
  name: [required('Name'), minLength(2), maxLength(60)],
  email: [required('Email'), email()],
  phone: [required('Phone'), phone()],
  role: [required('Role')],
  password: [required('Password'), strongPassword()],
};
const editSchema = { name: [required('Name'), minLength(2), maxLength(60)], phone: [required('Phone'), phone()] };

function UserModal({ open, onClose, user, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(user);
  const form = useForm(isEdit ? { name: user.name, phone: user.phone } : { name: '', email: '', phone: '', role: 'patient', password: '' }, isEdit ? editSchema : createSchema);
  useEffect(() => {
    if (open) form.reset(isEdit ? { name: user.name, phone: user.phone } : { name: '', email: '', phone: '', role: 'patient', password: '' });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = form.handleSubmit(async (v) => {
    const res = isEdit ? await adminService.updateUser(user.id, { name: v.name, phone: v.phone }) : await adminService.createUser(v);
    toast.success(res.message);
    onSaved();
    onClose();
  });

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Edit ${user.name}` : 'Create demonstration user'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={onSubmit} loading={form.submitting}>{isEdit ? 'Save changes' : 'Create user'}</Button></>}>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <Input label="Full name" required {...form.field('name')} />
        {!isEdit && <Input label="Email" type="email" required {...form.field('email')} />}
        <Input label="Phone" type="tel" required {...form.field('phone')} />
        {isEdit ? (
          <Input label="Role" value={user.role} disabled readOnly name="role" hint="Roles are fixed after creation so linked profiles stay consistent." />
        ) : (
          <>
            <Select label="Role" required options={[{ value: 'patient', label: 'Patient' }, { value: 'admin', label: 'Administrator' }]} hint="Doctors join through the application + verification process." {...form.field('role')} />
            <PasswordInput label="Temporary password" required autoComplete="new-password" {...form.field('password')} />
          </>
        )}
      </form>
    </Modal>
  );
}

export default function UserManagementPage() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null); // { user? }
  const [confirm, setConfirm] = useState(null); // { type: 'delete'|'status', user }
  const [busy, setBusy] = useState(false);
  const debounced = useDebounce(search, 300);
  useEffect(() => { setSearch(params.get('search') || ''); }, [params]);

  const { data, loading, error, reload } = useFetch(() => adminService.users({ search: debounced, role, status }), [debounced, role, status]);

  const runConfirm = async () => {
    setBusy(true);
    try {
      if (confirm.type === 'delete') {
        await adminService.deleteUser(confirm.user.id);
        toast.success(`${confirm.user.name} deleted`);
      } else {
        const next = confirm.user.status === 'active' ? 'inactive' : 'active';
        await adminService.updateUser(confirm.user.id, { status: next });
        toast.success(`${confirm.user.name} is now ${next}`);
      }
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const columns = [
    { key: 'name', header: 'User', sortable: true, render: (u) => <div className="cell-user"><Avatar name={u.name} size={36} /><div><strong>{u.name}{u.id === me.id ? ' (you)' : ''}</strong><small>{u.email}</small></div></div> },
    { key: 'role', header: 'Role', sortable: true, render: (u) => <Badge className="capitalize">{u.role}</Badge> },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', sortable: true, render: (u) => <ToneBadge value={u.status} /> },
    { key: 'createdAt', header: 'Joined', sortable: true, render: (u) => formatDate(u.createdAt) },
    { key: 'actions', header: 'Actions', hideLabel: true, align: 'right', render: (u) => (
      <div className="table-actions">
        <IconButton icon={Pencil} label={`Edit ${u.name}`} size="sm" onClick={() => setModal({ user: u })} />
        {u.status !== 'pending' && u.id !== me.id && (
          <IconButton icon={u.status === 'active' ? UserX : UserCheck} label={u.status === 'active' ? `Deactivate ${u.name}` : `Activate ${u.name}`} size="sm" onClick={() => setConfirm({ type: 'status', user: u })} />
        )}
        {u.id !== me.id && <IconButton icon={Trash2} label={`Delete ${u.name}`} size="sm" onClick={() => setConfirm({ type: 'delete', user: u })} />}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="User management" description="All accounts on the platform." actions={<Button icon={UserPlus} onClick={() => setModal({})}>Create user</Button>} />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or email" label="Search users" />
          <label htmlFor="u-role" className="sr-only">Role</label>
          <select id="u-role" className="select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option><option value="patient">Patients</option><option value="doctor">Doctors</option><option value="admin">Admins</option>
          </select>
          <label htmlFor="u-status" className="sr-only">Status</label>
          <select id="u-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending</option>
          </select>
        </div>
      </Card>
      <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload} emptyIcon={Users} emptyTitle="No users found" caption="Users" />

      {modal && <UserModal open onClose={() => setModal(null)} user={modal.user} onSaved={reload} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} onConfirm={runConfirm} loading={busy}
        tone={confirm?.type === 'delete' ? 'danger' : 'warning'}
        title={confirm?.type === 'delete' ? 'Delete user?' : confirm?.user.status === 'active' ? 'Deactivate user?' : 'Activate user?'}
        confirmLabel={confirm?.type === 'delete' ? 'Delete' : confirm?.user.status === 'active' ? 'Deactivate' : 'Activate'}
        message={confirm?.type === 'delete'
          ? `${confirm?.user.name} will be permanently removed. Users with appointment history cannot be deleted — deactivate them instead.`
          : `${confirm?.user.name} ${confirm?.user.status === 'active' ? 'will not be able to log in.' : 'will be able to log in again.'}`} />
    </>
  );
}
