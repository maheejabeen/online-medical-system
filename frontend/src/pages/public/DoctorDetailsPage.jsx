import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  MapPin, Briefcase, Languages, GraduationCap, Building2, Video, Phone, CalendarPlus, Heart, Clock, Stethoscope, UserX, BadgeCheck,
} from 'lucide-react';
import { fetchDoctorById, clearSelectedDoctor } from '../../features/doctors/doctorsSlice.js';
import { useDoctors, useFavorites, useAuth } from '../../hooks/index.js';
import { PageHeader, Card, Avatar, RatingStars, Button, Badge, PageLoader, ErrorState, EmptyState, Tag } from '../../components/ui/index.js';
import { ReviewCard } from '../../components/cards/Cards.jsx';
import { DoctorCard } from '../../components/cards/DoctorCard.jsx';
import { formatCurrency, formatDate, modeLabel } from '../../utils/format.js';
import { WEEKDAYS } from '../../utils/dates.js';

const MODE_ICONS = { 'in-person': Building2, video: Video, phone: Phone };

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { selected: doctor, selectedStatus, selectedError } = useSelector((s) => s.doctors);
  const { doctors } = useDoctors();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { role } = useAuth();

  useEffect(() => {
    dispatch(fetchDoctorById(id));
    return () => { dispatch(clearSelectedDoctor()); };
  }, [dispatch, id]);

  const related = useMemo(() => (doctor ? doctors.filter((d) => d.specialty === doctor.specialty && d.id !== doctor.id).slice(0, 3) : []), [doctors, doctor]);

  if (selectedStatus === 'loading' || selectedStatus === 'idle') return <PageLoader label="Loading doctor profile…" />;
  if (selectedStatus === 'failed') {
    return (
      <div className="container section">
        {selectedError?.status === 404
          ? <EmptyState icon={UserX} title="Doctor not found" message="This profile does not exist or is not active." action={<Button to="/doctors">Browse doctors</Button>} />
          : <ErrorState message={selectedError?.message} onRetry={() => dispatch(fetchDoctorById(id))} />}
      </div>
    );
  }

  const canBook = !role || role === 'patient';
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({ star, count: doctor.reviews.filter((r) => r.rating === star).length }));
  const workingDays = Object.entries(doctor.schedule.days).filter(([, d]) => d.enabled);

  return (
    <div className="container section" style={{ paddingTop: 'var(--space-8)' }}>
      <PageHeader title={doctor.name} breadcrumbs={[{ label: 'Find doctors', to: '/doctors' }, { label: doctor.name }]} />

      <Card className="mb-6">
        <div className="doctor-hero">
          <Avatar name={doctor.name} src={doctor.image} size={112} rounded />
          <div>
            <div className="row row--wrap">
              <Badge tone="success" icon={BadgeCheck}>Verified (demo)</Badge>
              {doctor.consultationModes.map((m) => <Badge key={m}>{modeLabel(m)}</Badge>)}
            </div>
            <h2 className="mt-2" style={{ marginBottom: 4 }}>{doctor.specialty}</h2>
            <RatingStars value={doctor.rating} count={doctor.reviewCount} />
            <div className="doctor-hero__meta">
              <span><Briefcase aria-hidden="true" />{doctor.experience} years experience</span>
              <span><MapPin aria-hidden="true" />{doctor.location.clinic}, {doctor.location.city}</span>
              <span><Languages aria-hidden="true" />{doctor.languages.join(', ')}</span>
            </div>
          </div>
          <div className="fee-box">
            <span className="text-sm text-muted">Consultation fee</span>
            <strong>{formatCurrency(doctor.fee)}</strong>
            <p className="text-xs text-muted">{doctor.nextAvailable ? `Next available: ${formatDate(doctor.nextAvailable)}` : 'No free slots in the next 2 weeks'}</p>
            <div className="row row--wrap" style={{ justifyContent: 'flex-end' }}>
              {role === 'patient' && (
                <Button variant="secondary" icon={Heart} onClick={() => toggleFavorite(doctor.id)} aria-pressed={isFavorite(doctor.id)}>
                  {isFavorite(doctor.id) ? 'Saved' : 'Save'}
                </Button>
              )}
              {canBook
                ? <Button icon={CalendarPlus} to={`/patient/book?doctor=${doctor.id}`}>Book appointment</Button>
                : <Badge tone="neutral">Only patients can book</Badge>}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-main-side">
        <div className="stack">
          <Card title="About" icon={Stethoscope}>
            <p>{doctor.bio || 'Biography not added yet.'}</p>
            <h3 className="text-sm mt-4">Services</h3>
            <ul className="tag-list">{doctor.services.map((s) => <li key={s}><Tag>{s}</Tag></li>)}</ul>
          </Card>
          <Card title="Qualifications" icon={GraduationCap}>
            <ul className="tag-list">{doctor.qualifications.map((q) => <li key={q}><Tag>{q}</Tag></li>)}</ul>
          </Card>
          <Card title={`Patient reviews (${doctor.reviews.length})`} icon={Heart}>
            {doctor.reviews.length === 0 ? <EmptyState title="No reviews yet" /> : (
              <>
                <div className="stack-sm mb-6">
                  {ratingCounts.map(({ star, count }) => (
                    <div key={star} className="row text-sm">
                      <span style={{ width: 32 }}>{star} ★</span>
                      <div className="progress flex-1"><div className="progress__bar" style={{ width: `${(count / doctor.reviews.length) * 100}%` }} /></div>
                      <span className="text-muted" style={{ width: 24, textAlign: 'right' }}>{count}</span>
                    </div>
                  ))}
                </div>
                <div className="stack">{doctor.reviews.slice(0, 5).map((r) => <ReviewCard key={r.id} review={r} />)}</div>
              </>
            )}
          </Card>
        </div>
        <div className="stack">
          <Card title="Clinic & consultation" icon={Building2}>
            <address style={{ fontStyle: 'normal' }}>
              <strong>{doctor.location.clinic}</strong><br />
              <span className="text-muted text-sm">{doctor.location.address}</span>
            </address>
            <ul className="list-plain mt-4">
              {doctor.consultationModes.map((m) => {
                const Icon = MODE_ICONS[m];
                return <li key={m} className="list-row"><Icon size={18} color="var(--color-accent)" aria-hidden="true" /><span className="list-row__main text-sm">{modeLabel(m)}</span></li>;
              })}
            </ul>
          </Card>
          <Card title="Weekly availability" icon={Clock}>
            <ul className="list-plain">
              {workingDays.map(([day, hours]) => (
                <li key={day} className="list-row text-sm">
                  <span className="list-row__main">{WEEKDAYS[day]}</span>
                  <span className="text-muted">{hours.start} – {hours.end}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted mt-2 mb-0">Break {doctor.schedule.breakStart}–{doctor.schedule.breakEnd} · {doctor.schedule.slotDuration}-minute slots</p>
          </Card>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-8" aria-labelledby="related-title">
          <h2 id="related-title">Related {doctor.specialty} doctors</h2>
          <div className="grid grid-3">{related.map((d) => <DoctorCard key={d.id} doctor={d} isFavorite={isFavorite(d.id)} onToggleFavorite={role === 'patient' ? toggleFavorite : undefined} bookTo={canBook ? undefined : `/doctors/${d.id}`} />)}</div>
        </section>
      )}
    </div>
  );
}
