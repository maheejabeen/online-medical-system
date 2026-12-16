import { useMemo, useState } from 'react';
import { FileText, Upload, AlertTriangle, Pill, History, HeartPulse } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { recordService, patientService } from '../../services/index.js';
import { formatDate, formatFileSize } from '../../utils/format.js';
import { downloadFile } from '../../utils/csv.js';
import { todayKey } from '../../utils/dates.js';
import { PageHeader, Card, Button, Tabs, SkeletonCards, ErrorState, EmptyState, Modal, Input, Select, FileUpload, Alert, DemoNotice, ConfirmDialog, Tag } from '../../components/ui/index.js';
import { MedicalRecordCard } from '../../components/cards/Cards.jsx';
import { SearchInput } from '../../components/common/Common.jsx';

const TYPES = ['Lab Report', 'Imaging', 'Discharge Summary', 'Vaccination', 'Other'];

function UploadModal({ open, onClose, onUploaded }) {
  const toast = useToast();
  const [values, setValues] = useState({ title: '', type: 'Lab Report', date: todayKey() });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const e = {};
    if (values.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
    if (!file) e.file = 'Please choose a file';
    if (values.date > todayKey()) e.date = 'Date cannot be in the future';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      // Only the details are sent — file content is NOT uploaded in this demo.
      const res = await recordService.upload({ ...values, fileName: file.name, fileSize: file.size });
      toast.success(res.message);
      onUploaded(res.data);
      setValues({ title: '', type: 'Lab Report', date: todayKey() });
      setFile(null);
      onClose();
    } catch (error) {
      setErrors({ form: error.message, ...(error.errors || {}) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add a medical record"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Upload} onClick={submit} loading={saving}>Add record</Button></>}>
      <Alert type="demo" title="Demo upload">Only the file name and size are saved. The file itself never leaves your device.</Alert>
      {errors.form && <Alert type="danger">{errors.form}</Alert>}
      <Input label="Title" required name="title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} error={errors.title} maxLength={80} />
      <div className="form-grid">
        <Select label="Type" name="type" value={values.type} onChange={(e) => setValues({ ...values, type: e.target.value })} options={TYPES} />
        <Input label="Report date" type="date" name="date" max={todayKey()} value={values.date} onChange={(e) => setValues({ ...values, date: e.target.value })} error={errors.date} />
      </div>
      <FileUpload onFile={setFile} file={file} error={errors.file || errors.fileName} />
    </Modal>
  );
}

export default function MedicalRecordsPage() {
  const toast = useToast();
  const records = useFetch(() => recordService.list(), []);
  const profile = useFetch(() => patientService.get('me'), []);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const list = useMemo(() => records.data || [], [records.data]);
  const visible = useMemo(() => list.filter((r) => (tab === 'all' || r.type === tab) && r.title.toLowerCase().includes(search.toLowerCase())), [list, tab, search]);

  // Safe "download": builds a plain-text sample from the record details (no HTML rendering)
  const download = (r) => downloadFile(`${r.title.replace(/\s+/g, '-').toLowerCase()}-demo.txt`,
    `ONLINE MEDICAL SYSTEM — DEMONSTRATION RECORD\n\nTitle: ${r.title}\nType: ${r.type}\nDate: ${r.date}\nDoctor: ${r.doctorName}\n\nSummary:\n${r.summary}\n\nThis is fictional sample data for an academic project.`);

  const confirmDelete = async () => {
    try {
      await recordService.remove(deleting.id);
      records.setData((d) => d.filter((r) => r.id !== deleting.id));
      toast.success('Record deleted');
    } catch (error) {
      toast.error(error.message);
    }
    setDeleting(null);
  };

  return (
    <>
      <PageHeader title="Medical records" description="Your reports and documents in one place." actions={<Button icon={Upload} onClick={() => setUploadOpen(true)}>Add record</Button>} />
      <DemoNotice />

      <div className="grid grid-3 mb-6">
        <Card title="Allergies" icon={AlertTriangle}>{profile.data ? <ul className="tag-list">{(profile.data.allergies.length ? profile.data.allergies : ['None recorded']).map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul> : <p className="text-sm text-muted">Loading…</p>}</Card>
        <Card title="Current medication" icon={Pill}>{profile.data ? <ul className="tag-list">{(profile.data.medications.length ? profile.data.medications : ['None recorded']).map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul> : <p className="text-sm text-muted">Loading…</p>}</Card>
        <Card title="Medical history" icon={History}>{profile.data ? <ul className="tag-list">{[...profile.data.conditions, ...profile.data.pastConditions].map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul> : <p className="text-sm text-muted">Loading…</p>}
          <Button variant="ghost" size="sm" className="mt-4" icon={HeartPulse} to="/patient/health">Edit health info</Button></Card>
      </div>

      <Tabs tabs={[{ id: 'all', label: 'All', count: list.length }, ...TYPES.map((t) => ({ id: t, label: t, count: list.filter((r) => r.type === t).length }))]} active={tab} onChange={setTab} label="Record types" />
      <div className="toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Search records" label="Search records" /></div>

      {records.loading ? <SkeletonCards count={3} /> : records.error ? <ErrorState message={records.error.message} onRetry={records.reload} /> : visible.length === 0 ? (
        <div className="card"><EmptyState icon={FileText} title="No records" message="Add your first report with the button above." /></div>
      ) : (
        <div className="grid grid-3">
          {visible.map((r) => <MedicalRecordCard key={r.id} record={r} onView={setViewing} onDownload={download} onDelete={setDeleting} />)}
        </div>
      )}

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={(r) => records.setData((d) => [r, ...(d || [])])} />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.title || ''}
        footer={<><Button variant="secondary" onClick={() => setViewing(null)}>Close</Button><Button onClick={() => download(viewing)}>Download sample</Button></>}>
        {viewing && (
          <dl className="info-list">
            <div><dt>Type</dt><dd>{viewing.type}</dd></div>
            <div><dt>Date</dt><dd>{formatDate(viewing.date)}</dd></div>
            <div><dt>Doctor</dt><dd>{viewing.doctorName}</dd></div>
            <div><dt>File</dt><dd>{viewing.fileName} ({formatFileSize(viewing.fileSize)})</dd></div>
            <div style={{ gridColumn: '1 / -1' }}><dt>Summary</dt><dd style={{ fontWeight: 400 }}>{viewing.summary}</dd></div>
          </dl>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete record?" message={`"${deleting?.title}" will be removed.`} confirmLabel="Delete" />
    </>
  );
}
