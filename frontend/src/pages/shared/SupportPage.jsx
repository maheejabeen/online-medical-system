// Help & Support for patients and doctors: FAQs, new ticket form, ticket history.
import { useState } from 'react';
import { LifeBuoy, Send, Ticket, MessageSquare, X } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { useForm } from '../../hooks/useForm.js';
import { supportService } from '../../services/index.js';
import { required, minLength, maxLength } from '../../utils/validation.js';
import { relativeTime, formatDate } from '../../utils/format.js';
import { PageHeader, Card, Input, Select, Textarea, Button, Alert, Accordion, ToneBadge, EmptyState, SkeletonTable, ErrorState, Modal } from '../../components/ui/index.js';
import { FAQS } from '../../data/content.js';

const schema = {
  subject: [required('Subject'), minLength(5), maxLength(100)],
  category: [required('Category')],
  message: [required('Message'), minLength(10), maxLength(1000)],
};
const CATEGORIES = [
  { value: 'appointments', label: 'Appointments' }, { value: 'technical', label: 'Technical problem' }, { value: 'account', label: 'Account' },
  { value: 'billing', label: 'Billing' }, { value: 'records', label: 'Medical records' }, { value: 'other', label: 'Other' },
];

export function TicketThread({ ticket }) {
  return (
    <>
      <dl className="info-list mb-4">
        <div><dt>Status</dt><dd><ToneBadge value={ticket.status} /></dd></div>
        <div><dt>Priority</dt><dd><ToneBadge value={ticket.priority} /></dd></div>
        <div><dt>Category</dt><dd className="capitalize">{ticket.category}</dd></div>
        <div><dt>Opened</dt><dd>{formatDate(ticket.createdAt)}</dd></div>
      </dl>
      <ol className="timeline">
        <li><span className="timeline__dot" aria-hidden="true" /><div className="timeline__title" style={{ textTransform: 'none' }}>{ticket.userName}</div><p className="text-sm mb-0">{ticket.message}</p><div className="timeline__meta">{relativeTime(ticket.createdAt)}</div></li>
        {ticket.responses.map((r, i) => (
          <li key={`${r.createdAt}-${i}`}><span className="timeline__dot" aria-hidden="true" /><div className="timeline__title" style={{ textTransform: 'none' }}>{r.by}</div><p className="text-sm mb-0">{r.message}</p><div className="timeline__meta">{relativeTime(r.createdAt)}</div></li>
        ))}
      </ol>
    </>
  );
}

export default function SupportPage() {
  const toast = useToast();
  const tickets = useFetch(() => supportService.list(), []);
  const [viewing, setViewing] = useState(null);
  const [reply, setReply] = useState('');
  const form = useForm({ subject: '', category: 'appointments', priority: 'medium', message: '' }, schema);

  const onSubmit = form.handleSubmit(async (v) => {
    const res = await supportService.create(v);
    tickets.setData((d) => [res.data, ...(d || [])]);
    toast.success(res.message, 'Ticket created');
    form.reset();
  });

  const updateTicket = async (changes) => {
    try {
      const res = await supportService.update(viewing.id, changes);
      setViewing(res.data);
      tickets.setData((d) => d.map((t) => (t.id === res.data.id ? res.data : t)));
      setReply('');
      toast.success('Ticket updated');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <>
      <PageHeader title="Help & support" description="Find answers or contact our (demo) support team." />
      <div className="grid grid-2">
        <div className="stack">
          <Card title="Contact support" icon={LifeBuoy}>
            {form.formError && <Alert type="danger">{form.formError}</Alert>}
            <form onSubmit={onSubmit} noValidate>
              <Input label="Subject" required maxLength={100} {...form.field('subject')} />
              <div className="form-grid">
                <Select label="Category" required options={CATEGORIES} {...form.field('category')} />
                <Select label="Priority" options={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} {...form.field('priority')} />
              </div>
              <Textarea label="Describe the problem" required rows={5} maxLength={1000} {...form.field('message')} />
              <div className="form-actions"><Button type="submit" icon={Send} loading={form.submitting}>Submit ticket</Button></div>
            </form>
          </Card>
          <Card title="My tickets" icon={Ticket}>
            {tickets.loading ? <SkeletonTable rows={3} /> : tickets.error ? <ErrorState message={tickets.error.message} onRetry={tickets.reload} /> : tickets.data.length === 0 ? (
              <EmptyState icon={Ticket} title="No tickets yet" />
            ) : (
              <ul className="list-plain">
                {tickets.data.map((t) => (
                  <li key={t.id} className="list-row">
                    <span className="list-row__main"><strong>{t.number} · {t.subject}</strong><small>{relativeTime(t.updatedAt)} · {t.responses.length} repl{t.responses.length === 1 ? 'y' : 'ies'}</small></span>
                    <ToneBadge value={t.status} />
                    <Button variant="ghost" size="sm" onClick={() => setViewing(t)}>Open</Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Card title="Frequently asked questions" icon={MessageSquare}>
          <Accordion items={FAQS} />
        </Card>
      </div>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing ? `${viewing.number}: ${viewing.subject}` : ''} size="lg"
        footer={viewing && !['closed'].includes(viewing.status) && (
          <>
            <Button variant="ghost" icon={X} onClick={() => updateTicket({ status: 'closed' })}>Close ticket</Button>
            <Button icon={Send} onClick={() => updateTicket({ response: reply.trim() })} disabled={reply.trim().length < 2}>Send reply</Button>
          </>
        )}>
        {viewing && (
          <>
            <TicketThread ticket={viewing} />
            {viewing.status !== 'closed' && <div className="mt-4"><Textarea label="Add a reply" name="reply" rows={3} maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} /></div>}
          </>
        )}
      </Modal>
    </>
  );
}
