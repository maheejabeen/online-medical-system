import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Mail, User, Stethoscope, ShieldCheck } from 'lucide-react';
import { AuthLayout } from './AuthLayout.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useAuth, useToast } from '../../hooks/index.js';
import { required, email } from '../../utils/validation.js';
import { Input, PasswordInput, Checkbox, Button, Alert } from '../../components/ui/index.js';
import { ROLE_HOME } from '../../context/AuthContext.jsx';

// Documented demo accounts (fictional — see README)
export const DEMO_ACCOUNTS = [
  { role: 'patient', email: 'patient@example.com', password: 'Patient@123', icon: User },
  { role: 'doctor', email: 'doctor@example.com', password: 'Doctor@123', icon: Stethoscope },
  { role: 'admin', email: 'admin@example.com', password: 'Admin@123', icon: ShieldCheck },
];

const schema = { email: [required('Email'), email()], password: [required('Password')] };

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const form = useForm({ email: '', password: '', remember: true }, schema);

  const goToDashboard = (user) => {
    toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    // Return to the page the user wanted, if their role can open it
    const target = from && from.startsWith(`/${user.role}`) ? from : ROLE_HOME[user.role];
    navigate(target, { replace: true });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const user = await login(values);
    goToDashboard(user);
  });

  const demoLogin = async (account) => {
    form.setValues({ email: account.email, password: account.password, remember: true });
    form.setFormError('');
    try {
      const user = await login({ email: account.email, password: account.password, remember: true });
      goToDashboard(user);
    } catch (error) {
      form.setFormError(error.message);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your appointments and health information.">
      {from && <Alert type="info">Please log in to continue.</Alert>}
      {form.formError && <Alert type="danger" title="Login failed">{form.formError}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <Input label="Email" type="email" icon={Mail} required autoComplete="email" autoFocus placeholder="you@example.com" {...form.field('email')} />
        <PasswordInput label="Password" required autoComplete="current-password" {...form.field('password')} />
        <div className="row row--between row--wrap">
          <Checkbox label="Remember me" name="remember" checked={form.values.remember} onChange={form.handleChange} />
          <Link to="/forgot-password" className="text-sm" style={{ marginBottom: 16 }}>Forgot password?</Link>
        </div>
        <Button type="submit" block size="lg" icon={LogIn} loading={form.submitting}>Log in</Button>
      </form>

      <div className="divider">Demonstration accounts</div>
      <div className="demo-logins">
        {DEMO_ACCOUNTS.map((acc) => (
          <button key={acc.role} type="button" className="btn btn--secondary" onClick={() => demoLogin(acc)} disabled={form.submitting}>
            <acc.icon aria-hidden="true" />
            <span className="capitalize">{acc.role}</span>
            <small>{acc.email}</small>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted mt-2">Demo passwords: Patient@123 · Doctor@123 · Admin@123 (fictional accounts).</p>
      <p className="text-center text-sm mt-6">New here? <Link to="/register">Create an account</Link></p>
    </AuthLayout>
  );
}
