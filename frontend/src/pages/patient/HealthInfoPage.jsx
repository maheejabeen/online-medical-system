import { useState } from 'react';
import { Save, HeartPulse, Pencil, X } from 'lucide-react';
import { useFetch, useToast } from '../../hooks/index.js';
import { patientService } from '../../services/index.js';
import { toList } from '../../utils/validation.js';
import { PageHeader, Card, Select, Textarea, Button, Alert, PageLoader, ErrorState, DemoNotice, Tag } from '../../components/ui/index.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
const FIELDS = [
  ['allergies', 'Allergies'],
  ['conditions', 'Existing conditions'],
  ['pastConditions', 'Medical history'],
  ['medications', 'Current medication'],
];

export default function HealthInfoPage() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useFetch(() => patientService.get('me'), []);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const startEdit = () => {
    setValues({ bloodGroup: data.bloodGroup || 'Unknown', ...Object.fromEntries(FIELDS.map(([k]) => [k, data[k].join(', ')])) });
    setEditing(true);
  };

  const save = async (event) => {
    event.preventDefault();
    const payload = { bloodGroup: values.bloodGroup, ...Object.fromEntries(FIELDS.map(([k]) => [k, toList(values[k])])) };
    const tooLong = FIELDS.find(([k]) => payload[k].some((item) => item.length > 80));
    if (tooLong) { setFormError(`Each ${tooLong[1].toLowerCase()} item must be under 80 characters.`); return; }
    setSaving(true);
    try {
      const res = await patientService.update('me', payload);
      setData((d) => ({ ...d, ...res.data }));
      setEditing(false);
      setFormError('');
      toast.success('Health information saved');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Health information" description="Information your doctors can see when you book with them."
        actions={!editing && <Button icon={Pencil} onClick={startEdit}>Edit</Button>} />
      <DemoNotice>Sample health data for demonstration. Do not enter real medical information.</DemoNotice>
      <div className="grid grid-main-side">
        <Card title="Health summary" icon={HeartPulse}>
          {editing ? (
            <form onSubmit={save} noValidate>
              {formError && <Alert type="danger">{formError}</Alert>}
              <Select label="Blood group" name="bloodGroup" value={values.bloodGroup} onChange={(e) => setValues({ ...values, bloodGroup: e.target.value })} options={BLOOD_GROUPS} />
              {FIELDS.map(([key, label]) => (
                <Textarea key={key} label={label} name={key} rows={2} maxLength={600} value={values[key]} hint="Separate items with commas"
                  onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
              ))}
              <div className="form-actions">
                <Button variant="secondary" icon={X} onClick={() => setEditing(false)} disabled={saving}>Cancel</Button>
                <Button type="submit" icon={Save} loading={saving}>Save</Button>
              </div>
            </form>
          ) : (
            <dl className="stack">
              <div><dt className="field__label">Blood group</dt><dd style={{ margin: 0 }}><Tag>{data.bloodGroup || 'Unknown'}</Tag></dd></div>
              {FIELDS.map(([key, label]) => (
                <div key={key}>
                  <dt className="field__label">{label}</dt>
                  <dd style={{ margin: '6px 0 0' }}>{data[key].length ? <ul className="tag-list">{data[key].map((x) => <li key={x}><Tag>{x}</Tag></li>)}</ul> : <span className="text-sm text-muted">None recorded</span>}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>
        <Card title="Emergency contact">
          {data.emergencyContact?.name ? (
            <dl className="info-list" style={{ gridTemplateColumns: '1fr' }}>
              <div><dt>Name</dt><dd>{data.emergencyContact.name}</dd></div>
              <div><dt>Relation</dt><dd>{data.emergencyContact.relation || '—'}</dd></div>
              <div><dt>Phone</dt><dd>{data.emergencyContact.phone || '—'}</dd></div>
            </dl>
          ) : <p className="text-sm text-muted">No emergency contact added.</p>}
          <Button variant="secondary" size="sm" className="mt-4" to="/patient/profile">Edit in profile</Button>
          <Alert type="danger" className="mt-6">In an emergency, call <strong>112</strong>.</Alert>
        </Card>
      </div>
    </>
  );
}
