import { useMemo } from 'react';
import { Save, Stethoscope, Building2, Eye } from 'lucide-react';
import { useFetch, useToast, useAuth } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { doctorPortalService } from '../../services/index.js';
import { required, minLength, maxLength, numberRange, phone, toList } from '../../utils/validation.js';
import { PageHeader, Card, Input, Textarea, Select, Button, Alert, Avatar, PageLoader, ErrorState, Checkbox, RatingStars, Badge } from '../../components/ui/index.js';
import { formatCurrency } from '../../utils/format.js';

const schema = {
  name: [required('Name'), minLength(2), maxLength(60)],
  phone: [phone()],
  experience: [required('Experience'), numberRange(0, 60)],
  fee: [required('Fee'), numberRange(0, 100000)],
  bio: [maxLength(1000)],
  qualifications: [required('Qualifications')],
  languages: [required('Languages')],
  clinic: [required('Clinic name'), maxLength(80)],
  city: [required('City'), maxLength(40)],
  address: [maxLength(150)],
};

function ProfileForm({ doctor, onSaved }) {
  const toast = useToast();
  const { updateUser } = useAuth();
  const initial = useMemo(() => ({
    name: doctor.name, phone: doctor.phone || '', gender: doctor.gender || '', experience: String(doctor.experience), fee: String(doctor.fee), bio: doctor.bio || '',
    qualifications: doctor.qualifications.join(', '), languages: doctor.languages.join(', '), services: doctor.services.join(', '),
    clinic: doctor.location.clinic, city: doctor.location.city, address: doctor.location.address,
    inPerson: doctor.consultationModes.includes('in-person'), video: doctor.consultationModes.includes('video'), phoneMode: doctor.consultationModes.includes('phone'),
  }), [doctor]);
  const form = useForm(initial, schema);

  const onSubmit = form.handleSubmit(async (v) => {
    const consultationModes = [v.inPerson && 'in-person', v.video && 'video', v.phoneMode && 'phone'].filter(Boolean);
    if (!consultationModes.length) throw Object.assign(new Error('Choose at least one consultation type'), { errors: { consultationModes: 'Required' } });
    const res = await doctorPortalService.updateProfile({
      name: v.name, phone: v.phone || undefined, gender: v.gender, experience: Number(v.experience), fee: Number(v.fee), bio: v.bio,
      qualifications: toList(v.qualifications), languages: toList(v.languages), services: toList(v.services), consultationModes,
      location: { clinic: v.clinic, city: v.city, address: v.address },
    });
    updateUser({ name: v.name });
    toast.success('Profile saved. Patients will see the changes.');
    onSaved(res.data);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      {form.formError && <Alert type="danger">{form.formError}</Alert>}
      <fieldset className="fieldset">
        <legend>Professional details</legend>
        <div className="form-grid">
          <Input label="Full name" required {...form.field('name')} />
          <Select label="Gender" placeholder="Prefer not to say" options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }]} {...form.field('gender')} />
          <Input label="Specialty" value={doctor.specialty} disabled readOnly name="specialty" hint="Ask an admin to change your specialty" />
          <Input label="Experience (years)" type="number" min={0} max={60} required {...form.field('experience')} />
          <Input label="Consultation fee (₹)" type="number" min={0} step={50} required {...form.field('fee')} />
          <Input label="Phone" type="tel" {...form.field('phone')} />
          <Input className="span-2" label="Qualifications" required hint="Separate with commas, e.g. MBBS, MD" {...form.field('qualifications')} />
          <Input label="Languages" required hint="Separate with commas" {...form.field('languages')} />
          <Input label="Services" hint="Separate with commas" {...form.field('services')} />
          <Textarea className="span-2" label="Biography" rows={4} maxLength={1000} {...form.field('bio')} />
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Consultation types</legend>
        <div className="row row--wrap">
          <Checkbox label="In-person" name="inPerson" checked={form.values.inPerson} onChange={form.handleChange} />
          <Checkbox label="Video call" name="video" checked={form.values.video} onChange={form.handleChange} />
          <Checkbox label="Phone call" name="phoneMode" checked={form.values.phoneMode} onChange={form.handleChange} />
        </div>
        {form.errors.consultationModes && <p className="field__error">Choose at least one consultation type</p>}
      </fieldset>
      <fieldset className="fieldset">
        <legend>Clinic</legend>
        <div className="form-grid">
          <Input label="Clinic name" icon={Building2} required {...form.field('clinic')} />
          <Input label="City" required {...form.field('city')} />
          <Input className="span-2" label="Address" {...form.field('address')} />
        </div>
      </fieldset>
      <div className="form-actions">
        <Button variant="secondary" onClick={() => form.reset(initial)} disabled={form.submitting}>Discard</Button>
        <Button type="submit" icon={Save} loading={form.submitting}>Save profile</Button>
      </div>
    </form>
  );
}

export default function DoctorProfilePage() {
  const { data, loading, error, reload, setData } = useFetch(() => doctorPortalService.profile(), []);
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  return (
    <>
      <PageHeader title="My profile" description="This is what patients see on your public profile." actions={<Button variant="secondary" icon={Eye} to={`/doctors/${data.id}`}>View public profile</Button>} />
      <div className="grid grid-main-side">
        <Card><ProfileForm doctor={data} onSaved={(d) => setData((old) => ({ ...old, ...d }))} /></Card>
        <Card className="text-center">
          <div style={{ display: 'grid', placeItems: 'center' }}><Avatar name={data.name} src={data.image} size={112} rounded /></div>
          <h2 className="mt-4" style={{ marginBottom: 4 }}>{data.name}</h2>
          <p className="text-sm text-muted row" style={{ justifyContent: 'center', gap: 6 }}><Stethoscope size={16} aria-hidden="true" />{data.specialty}</p>
          <RatingStars value={data.rating} count={data.reviewCount} />
          <dl className="info-list mt-6" style={{ textAlign: 'left' }}>
            <div><dt>Fee</dt><dd>{formatCurrency(data.fee)}</dd></div>
            <div><dt>License</dt><dd>{data.licenseNumber}</dd></div>
            <div><dt>Verification</dt><dd><Badge tone="success">{data.verificationStatus}</Badge></dd></div>
          </dl>
        </Card>
      </div>
    </>
  );
}
