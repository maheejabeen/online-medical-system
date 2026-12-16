import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import { AuthLayout } from './AuthLayout.jsx';
import { useForm } from '../../hooks/useForm.js';
import { required, email } from '../../utils/validation.js';
import { Input, Button, Alert } from '../../components/ui/index.js';

const schema = { email: [required('Email'), email()] };

export default function ForgotPasswordPage() {
  const [result, setResult] = useState(null);
  const form = useForm({ email: '' }, schema);

  // Simulated request: a real system would email a reset link
  const onSubmit = form.handleSubmit(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600)); // pretend to call a server
    setResult({ message: 'If this email is registered, a reset link has been sent (simulated).' });
  });

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email and we will send a reset link.">
      <Alert type="demo" title="Simulated email">No real email is sent in this demo. The reset link is shown on screen instead.</Alert>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      {result ? (
        <>
          <Alert type="success">{result.message}</Alert>
          <Button block to="/reset-password?token=demo">Open reset link (demo)</Button>
        </>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <Input label="Email" type="email" icon={Mail} required autoFocus autoComplete="email" {...form.field('email')} />
          <Button type="submit" block size="lg" icon={Send} loading={form.submitting}>Send reset link</Button>
        </form>
      )}
      <p className="text-center text-sm mt-6"><Link to="/login">Back to login</Link></p>
    </AuthLayout>
  );
}
