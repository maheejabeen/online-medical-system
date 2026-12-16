// Settings shared by all roles: theme, text size, language (demo), notifications,
// privacy, password change and demo-data reset of browser storage.
import { useState } from 'react';
import { Palette, Bell, Lock, Shield, KeyRound, RotateCcw, Languages, Database } from 'lucide-react';
import { useTheme, useToast, useAuth } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { authService } from '../../services/index.js';
import { required, strongPassword, matches } from '../../utils/validation.js';
import { local, session } from '../../utils/storage.js';
import { PageHeader, Card, Switch, Select, PasswordInput, Button, Alert, RadioGroup, ConfirmDialog } from '../../components/ui/index.js';

const passwordSchema = {
  currentPassword: [required('Current password')],
  newPassword: [required('New password'), strongPassword()],
  confirmPassword: [required('Confirm password'), matches('newPassword', 'Passwords')],
};

export function AppearanceCard() {
  const { preferences, updatePreferences } = useTheme();
  return (
    <Card title="Appearance" icon={Palette}>
      <RadioGroup legend="Theme" name="theme" value={preferences.theme} onChange={(e) => updatePreferences({ theme: e.target.value })}
        options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Match system' }]} />
      <div className="form-grid mt-4">
        <Select label="Text size" name="fontScale" value={String(preferences.fontScale)} onChange={(e) => updatePreferences({ fontScale: Number(e.target.value) })}
          options={[{ value: '0.9', label: 'Small' }, { value: '1', label: 'Default' }, { value: '1.1', label: 'Large' }]} />
        <Select label="Language (demo)" name="language" value={preferences.language} onChange={(e) => updatePreferences({ language: e.target.value })}
          hint="Only English text is available in this demo"
          options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी (Hindi) — demo' }, { value: 'te', label: 'తెలుగు (Telugu) — demo' }]} />
      </div>
      <Switch label="Compact tables" description="Show more rows on screen" checked={preferences.compactTables} onChange={(e) => updatePreferences({ compactTables: e.target.checked })} />
    </Card>
  );
}

export function ChangePasswordCard() {
  const toast = useToast();
  const form = useForm({ currentPassword: '', newPassword: '', confirmPassword: '' }, passwordSchema);
  const onSubmit = form.handleSubmit(async (v) => {
    await authService.changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword });
    toast.success('Password changed');
    form.reset();
  });
  return (
    <Card title="Change password" icon={KeyRound}>
      <Alert type="demo">Demo accounts are shared — if you change a demo password, update the README note or reset the backend data with <code>npm run seed</code>.</Alert>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <PasswordInput label="Current password" required autoComplete="current-password" {...form.field('currentPassword')} />
        <PasswordInput label="New password" required autoComplete="new-password" {...form.field('newPassword')} />
        <PasswordInput label="Confirm new password" required autoComplete="new-password" {...form.field('confirmPassword')} />
        <div className="form-actions"><Button type="submit" icon={Lock} loading={form.submitting}>Update password</Button></div>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { preferences, updatePreferences, resetPreferences } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);

  const resetBrowserData = () => {
    local.clearAll();
    session.clearAll();
    resetPreferences();
    setConfirmReset(false);
    toast.success('Browser data cleared. Please log in again.');
    setTimeout(() => window.location.assign('/login'), 800);
  };

  return (
    <>
      <PageHeader title="Settings" description="Preferences are saved in this browser (localStorage)." />
      <div className="grid grid-2">
        <div className="stack">
          <AppearanceCard />
          <Card title="Notification preferences" icon={Bell}>
            <div className="stack">
              <Switch label="Email notifications (demo)" description="Booking confirmations and updates" checked={preferences.notifyEmail} onChange={(e) => updatePreferences({ notifyEmail: e.target.checked })} />
              <Switch label="SMS notifications (demo)" description="Short text reminders" checked={preferences.notifySms} onChange={(e) => updatePreferences({ notifySms: e.target.checked })} />
              <Switch label="Appointment reminders" description="A reminder the day before" checked={preferences.notifyReminders} onChange={(e) => updatePreferences({ notifyReminders: e.target.checked })} />
            </div>
          </Card>
          <Card title="Privacy" icon={Shield}>
            <div className="stack">
              <Switch label={user.role === 'doctor' ? 'Show online status to patients' : 'Show my online status'} checked={preferences.showOnlineStatus} onChange={(e) => updatePreferences({ showOnlineStatus: e.target.checked })} />
              <Switch label="Share anonymous data for research (demo)" description="No data is actually shared" checked={preferences.shareDataForResearch} onChange={(e) => updatePreferences({ shareDataForResearch: e.target.checked })} />
            </div>
          </Card>
        </div>
        <div className="stack">
          <ChangePasswordCard />
          <Card title="Account preferences" icon={Languages}>
            <p className="text-sm text-muted">Signed in as <strong>{user.email}</strong> ({user.role}).</p>
            <Button variant="secondary" icon={RotateCcw} onClick={() => { resetPreferences(); toast.info('Preferences reset to default'); }}>Reset preferences</Button>
          </Card>
          <Card title="Demo data in this browser" icon={Database}>
            <p className="text-sm text-muted">Clears theme, favourites, booking progress and your login from this browser. Server data is not changed.</p>
            <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmReset(true)}>Clear browser demo data</Button>
          </Card>
        </div>
      </div>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} onConfirm={resetBrowserData} title="Clear browser data?" message="You will be logged out and your favourites and preferences will be removed." confirmLabel="Clear data" />
    </>
  );
}
