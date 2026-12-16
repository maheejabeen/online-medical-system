import { useState } from 'react';
import { Pill } from 'lucide-react';
import { useFetch } from '../../hooks/index.js';
import { recordService } from '../../services/index.js';
import { formatDate } from '../../utils/format.js';
import { PageHeader, SkeletonCards, ErrorState, EmptyState, Modal, Button, Alert } from '../../components/ui/index.js';
import { PrescriptionCard } from '../../components/cards/Cards.jsx';

export default function PrescriptionsPage() {
  const { data, loading, error, reload } = useFetch(() => recordService.prescriptions(), []);
  const [viewing, setViewing] = useState(null);

  return (
    <>
      <PageHeader title="Prescriptions" description="Prescription history from your consultations." />
      <Alert type="warning" title="Demonstration records only">
        These prescriptions are fictional samples. They are not medical advice. Always follow the instructions of your own doctor and pharmacist.
      </Alert>
      {loading ? <SkeletonCards count={3} /> : error ? <ErrorState message={error.message} onRetry={reload} /> : data.length === 0 ? (
        <div className="card"><EmptyState icon={Pill} title="No prescriptions" message="Prescriptions from completed consultations will appear here." /></div>
      ) : (
        <div className="grid grid-3">{data.map((p) => <PrescriptionCard key={p.id} prescription={p} onView={setViewing} />)}</div>
      )}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Prescription details" size="lg" footer={<Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>}>
        {viewing && (
          <>
            <dl className="info-list mb-6">
              <div><dt>Doctor</dt><dd>{viewing.doctor?.name}</dd></div>
              <div><dt>Specialty</dt><dd>{viewing.doctor?.specialty}</dd></div>
              <div><dt>Date</dt><dd>{formatDate(viewing.date)}</dd></div>
            </dl>
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 520 }}>
                <caption className="sr-only">Medicines</caption>
                <thead><tr><th scope="col">Medicine</th><th scope="col">Dosage</th><th scope="col">Frequency</th><th scope="col">Duration</th></tr></thead>
                <tbody>{viewing.items.map((i) => <tr key={i.name}><td>{i.name}</td><td>{i.dosage}</td><td>{i.frequency}</td><td>{i.duration}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="text-sm text-muted mt-4 mb-0"><strong>Instructions:</strong> {viewing.instructions}</p>
          </>
        )}
      </Modal>
    </>
  );
}
