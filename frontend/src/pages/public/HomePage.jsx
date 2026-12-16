import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, CheckCircle2, CalendarCheck, ShieldCheck, ArrowRight, MapPin, Quote } from 'lucide-react';
import { useDoctors, useDocumentTitle, useFavorites, useAuth } from '../../hooks/index.js';
import { selectFeaturedDoctors } from '../../features/doctors/doctorsSlice.js';
import { publicService } from '../../services/index.js';
import { Button, Card, Accordion, SkeletonCards, ErrorState, Skeleton, Badge } from '../../components/ui/index.js';
import { DoctorCard } from '../../components/cards/DoctorCard.jsx';
import { SpecialtyCard } from '../../components/cards/Cards.jsx';
import { HeroIllustration } from '../../components/common/HeroIllustration.jsx';
import { HOW_IT_WORKS, FEATURES, TESTIMONIALS, FAQS } from '../../data/content.js';
import { uniqueCities } from '../../utils/doctorFilters.js';

export default function HomePage() {
  useDocumentTitle('Book trusted doctors online');
  const navigate = useNavigate();
  const { role } = useAuth();
  const { doctors, specialties, loading, error, reload } = useDoctors();
  const featured = useSelector(selectFeaturedDoctors);
  const { isFavorite, toggleFavorite } = useFavorites();
  const [search, setSearch] = useState({ text: '', city: '' });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    publicService.stats().then((res) => active && setStats(res.data)).catch(() => active && setStats(false));
    return () => { active = false; };
  }, []);

  const onSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.text.trim()) params.set('search', search.text.trim());
    if (search.city) params.set('city', search.city);
    navigate(`/doctors?${params.toString()}`);
  };

  const bookTo = (id) => (role && role !== 'patient' ? `/doctors/${id}` : `/patient/book?doctor=${id}`);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <span className="eyebrow">Online healthcare</span>
            <h1 id="hero-title">Book trusted doctors <em>online</em>, in minutes.</h1>
            <p className="hero__lead">Find verified doctors, see their real free times and book an in-person, video or phone consultation in minutes.</p>
            <form className="hero__search" onSubmit={onSearch} role="search" aria-label="Find a doctor">
              <div className="input-group">
                <Search className="input-group__icon" aria-hidden="true" />
                <label htmlFor="hero-q" className="sr-only">Doctor name or specialty</label>
                <input id="hero-q" type="search" className="input" placeholder="Doctor or specialty" value={search.text} onChange={(e) => setSearch((s) => ({ ...s, text: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="hero-city" className="sr-only">City</label>
                <select id="hero-city" className="select" value={search.city} onChange={(e) => setSearch((s) => ({ ...s, city: e.target.value }))}>
                  <option value="">Any city</option>
                  {uniqueCities(doctors).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <Button type="submit" icon={Search}>Search</Button>
            </form>
            <div className="hero__trust">
              <span><CheckCircle2 aria-hidden="true" /> Verified profiles</span>
              <span><CheckCircle2 aria-hidden="true" /> No double booking</span>
              <span><CheckCircle2 aria-hidden="true" /> Free to use (demo)</span>
            </div>
            <div className="row row--wrap mt-6">
              <Button size="lg" to="/doctors" iconRight={ArrowRight}>Find a doctor</Button>
              <Button size="lg" variant="secondary" to="/patient/book" icon={CalendarCheck}>Book appointment</Button>
            </div>
          </div>
          <div className="hero__art">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* ---------- Statistics (computed by the backend from demo data) ---------- */}
      <div className="container">
        <section className="stats-band" aria-label="Platform statistics">
          {stats === null ? Array.from({ length: 4 }, (_, i) => <div key={i}><Skeleton width={80} height={34} /><Skeleton width={120} style={{ marginTop: 8 }} /></div>) : stats === false ? (
            <p className="mb-0" style={{ gridColumn: '1 / -1' }}>Statistics are unavailable because the server cannot be reached.</p>
          ) : (
            <>
              <div><strong>{stats.doctors}</strong><span>Verified doctors</span></div>
              <div><strong>{stats.specialties}</strong><span>Specialties</span></div>
              <div><strong>{stats.completedConsultations}</strong><span>Consultations completed</span></div>
              <div><strong>{stats.cities}</strong><span>Cities covered</span></div>
              <p className="stats-band__note">Numbers are calculated live from the demonstration data set.</p>
            </>
          )}
        </section>
      </div>

      {/* ---------- Specialties ---------- */}
      <section className="section" aria-labelledby="sp-title">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Specialties</span>
            <h2 id="sp-title">Care for every part of life</h2>
            <p>Browse doctors by medical specialty.</p>
          </div>
          {specialties.length === 0 && loading ? <SkeletonCards count={4} height={160} className="grid grid-4" /> : (
            <div className="grid grid-4">
              {specialties.slice(0, 8).map((s) => <SpecialtyCard key={s.id} specialty={s} to={`/doctors?specialty=${encodeURIComponent(s.name)}`} />)}
            </div>
          )}
          <div className="text-center mt-8"><Button variant="secondary" to="/specialties" iconRight={ArrowRight}>All specialties</Button></div>
        </div>
      </section>

      {/* ---------- Featured doctors ---------- */}
      <section className="section section--alt" aria-labelledby="fd-title">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Featured doctors</span>
            <h2 id="fd-title">Highly rated by patients</h2>
            <p>Top-rated doctors based on demonstration reviews.</p>
          </div>
          {loading ? <SkeletonCards count={4} className="grid grid-4" /> : error ? <ErrorState message={error} onRetry={reload} /> : (
            <div className="grid grid-auto">
              {featured.map((d) => <DoctorCard key={d.id} doctor={d} isFavorite={isFavorite(d.id)} onToggleFavorite={role === 'patient' ? toggleFavorite : undefined} bookTo={bookTo(d.id)} />)}
            </div>
          )}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section" aria-labelledby="how-title">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">How it works</span>
            <h2 id="how-title">From search to consultation in four steps</h2>
          </div>
          <ol className="grid grid-4 steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {HOW_IT_WORKS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="card step-card">
                <span className="icon-chip mb-4"><Icon aria-hidden="true" /></span>
                <h3 style={{ fontSize: 'var(--fs-md)' }}>{title}</h3>
                <p className="text-sm text-muted mb-0">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Why choose us ---------- */}
      <section className="section section--alt" aria-labelledby="why-title">
        <div className="container why-grid">
          <div>
            <span className="eyebrow">Why choose us</span>
            <h2 id="why-title">A healthcare experience that feels human</h2>
            <p className="text-muted">The Online Medical System connects patients, doctors and administrators with clear workflows and a warm, simple interface.</p>
            <ul className="list-plain stack-sm mt-4">
              <li className="row"><ShieldCheck size={20} color="var(--color-success)" aria-hidden="true" /> Backend checks every role and every booking.</li>
              <li className="row"><MapPin size={20} color="var(--color-accent)" aria-hidden="true" /> Doctors across {stats?.cities ?? 'many'} cities (demo).</li>
            </ul>
            <Button className="mt-6" to="/about">Learn more about us</Button>
          </div>
          <div className="grid grid-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="feature">
                <span className="icon-chip"><Icon aria-hidden="true" /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Testimonials (demo) ---------- */}
      <section className="section" aria-labelledby="t-title">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Testimonials</span>
            <h2 id="t-title">What people say</h2>
            <p><Badge tone="warning">Demonstration content</Badge> These quotes are written for the demo and are not from real people.</p>
          </div>
          <div className="grid grid-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} as="figure" className="testimonial" style={{ margin: 0 }}>
                <Quote size={28} color="var(--color-accent)" aria-hidden="true" />
                <blockquote>{t.text}</blockquote>
                <figcaption className="text-sm"><strong>{t.name}</strong> · <span className="text-muted">{t.role}</span></figcaption>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section section--alt" aria-labelledby="faq-title">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="section__head">
            <span className="eyebrow">FAQ</span>
            <h2 id="faq-title">Common questions</h2>
          </div>
          <Accordion items={FAQS.slice(0, 5)} />
          <p className="text-center mt-6"><Link to="/faq">See all questions →</Link></p>
        </div>
      </section>

      {/* ---------- Contact CTA ---------- */}
      <section className="section" aria-labelledby="cta-title">
        <div className="container">
          <div className="cta-band">
            <h2 id="cta-title">Need help choosing a doctor?</h2>
            <p>Send us a message and our (demo) support team will guide you.</p>
            <div className="row row--wrap" style={{ justifyContent: 'center' }}>
              <Button variant="dark" size="lg" to="/contact">Contact us</Button>
              <Button variant="secondary" size="lg" to="/register">Create free account</Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
