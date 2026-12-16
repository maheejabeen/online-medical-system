import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Bell, ShieldCheck, Save, Database, RotateCcw } from 'lucide-react';
import { useFetch, useToast, useAuth } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { validateForm, required, email, minLength, numberRange } from '../../utils/validation.js';
import { PageHeader, Card, Input, Select, Switch, Button, Alert, PageLoader, ErrorState, ConfirmDialog } from '../../components/ui/index.js';
import { AppearanceCard } from '../shared/SettingsPage.jsx';

export default function AdminSettingsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { data, loading, error, reload } = useFetch(() => adminService.settings(), []);
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => { if (data) setValues(data); }, [data]);
  if (loading || (!values && !error)) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const found = validateForm(values, { platformName: [required('Platform name'), minLength(3)], supportEmail: [required('Support email'), email()], sessionTimeoutMinutes: [numberRange(5, 480)] });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await adminService.updateSettings({ ...values, defaultSlotDuration: Number(values.defaultSlotDuration), sessionTimeoutMinutes: Number(values.sessionTimeoutMinutes) });
      setValues(res.data);
      toast.success('Platform settings saved');
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const resetDemo = async () => {
    setResetting(true);
    try {
      const res = await adminService.resetDemo();
      toast.success(res.message);
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
      setResetting(false);
    }
  };

  return (
    <>
      <PageHeader title="Admin settings" description="Platform-wide configuration (stored on the server)." />
      <form onSubmit={save} noValidate>
        <div className="grid grid-2">
          <div className="stack">
            <Card title="General" icon={Settings}>
              <Input label="Platform name" name="platformName" required value={values.platformName} onChange={set} error={errors.platformName} />
              <div className="form-grid">
                <Input label="Support email" type="email" name="supportEmail" required value={values.supportEmail} onChange={set} error={errors.supportEmail} />
                <Input label="Support phone" type="tel" name="supportPhone" value={values.supportPhone} onChange={set} />
              </div>
              <Select label="Default consultation length" name="defaultSlotDuration" value={String(values.defaultSlotDuration)} onChange={set} options={[15, 20, 30, 45, 60].map((m) => ({ value: String(m), label: `${m} minutes` }))} hint="Used for newly approved doctors" />
              <div className="stack">
                <Switch label="Allow new registrations" name="allowRegistration" checked={values.allowRegistration} onChange={set} />
                <Switch label="Maintenance mode (demo flag)" description="Only shown as a setting; does not lock the app" name="maintenanceMode" checked={values.maintenanceMode} onChange={set} />
              </div>
            </Card>
            <Card title="Notifications" icon={Bell}>
              <div className="stack">
                <Switch label="Email notifications (simulated)" name="emailNotifications" checked={values.emailNotifications} onChange={set} />
                <Switch label="SMS notifications (simulated)" name="smsNotifications" checked={values.smsNotifications} onChange={set} />
              </div>
            </Card>
          </div>
          <div className="stack">
            <Card title="Security (demonstration)" icon={ShieldCheck}>
              <Input label="Session timeout (minutes)" type="number" name="sessionTimeoutMinutes" min={5} max={480} value={values.sessionTimeoutMinutes} onChange={set} error={errors.sessionTimeoutMinutes} hint="Demo value — real token expiry is set by TOKEN_TTL_HOURS in backend .env" />
              <Switch label="Require 2-factor login for admins" description="Not implemented — demonstration flag only" name="require2FAForAdmins" checked={values.require2FAForAdmins} onChange={set} />
              <Alert type="info" className="mt-4">Active protections: Helmet security headers, input validation & sanitization, hashed passwords, signed tokens and role checks on every API route.</Alert>
            </Card>
            <Card><div className="form-actions" style={{ margin: 0 }}><Button variant="secondary" onClick={() => setValues(data)}>Discard</Button><Button type="submit" icon={Save} loading={saving}>Save settings</Button></div></Card>
            <AppearanceCard />
            <Card title="Demo data" icon={Database}>
              <p className="text-sm text-muted">Reset all server data (users, appointments, reviews…) back to the original demonstration set.</p>
              <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmReset(true)}>Reset demo data</Button>
            </Card>
          </div>
        </div>
      </form>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} onConfirm={resetDemo} loading={resetting}
        title="Reset all demo data?" message="Every change made on the server will be lost and you will be logged out. This cannot be undone." confirmLabel="Reset everything" />
    </>
  );
}
