import { useState } from 'react';
import { Ticket, Eye, Send } from 'lucide-react';
import { useFetch, useDebounce, useToast } from '../../hooks/index.js';
import { supportService } from '../../services/index.js';
import { relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Button, ToneBadge, Badge, Modal, Textarea, Select, Tabs } from '../../components/ui/index.js';
import { SearchInput } from '../../components/common/Common.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { TicketThread } from '../shared/SupportPage.jsx';

const STATUSES = ['open', 'in-progress', 'resolved', 'closed'];

export default function SupportTicketsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [viewing, setViewing] = useState(null);
  const [reply, setReply] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload, setData } = useFetch(() => supportService.list({ status, search: debounced, priority }), [status, debounced, priority]);

  const open = (t) => { setViewing(t); setReply(''); setNextStatus(t.status); };
  const save = async () => {
    const changes = {};
    if (reply.trim()) changes.response = reply.trim();
    if (nextStatus !== viewing.status) changes.status = nextStatus;
    if (!Object.keys(changes).length) { toast.info('Nothing to update'); return; }
    setSaving(true);
    try {
      const res = await supportService.update(viewing.id, changes);
      setViewing(res.data);
      setData((list) => list.map((t) => (t.id === res.data.id ? res.data : t)));
      setReply('');
      toast.success('Ticket updated and user notified');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'number', header: 'Ticket', sortable: true, render: (t) => <span><strong>{t.number}</strong><br /><small className="text-muted">{t.subject}</small></span> },
    { key: 'userName', header: 'From', sortable: true, render: (t) => <span>{t.userName}<br /><Badge className="capitalize">{t.role}</Badge></span> },
    { key: 'category', header: 'Category', sortable: true, render: (t) => <span className="capitalize">{t.category}</span> },
    { key: 'priority', header: 'Priority', sortable: true, render: (t) => <ToneBadge value={t.priority} /> },
    { key: 'status', header: 'Status', sortable: true, render: (t) => <ToneBadge value={t.status} /> },
    { key: 'updatedAt', header: 'Updated', sortable: true, render: (t) => relativeTime(t.updatedAt) },
    { key: 'open', header: 'Open', hideLabel: true, align: 'right', render: (t) => <Button variant="ghost" size="sm" icon={Eye} onClick={() => open(t)}>Open</Button> },
  ];

  return (
    <>
      <PageHeader title="Support tickets" description="Questions and problems reported by users." />
      <Tabs tabs={[{ id: 'all', label: 'All' }, ...STATUSES.map((s) => ({ id: s, label: s.replace('-', ' ') }))]} active={status} onChange={setStatus} label="Ticket status" />
      <Card className="mb-6">
        <div className="toolbar mb-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search ticket number, subject or user" label="Search tickets" />
          <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
            <option value="">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </div>
      </Card>
      <DataTable columns={columns} rows={data || []} loading={loading} error={error} onRetry={reload} emptyIcon={Ticket} emptyTitle="No tickets" caption="Support tickets" />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing ? `${viewing.number}: ${viewing.subject}` : ''} size="lg"
        footer={<><Button variant="secondary" onClick={() => setViewing(null)}>Close</Button><Button icon={Send} onClick={save} loading={saving}>Save update</Button></>}>
        {viewing && (
          <>
            <TicketThread ticket={viewing} />
            <div className="form-grid mt-6">
              <Select label="Status" name="status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} options={STATUSES.map((s) => ({ value: s, label: s.replace('-', ' ') }))} />
            </div>
            <Textarea label="Reply to user (demo)" name="reply" rows={3} maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />
          </>
        )}
      </Modal>
    </>
  );
}
