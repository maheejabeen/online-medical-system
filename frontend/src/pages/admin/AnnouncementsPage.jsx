import { useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Send, EyeOff, Save } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { adminService } from '../../services/index.js';
import { validateForm, required, minLength, maxLength } from '../../utils/validation.js';
import { relativeTime } from '../../utils/format.js';
import { PageHeader, Card, Button, IconButton, Modal, Input, Textarea, Select, Switch, Alert, ConfirmDialog, ToneBadge, Badge, SkeletonCards, ErrorState, EmptyState } from '../../components/ui/index.js';

function AnnouncementModal({ item, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState(item ? { title: item.title, message: item.message, audience: item.audience, published: item.published } : { title: '', message: '', audience: 'all', published: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = async () => {
    const found = validateForm(values, { title: [required('Title'), minLength(5), maxLength(100)], message: [required('Message'), minLength(10), maxLength(500)] });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = item ? await adminService.updateAnnouncement(item.id, values) : await adminService.createAnnouncement(values);
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors({ form: err.message, ...(err.errors || {}) });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal open onClose={onClose} title={item ? 'Edit announcement' : 'New announcement'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Save} onClick={save} loading={saving}>Save</Button></>}>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <Input label="Title" name="title" required maxLength={100} value={values.title} onChange={set} error={errors.title} />
      <Textarea label="Message" name="message" required maxLength={500} rows={4} value={values.message} onChange={set} error={errors.message} />
      <Select label="Audience" name="audience" value={values.audience} onChange={set} options={[{ value: 'all', label: 'Everyone' }, { value: 'patients', label: 'Patients only' }, { value: 'doctors', label: 'Doctors only' }]} />
      <Switch label="Publish now" description="Published announcements are sent as notifications" name="published" checked={values.published} onChange={set} />
    </Modal>
  );
}

export default function AnnouncementsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => adminService.announcements(), []);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const togglePublish = async (a) => {
    try {
      await adminService.updateAnnouncement(a.id, { published: !a.published });
      toast.success(a.published ? 'Moved to drafts' : 'Published and sent to users');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };
  const remove = async () => {
    try {
      await adminService.deleteAnnouncement(deleting.id);
      toast.success('Announcement deleted');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
    setDeleting(null);
  };

  return (
    <>
      <PageHeader title="Announcements" description="Send platform-wide messages to patients and doctors." actions={<Button icon={Plus} onClick={() => setModal({})}>New announcement</Button>} />
      {loading ? <SkeletonCards count={3} height={150} className="stack" /> : error ? <ErrorState message={error.message} onRetry={reload} /> : data.length === 0 ? (
        <Card><EmptyState icon={Megaphone} title="No announcements yet" /></Card>
      ) : (
        <div className="stack">
          {data.map((a) => (
            <Card key={a.id} as="article">
              <div className="row row--between row--wrap">
                <div className="row row--wrap"><ToneBadge value={a.published ? 'published' : 'draft'} /><Badge tone="neutral">To: {a.audience}</Badge><span className="text-xs text-muted">{relativeTime(a.createdAt)}</span></div>
                <div className="row" style={{ gap: 4 }}>
                  <Button size="sm" variant={a.published ? 'ghost' : 'primary'} icon={a.published ? EyeOff : Send} onClick={() => togglePublish(a)}>{a.published ? 'Unpublish' : 'Publish'}</Button>
                  <IconButton icon={Pencil} label="Edit" size="sm" onClick={() => setModal({ item: a })} />
                  <IconButton icon={Trash2} label="Delete" size="sm" onClick={() => setDeleting(a)} />
                </div>
              </div>
              <h3 className="mt-4" style={{ fontSize: 'var(--fs-md)' }}>{a.title}</h3>
              <p className="text-muted mb-0">{a.message}</p>
            </Card>
          ))}
        </div>
      )}
      {modal && <AnnouncementModal item={modal.item} onClose={() => setModal(null)} onSaved={reload} />}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete announcement?" message={`"${deleting?.title}" will be removed.`} confirmLabel="Delete" />
    </>
  );
}
