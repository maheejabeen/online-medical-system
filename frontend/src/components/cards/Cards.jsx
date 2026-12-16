// Molecules: StatCard, AppointmentCard, SpecialtyCard, ReviewCard,
// PrescriptionCard, MedicalRecordCard, PatientCard
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Video, Phone, Building2, ChevronRight, FileText, Download, Pill, Trash2 } from 'lucide-react';
import statStyles from './StatCard.module.css';
import { Avatar, StatusBadge, RatingStars, Badge, Button, IconButton } from '../ui/index.js';
import { SpecialtyIcon } from '../common/Common.jsx';
import { formatDate, formatTime, modeLabel, relativeTime, formatFileSize, ageFrom } from '../../utils/format.js';

const MODE_ICONS = { 'in-person': Building2, video: Video, phone: Phone };

export function StatCard({ icon: Icon, label, value, hint, tone, to }) {
  const content = (
    <>
      <span className={`${statStyles.icon} ${tone ? statStyles[tone] : ''}`}><Icon aria-hidden="true" /></span>
      <span>
        <span className={statStyles.value}>{value}</span>
        <span className={statStyles.label}>{label}</span>
        {hint && <span className={statStyles.hint}>{hint}</span>}
      </span>
    </>
  );
  return to ? <Link to={to} className={statStyles.stat}>{content}</Link> : <div className={statStyles.stat}>{content}</div>;
}

// Shows the "other person": doctor for patients, patient for doctors
export function AppointmentCard({ appointment, viewAs = 'patient', to, actions }) {
  const person = viewAs === 'patient' ? appointment.doctor : appointment.patient;
  const ModeIcon = MODE_ICONS[appointment.mode] || Building2;
  return (
    <article className="card card--hover" style={{ padding: 'var(--space-5)' }}>
      <div className="row row--between row--wrap" style={{ alignItems: 'flex-start' }}>
        <div className="row" style={{ minWidth: 0 }}>
          <Avatar name={person?.name} size={48} />
          <div style={{ minWidth: 0 }}>
            <strong style={{ color: 'var(--color-text-heading)', display: 'block' }}>{person?.name}</strong>
            <span className="text-sm text-muted">{viewAs === 'patient' ? appointment.doctor?.specialty : appointment.reason}</span>
          </div>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      <ul className="tag-list mt-4">
        <li className="tag"><CalendarDays size={14} aria-hidden="true" style={{ marginRight: 6 }} />{formatDate(appointment.date)}</li>
        <li className="tag"><Clock size={14} aria-hidden="true" style={{ marginRight: 6 }} />{formatTime(appointment.time)}</li>
        <li className="tag"><ModeIcon size={14} aria-hidden="true" style={{ marginRight: 6 }} />{modeLabel(appointment.mode)}</li>
      </ul>
      <div className="row row--between row--wrap mt-4">
        <span className="text-xs text-muted">Ref {appointment.reference}</span>
        <div className="row row--wrap">
          {actions}
          {to && <Button variant="ghost" size="sm" to={to} iconRight={ChevronRight}>Details</Button>}
        </div>
      </div>
    </article>
  );
}

export function SpecialtyCard({ specialty, to }) {
  return (
    <Link to={to} className="card card--hover" style={{ display: 'flex', flexDirection: 'column', gap: 12, textDecoration: 'none', color: 'inherit' }}>
      <span className="icon-chip" style={{ width: 52, height: 52, borderRadius: 16 }}><SpecialtyIcon name={specialty.icon} /></span>
      <h3 style={{ margin: 0, fontSize: 'var(--fs-md)' }}>{specialty.name}</h3>
      <p className="text-sm text-muted mb-0">{specialty.description}</p>
      <span className="text-sm fw-600" style={{ color: 'var(--color-accent-hover)', marginTop: 'auto' }}>
        {specialty.doctorCount} doctor{specialty.doctorCount === 1 ? '' : 's'} →
      </span>
    </Link>
  );
}

export function ReviewCard({ review, showDoctor = false, actions }) {
  return (
    <article className="card card--flat" style={{ padding: 'var(--space-5)' }}>
      <div className="row row--between row--wrap">
        <div className="row">
          <Avatar name={showDoctor ? review.doctorName : review.patientName} size={40} />
          <div>
            <strong style={{ display: 'block', color: 'var(--color-text-heading)' }}>{showDoctor ? review.doctorName : review.patientName}</strong>
            <span className="text-xs text-muted">{relativeTime(review.createdAt)}{review.updatedAt ? ' · edited' : ''}</span>
          </div>
        </div>
        <RatingStars value={review.rating} showValue={false} size={15} />
      </div>
      <p className="mt-4 mb-0">{review.comment}</p>
      {(actions || review.hidden) && (
        <div className="row row--between mt-4">
          {review.hidden ? <Badge tone="neutral">Hidden by admin</Badge> : <span />}
          <div className="row">{actions}</div>
        </div>
      )}
    </article>
  );
}

export function PrescriptionCard({ prescription, onView }) {
  return (
    <article className="card card--hover">
      <div className="row row--between row--wrap">
        <div className="row">
          <span className="icon-chip"><Pill aria-hidden="true" /></span>
          <div>
            <strong style={{ display: 'block', color: 'var(--color-text-heading)' }}>{prescription.doctor?.name}</strong>
            <span className="text-xs text-muted">{prescription.doctor?.specialty} · {formatDate(prescription.date)}</span>
          </div>
        </div>
        <Badge tone="neutral">Demo record</Badge>
      </div>
      <ul className="list-plain mt-4">
        {prescription.items.map((item) => (
          <li key={item.name} className="list-row">
            <div className="list-row__main">
              <strong>{item.name}</strong>
              <small>{item.frequency} · {item.duration}</small>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="ghost" size="sm" className="mt-2" onClick={() => onView(prescription)} iconRight={ChevronRight}>View details</Button>
    </article>
  );
}

export function MedicalRecordCard({ record, onView, onDownload, onDelete }) {
  return (
    <article className="card card--hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="row row--between" style={{ alignItems: 'flex-start' }}>
        <span className="icon-chip icon-chip--info"><FileText aria-hidden="true" /></span>
        <Badge tone={record.uploadedBy === 'patient' ? 'warning' : 'default'}>{record.type}</Badge>
      </div>
      <div>
        <h3 style={{ fontSize: 'var(--fs-base)', margin: 0 }}>{record.title}</h3>
        <p className="text-xs text-muted mb-0">{formatDate(record.date)} · {record.doctorName} · {formatFileSize(record.fileSize)}</p>
      </div>
      <p className="text-sm text-muted mb-0">{record.summary}</p>
      <div className="row row--wrap" style={{ marginTop: 'auto' }}>
        <Button variant="secondary" size="sm" onClick={() => onView(record)}>View</Button>
        <Button variant="ghost" size="sm" icon={Download} onClick={() => onDownload(record)}>Download</Button>
        {record.uploadedBy === 'patient' && onDelete && <IconButton icon={Trash2} label={`Delete ${record.title}`} size="sm" onClick={() => onDelete(record)} />}
      </div>
    </article>
  );
}

export function PatientCard({ patient, to }) {
  const age = ageFrom(patient.dob);
  return (
    <article className="card card--hover">
      <div className="row">
        <Avatar name={patient.name} size={52} />
        <div className="flex-1">
          <strong style={{ display: 'block', color: 'var(--color-text-heading)' }}>{patient.name}</strong>
          <span className="text-xs text-muted capitalize">{[patient.gender, age && `${age} yrs`].filter(Boolean).join(' · ') || 'Details not provided'}</span>
        </div>
      </div>
      <dl className="info-list mt-4" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <div><dt>Appointments</dt><dd>{patient.appointmentCount}</dd></div>
        <div><dt>Last visit</dt><dd>{patient.lastVisit ? formatDate(patient.lastVisit) : '—'}</dd></div>
      </dl>
      <Button variant="secondary" size="sm" block className="mt-4" to={to} iconRight={ChevronRight}>Open patient</Button>
    </article>
  );
}
