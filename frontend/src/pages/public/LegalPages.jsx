// Shared layout for Privacy and Terms pages.
import { PageHeader, DemoNotice } from '../../components/ui/index.js';

export function LegalPage({ title, sections, updated = '1 December 2026' }) {
  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>
      <PageHeader title={title} description={`Last updated: ${updated}`} breadcrumbs={[{ label: title }]} />
      <DemoNotice>This text is a sample for an academic project, not legal advice. The platform is not certified under HIPAA or any other health-data standard.</DemoNotice>
      <article className="card prose">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {Array.isArray(body) ? <ul>{body.map((b) => <li key={b}>{b}</li>)}</ul> : <p>{body}</p>}
          </section>
        ))}
      </article>
    </div>
  );
}
