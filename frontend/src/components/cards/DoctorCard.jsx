// Molecule: Doctor card used in search results, home page and favourites.
import { Link } from 'react-router-dom';
import { MapPin, Briefcase, Video, Phone, Building2, Heart, BadgeCheck, CalendarDays } from 'lucide-react';
import styles from './DoctorCard.module.css';
import { Avatar, RatingStars, Button, Badge } from '../ui/index.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { todayKey } from '../../utils/dates.js';

const MODE_ICONS = { 'in-person': Building2, video: Video, phone: Phone };

export function DoctorCard({ doctor, layout = 'grid', isFavorite, onToggleFavorite, bookTo }) {
  const { id, name, specialty, experience, location, rating, reviewCount, fee, consultationModes, nextAvailable, image } = doctor;
  const availableToday = nextAvailable === todayKey();

  return (
    <article className={`card card--hover ${styles.card} ${layout === 'list' ? styles.list : ''}`} aria-labelledby={`doc-${id}`}>
      <div className={styles.body}>
        <div className={styles.top}>
          <Avatar name={name} src={image} size={64} rounded />
          <div className="flex-1">
            <h3 className={styles.name} id={`doc-${id}`}>
              <Link to={`/doctors/${id}`}>{name}</Link>{' '}
              <BadgeCheck className={styles.verified} aria-label="Verified profile (demo)" />
            </h3>
            <p className={styles.specialty}>{specialty}</p>
            <RatingStars value={rating} count={reviewCount} size={14} />
          </div>
          {onToggleFavorite && (
            <button
              type="button"
              className={`btn btn--ghost btn--icon btn--sm ${styles.fav} ${isFavorite ? styles.favActive : ''}`}
              onClick={() => onToggleFavorite(id)}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? `Remove ${name} from favourites` : `Save ${name} to favourites`}
            >
              <Heart aria-hidden="true" />
            </button>
          )}
        </div>
        <ul className={`${styles.meta} mt-4`}>
          <li><Briefcase aria-hidden="true" />{experience} yrs experience</li>
          <li><MapPin aria-hidden="true" />{location?.city}</li>
          {consultationModes.map((mode) => {
            const Icon = MODE_ICONS[mode];
            return <li key={mode} className="capitalize"><Icon aria-hidden="true" />{mode}</li>;
          })}
        </ul>
      </div>
      <div className={styles.footer}>
        <div className={styles.fee}>
          {formatCurrency(fee)}
          <small>
            {nextAvailable
              ? (availableToday ? <Badge tone="success" icon={CalendarDays}>Available today</Badge> : `Next: ${formatDate(nextAvailable)}`)
              : 'No slots in 2 weeks'}
          </small>
        </div>
        <div className="row">
          <Button variant="secondary" size="sm" to={`/doctors/${id}`}>Profile</Button>
          <Button size="sm" to={bookTo || `/patient/book?doctor=${id}`}>Book</Button>
        </div>
      </div>
    </article>
  );
}
