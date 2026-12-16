import { useEffect, useMemo } from 'react';
import { Save, User, Phone, MapPin, Siren, Camera } from 'lucide-react';
import { useFetch, useToast, useAuth } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { patientService } from '../../services/index.js';
import { required, phone, minLength, maxLength, notFutureDate } from '../../utils/validation.js';
import { ageFrom, formatDate } from '../../utils/format.js';
import { PageHeader, Card, Input, Select, Textarea, Button, Alert, Avatar, PageLoader, ErrorState, RadioGroup } from '../../components/ui/index.js';

const schema = {
  name: [required('Name'), minLength(2), maxLength(60)],
  phone: [required('Phone'), phone()],
  dob: [notFutureDate()],
  address: [maxLength(200)],
  emergencyName: [maxLength(60)],
  emergencyPhone: [phone()],
};

function ProfileForm({ patient, onSaved }) {
  const toast = useToast();
  const { updateUser } = useAuth();
  const initial = useMemo(() => ({
    name: patient.name, phone: patient.phone || '', dob: patient.dob || '', gender: patient.gender || '', address: patient.address || '', city: patient.city || '',
    emergencyName: patient.emergencyContact?.name || '', emergencyRelation: patient.emergencyContact?.relation || '', emergencyPhone: patient.emergencyContact?.phone || '',
  }), [patient]);
  const form = useForm(initial, schema);
  useEffect(() => { form.reset(initial); }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = form.handleSubmit(async (v) => {
    const res = await patientService.update('me', {
      name: v.name, phone: v.phone, dob: v.dob, gender: v.gender || undefined, address: v.address, city: v.city,
      emergencyContact: { name: v.emergencyName, relation: v.emergencyRelation, phone: v.emergencyPhone },
    });
    updateUser({ name: v.name, phone: v.phone });
    toast.success('Your profile has been saved.');
    onSaved(res.data);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <fieldset className="fieldset">
        <legend>Personal information</legend>
        <div className="form-grid">
          <Input label="Full name" required autoComplete="name" {...form.field('name')} />
          <Input label="Date of birth" type="date" max={new Date().toISOString().slice(0, 10)} {...form.field('dob')} hint={form.values.dob ? `Age: ${ageFrom(form.values.dob)} years` : undefined} />
          <div className="span-2">
            <RadioGroup legend="Gender" name="gender" value={form.values.gender} onChange={form.handleChange}
              options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }, { value: 'prefer-not-to-say', label: 'Prefer not to say' }]} />
          </div>
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Contact information</legend>
        <div className="form-grid">
          <Input label="Email" type="email" value={patient.email} disabled hint="Email cannot be changed in the demo" name="email" readOnly />
          <Input label="Phone" type="tel" icon={Phone} required autoComplete="tel" {...form.field('phone')} />
          <Textarea className="span-2" label="Address" rows={2} maxLength={200} {...form.field('address')} />
          <Input label="City" icon={MapPin} {...form.field('city')} />
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Emergency contact</legend>
        <div className="form-grid">
          <Input label="Contact name" {...form.field('emergencyName')} />
          <Select label="Relation" placeholder="Choose" options={['Mother', 'Father', 'Spouse', 'Sibling', 'Friend', 'Relative', 'Other']} {...form.field('emergencyRelation')} />
          <Input label="Contact phone" type="tel" icon={Siren} {...form.field('emergencyPhone')} />
        </div>
      </fieldset>
      <div className="form-actions">
        <Button variant="secondary" onClick={() => form.reset(initial)} disabled={form.submitting}>Discard changes</Button>
        <Button type="submit" icon={Save} loading={form.submitting}>Save changes</Button>
      </div>
    </form>
  );
}

export default function PatientProfilePage() {
  const { data, loading, error, reload, setData } = useFetch(() => patientService.get('me'), []);
  if (loading) return <PageLoader label="Loading profile…" />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <>
      <PageHeader title="My profile" description="Keep your personal and contact details up to date." />
      <div className="grid grid-main-side">
        <Card><ProfileForm patient={data} onSaved={(p) => setData((d) => ({ ...d, ...p }))} /></Card>
        <Card className="text-center">
          <div style={{ display: 'grid', placeItems: 'center' }}><Avatar name={data.name} size={112} /></div>
          <h2 className="mt-4" style={{ marginBottom: 4 }}>{data.name}</h2>
          <p className="text-sm text-muted">{data.email}</p>
          <Button variant="secondary" size="sm" icon={Camera} disabled title="Photo upload is not available in the demo">Change photo (not available)</Button>
          <dl className="info-list mt-6" style={{ textAlign: 'left' }}>
            <div><dt>Member since</dt><dd>{formatDate(data.createdAt)}</dd></div>
            <div><dt>Appointments</dt><dd>{data.appointmentCount}</dd></div>
          </dl>
          <p className="text-xs text-muted mt-4 mb-0 row" style={{ gap: 6, justifyContent: 'center' }}><User size={14} aria-hidden="true" /> Demonstration account</p>
        </Card>
      </div>
    </>
  );
}
