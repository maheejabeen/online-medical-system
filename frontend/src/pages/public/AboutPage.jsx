import { Target, Eye, HeartHandshake, ShieldCheck, Users, Accessibility, Globe2, Smartphone } from 'lucide-react';
import { PageHeader, Card, Button, Avatar, DemoNotice } from '../../components/ui/index.js';
import { TEAM } from '../../data/content.js';

const VALUES = [
  { icon: HeartHandshake, title: 'Compassion', text: 'Every screen is designed to feel calm and kind.' },
  { icon: ShieldCheck, title: 'Privacy', text: 'People only see the information their role needs.' },
  { icon: Users, title: 'Trust', text: 'Doctors are verified before patients can book them.' },
  { icon: Accessibility, title: 'Accessibility', text: 'Keyboard friendly, readable and responsive.' },
];

export default function AboutPage() {
  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>
      <PageHeader title="About us" description="A virtual healthcare management platform connecting patients, doctors and administrators." breadcrumbs={[{ label: 'About' }]} />
      <DemoNotice>This is a Frontend Development academic project. The organisation, doctors and patients are fictional.</DemoNotice>

      <section className="grid grid-2 mb-6" aria-label="Overview">
        <Card>
          <h2>Platform overview</h2>
          <p className="text-muted">Booking a doctor should not need long phone calls or waiting rooms. The Online Medical System lets patients discover doctors, check real free times and book in a few steps. Doctors manage their schedule and requests in one place, and administrators keep the platform safe and organised.</p>
          <Button to="/doctors">Find a doctor</Button>
        </Card>
        <div className="grid" style={{ gap: 'var(--space-4)' }}>
          <Card><div className="feature"><span className="icon-chip"><Target aria-hidden="true" /></span><div><h3>Our mission</h3><p>Make it simple for anyone to reach the right doctor at the right time.</p></div></div></Card>
          <Card><div className="feature"><span className="icon-chip"><Eye aria-hidden="true" /></span><div><h3>Our vision</h3><p>Healthcare that feels personal, organised and easy to access from any device.</p></div></div></Card>
        </div>
      </section>

      <section className="mb-6" aria-labelledby="values-title">
        <h2 id="values-title">Our values</h2>
        <div className="grid grid-4">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <Card key={title}><span className="icon-chip mb-4"><Icon aria-hidden="true" /></span><h3 style={{ fontSize: 'var(--fs-md)' }}>{title}</h3><p className="text-sm text-muted mb-0">{text}</p></Card>
          ))}
        </div>
      </section>

      <section className="card mb-6" aria-labelledby="access-title" style={{ background: 'var(--color-bg-alt)' }}>
        <h2 id="access-title">Healthcare accessibility</h2>
        <div className="grid grid-3 mt-4">
          <div className="feature"><span className="icon-chip"><Globe2 aria-hidden="true" /></span><div><h3>Reach</h3><p>Video and phone consultations help people far from clinics.</p></div></div>
          <div className="feature"><span className="icon-chip"><Smartphone aria-hidden="true" /></span><div><h3>Any device</h3><p>Responsive layouts from 320px phones to large desktops.</p></div></div>
          <div className="feature"><span className="icon-chip"><Accessibility aria-hidden="true" /></span><div><h3>Inclusive design</h3><p>Labels, focus states, contrast and text-size settings.</p></div></div>
        </div>
      </section>

      <section className="mb-6" aria-labelledby="team-title">
        <h2 id="team-title">Project team</h2>
        <div className="grid grid-4">
          {TEAM.map((m) => (
            <Card key={m.name} className="text-center">
              <div style={{ display: 'grid', placeItems: 'center' }}><Avatar name={m.name} size={72} /></div>
              <h3 className="mt-4" style={{ fontSize: 'var(--fs-base)', marginBottom: 2 }}>{m.name}</h3>
              <p className="text-sm text-muted mb-0">{m.role}</p>
            </Card>
          ))}
        </div>
      </section>

      <div className="cta-band">
        <h2>Questions about the project?</h2>
        <p>We would love to hear from you.</p>
        <Button variant="dark" size="lg" to="/contact">Contact us</Button>
      </div>
    </div>
  );
}
