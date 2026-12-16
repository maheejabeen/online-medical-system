import { useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { PageHeader, Accordion, Tabs, EmptyState, Button } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { FAQS } from '../../data/content.js';

export default function FaqPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const categories = useMemo(() => ['All', ...new Set(FAQS.map((f) => f.category))], []);

  const visible = FAQS.filter((f) =>
    (category === 'All' || f.category === category)
    && `${f.question} ${f.answer}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)', maxWidth: 880 }}>
      <PageHeader title="Frequently asked questions" description="Quick answers about appointments, accounts and privacy." breadcrumbs={[{ label: 'FAQ' }]} />
      <div className="toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Search questions" label="Search FAQs" /></div>
      <Tabs tabs={categories.map((c) => ({ id: c, label: c, count: c === 'All' ? FAQS.length : FAQS.filter((f) => f.category === c).length }))} active={category} onChange={setCategory} label="FAQ categories" />
      {visible.length ? <Accordion key={`${category}-${search}`} items={visible} /> : (
        <EmptyState icon={HelpCircle} title="No matching questions" message="Try other words, or contact us." action={<Button to="/contact">Contact support</Button>} />
      )}
    </div>
  );
}
