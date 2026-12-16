import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from './AuthLayout.jsx';
import { useForm } from '../../hooks/useForm.js';
import { required, strongPassword, matches } from '../../utils/validation.js';
import { PasswordInput, Button, Alert } from '../../components/ui/index.js';

const schema = {
  password: [required('New password'), strongPassword()],
  confirmPassword: [required('Confirm password'), matches('password', 'Passwords')],
};

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [done, setDone] = useState(false);
  const form = useForm({ password: '', confirmPassword: '' }, schema);

  // Simulated: the demo accounts keep their passwords. Use Settings → Change password when logged in.
  const onSubmit = form.handleSubmit(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    setDone(true);
  });

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password you have not used before.">
      {!token && <Alert type="warning" title="Missing reset link">Please use the link from the Forgot password page.</Alert>}
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      {done ? (
        <div className="text-center">
          <div className="success-mark"><CheckCircle2 aria-hidden="true" /></div>
          <p>Your new password is accepted (demo simulation — the demo accounts keep their usual passwords).</p>
          <Button to="/login" block>Log in now</Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <PasswordInput label="New password" required autoComplete="new-password" hint="8+ characters, upper & lower case, a number and a symbol" {...form.field('password')} />
          <PasswordInput label="Confirm new password" required autoComplete="new-password" {...form.field('confirmPassword')} />
          <Button type="submit" block size="lg" icon={KeyRound} loading={form.submitting} disabled={!token}>Update password</Button>
        </form>
      )}
      <p className="text-center text-sm mt-6"><Link to="/login">Back to login</Link></p>
    </AuthLayout>
  );
}
