import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Mail, Phone, User, Stethoscope, CheckCircle2, BadgeCheck } from 'lucide-react';
import { AuthLayout } from './AuthLayout.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useAuth, useToast, useDoctors } from '../../hooks/index.js';
import { authService } from '../../services/index.js';
import { required, email, phone, minLength, maxLength, strongPassword, matches, isChecked, numberRange, passwordStrength } from '../../utils/validation.js';
import { Input, PasswordInput, Checkbox, Button, Alert, Tabs, Select } from '../../components/ui/index.js';

const patientSchema = {
  name: [required('Full name'), minLength(2), maxLength(60)],
  email: [required('Email'), email()],
  phone: [required('Phone'), phone()],
  password: [required('Password'), strongPassword()],
  confirmPassword: [required('Confirm password'), matches('password', 'Passwords')],
  acceptTerms: [isChecked('Please accept the terms to continue')],
};

const doctorSchema = {
  name: [required('Full name'), minLength(2), maxLength(60)],
  email: [required('Email'), email()],
  phone: [required('Phone'), phone()],
  specialty: [required('Specialty')],
  experience: [required('Experience'), numberRange(0, 60)],
  licenseNumber: [required('License number'), minLength(4), maxLength(30)],
  city: [required('City'), maxLength(40)],
  password: [required('Password'), strongPassword()],
  confirmPassword: [required('Confirm password'), matches('password', 'Passwords')],
  acceptTerms: [isChecked('Please accept the terms to continue')],
};

function PasswordMeter({ value }) {
  const { score, label } = passwordStrength(value);
  if (!value) return null;
  return (
    <div style={{ marginTop: -8, marginBottom: 16 }}>
      <div className="password-meter" data-score={score} aria-hidden="true"><span /><span /><span /><span /></div>
      <p className="text-xs text-muted" aria-live="polite">Password strength: {label}</p>
    </div>
  );
}

function PatientForm() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm({ name: '', email: '', phone: '', password: '', confirmPassword: '', acceptTerms: false }, patientSchema);

  const onSubmit = form.handleSubmit(async (values) => {
    await register(values);
    toast.success('Your account is ready.', 'Registration successful');
    navigate('/patient/dashboard', { replace: true });
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <Input label="Full name" icon={User} required autoComplete="name" {...form.field('name')} />
      <div className="form-grid">
        <Input label="Email" type="email" icon={Mail} required autoComplete="email" {...form.field('email')} />
        <Input label="Phone" type="tel" icon={Phone} required autoComplete="tel" pattern="[0-9+\-\s]{10,15}" placeholder="98xxxxxxxx" {...form.field('phone')} />
      </div>
      <PasswordInput label="Password" required autoComplete="new-password" hint="8+ characters, upper & lower case, a number and a symbol" {...form.field('password')} />
      <PasswordMeter value={form.values.password} />
      <PasswordInput label="Confirm password" required autoComplete="new-password" {...form.field('confirmPassword')} />
      <Checkbox
        name="acceptTerms"
        checked={form.values.acceptTerms}
        onChange={form.handleChange}
        error={form.errors.acceptTerms}
        label={<>I accept the <Link to="/terms" target="_blank">terms</Link> and <Link to="/privacy" target="_blank">privacy policy</Link>, and I understand this is a demo.</>}
      />
      <Button type="submit" block size="lg" icon={UserPlus} loading={form.submitting}>Create patient account</Button>
    </form>
  );
}

function DoctorForm() {
  const { specialties } = useDoctors();
  const [done, setDone] = useState('');
  const form = useForm({ name: '', email: '', phone: '', specialty: '', experience: '', licenseNumber: '', city: '', password: '', confirmPassword: '', acceptTerms: false }, doctorSchema);

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await authService.applyAsDoctor({ ...values, experience: Number(values.experience) });
    setDone(res.message);
    form.reset();
  });

  if (done) {
    return (
      <div className="text-center">
        <div className="success-mark"><CheckCircle2 aria-hidden="true" /></div>
        <h2>Application submitted</h2>
        <p className="text-muted">{done} You can log in after approval.</p>
        <Button to="/login">Back to login</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Alert type="info">Doctor accounts are reviewed by an administrator before they become active.</Alert>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <Input label="Full name" icon={User} required placeholder="Dr. Firstname Lastname" {...form.field('name')} />
      <div className="form-grid">
        <Input label="Email" type="email" icon={Mail} required {...form.field('email')} />
        <Input label="Phone" type="tel" icon={Phone} required {...form.field('phone')} />
        <Select label="Specialty" required placeholder="Choose specialty" options={specialties.map((s) => s.name)} {...form.field('specialty')} />
        <Input label="Experience (years)" type="number" min={0} max={60} required {...form.field('experience')} />
        <Input label="Medical license number" icon={BadgeCheck} required placeholder="DEMO-LIC-0000" {...form.field('licenseNumber')} />
        <Input label="City" required {...form.field('city')} />
      </div>
      <PasswordInput label="Password" required autoComplete="new-password" {...form.field('password')} />
      <PasswordMeter value={form.values.password} />
      <PasswordInput label="Confirm password" required autoComplete="new-password" {...form.field('confirmPassword')} />
      <Checkbox name="acceptTerms" checked={form.values.acceptTerms} onChange={form.handleChange} error={form.errors.acceptTerms}
        label={<>I confirm the details are correct (fictional for this demo) and accept the <Link to="/terms" target="_blank">terms</Link>.</>} />
      <Button type="submit" block size="lg" icon={Stethoscope} loading={form.submitting}>Submit application</Button>
    </form>
  );
}

export default function RegisterPage() {
  const [tab, setTab] = useState('patient');
  return (
    <AuthLayout title="Create your account" subtitle="Join as a patient, or apply as a doctor.">
      <Tabs tabs={[{ id: 'patient', label: 'Patient', icon: User }, { id: 'doctor', label: 'Doctor application', icon: Stethoscope }]} active={tab} onChange={setTab} label="Account type" />
      <div role="tabpanel" aria-labelledby={`tab-${tab}`}>{tab === 'patient' ? <PatientForm /> : <DoctorForm />}</div>
      <p className="text-center text-sm mt-6">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
