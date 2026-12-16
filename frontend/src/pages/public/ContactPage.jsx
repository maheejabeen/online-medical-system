import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, Siren } from 'lucide-react';
import { useForm } from '../../hooks/useForm.js';
import { useToast, useAuth } from '../../hooks/index.js';
import { publicService } from '../../services/index.js';
import { required, email, minLength, maxLength } from '../../utils/validation.js';
import { PageHeader, Card, Input, Textarea, Select, Button, Alert } from '../../components/ui/index.js';

const schema = {
  name: [required('Name'), minLength(2), maxLength(60)],
  email: [required('Email'), email()],
  subject: [required('Subject'), minLength(3), maxLength(100)],
  message: [required('Message'), minLength(10), maxLength(1000)],
};

export default function ContactPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [sent, setSent] = useState('');
  const form = useForm({ name: user?.name || '', email: user?.email || '', subject: '', topic: 'general', message: '' }, schema);

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await publicService.contact({ name: values.name, email: values.email, subject: `[${values.topic}] ${values.subject}`, message: values.message });
    setSent(res.message);
    toast.success('Message sent');
    form.reset();
  });

  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>
      <PageHeader title="Contact us" description="Questions about the platform? Send us a message." breadcrumbs={[{ label: 'Contact' }]} />
      <Alert type="danger" title="Medical emergency?">
        Do not use this form. Call your local emergency number (<strong>112</strong> in India) or go to the nearest hospital.
      </Alert>
      <div className="grid grid-main-side">
        <Card title="Send a message" icon={Send}>
          {sent && <Alert type="success" title="Message received"><CheckCircle2 className="sr-only" />{sent}</Alert>}
          {form.formError && <Alert type="danger">{form.formError}</Alert>}
          <form onSubmit={onSubmit} noValidate>
            <div className="form-grid">
              <Input label="Full name" required autoComplete="name" {...form.field('name')} />
              <Input label="Email" type="email" required autoComplete="email" {...form.field('email')} />
              <Select label="Topic" {...form.field('topic')} options={[{ value: 'general', label: 'General question' }, { value: 'appointments', label: 'Appointments' }, { value: 'doctors', label: 'Joining as a doctor' }, { value: 'technical', label: 'Technical problem' }]} />
              <Input label="Subject" required maxLength={100} {...form.field('subject')} />
              <Textarea className="span-2" label="Message" required maxLength={1000} rows={6} {...form.field('message')} />
            </div>
            <div className="form-actions"><Button type="submit" icon={Send} loading={form.submitting}>Send message</Button></div>
          </form>
        </Card>
        <Card title="Contact details (demo)" icon={Mail}>
          <ul className="list-plain">
            <li className="list-row"><span className="icon-chip"><Mail aria-hidden="true" /></span><span className="list-row__main"><strong>Email</strong><small>support@oms-demo.example</small></span></li>
            <li className="list-row"><span className="icon-chip"><Phone aria-hidden="true" /></span><span className="list-row__main"><strong>Phone</strong><small>+91 00000 00000</small></span></li>
            <li className="list-row"><span className="icon-chip"><MapPin aria-hidden="true" /></span><span className="list-row__main"><strong>Address</strong><small>KL University campus (demo address)</small></span></li>
            <li className="list-row"><span className="icon-chip"><Clock aria-hidden="true" /></span><span className="list-row__main"><strong>Support hours</strong><small>Mon–Sat, 9 AM – 6 PM</small></span></li>
            <li className="list-row"><span className="icon-chip icon-chip--danger"><Siren aria-hidden="true" /></span><span className="list-row__main"><strong>Emergency</strong><small>Call 112</small></span></li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
