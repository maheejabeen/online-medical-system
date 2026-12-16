import { Save, ShieldCheck } from 'lucide-react';
import { useAuth, useToast } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { authService } from '../../services/index.js';
import { required, minLength, maxLength, phone } from '../../utils/validation.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, Card, Input, Button, Alert, Avatar, Badge } from '../../components/ui/index.js';
import { ChangePasswordCard } from '../shared/SettingsPage.jsx';

const schema = { name: [required('Name'), minLength(2), maxLength(60)], phone: [required('Phone'), phone()] };

export default function AdminProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const form = useForm({ name: user.name, phone: user.phone }, schema);
  const onSubmit = form.handleSubmit(async (v) => {
    await authService.updateMe(v);
    updateUser(v);
    toast.success('Profile saved');
  });

  return (
    <>
      <PageHeader title="Admin profile" description="Your administrator account." />
      <div className="grid grid-2">
        <Card title="Account details" icon={ShieldCheck}>
          <div className="row mb-6">
            <Avatar name={user.name} size={72} />
            <div><strong style={{ display: 'block', fontSize: 'var(--fs-md)' }}>{user.name}</strong><span className="text-sm text-muted">{user.email}</span><div className="mt-2"><Badge>Administrator</Badge></div></div>
          </div>
          {form.formError && <Alert type="danger">{form.formError}</Alert>}
          <form onSubmit={onSubmit} noValidate>
            <Input label="Full name" required {...form.field('name')} />
            <Input label="Phone" type="tel" required {...form.field('phone')} />
            <Input label="Email" type="email" name="email" value={user.email} disabled readOnly />
            <p className="text-xs text-muted">Admin since {formatDate(user.createdAt)}</p>
            <div className="form-actions"><Button type="submit" icon={Save} loading={form.submitting}>Save profile</Button></div>
          </form>
        </Card>
        <ChangePasswordCard />
      </div>
    </>
  );
}
