import { Link } from 'react-router-dom';
import { CalendarCheck, ShieldCheck, Video, ArrowLeft } from 'lucide-react';
import { Logo, ThemeToggle } from '../../components/common/Common.jsx';
import { useDocumentTitle } from '../../hooks/index.js';

// Two-column layout used by login, register and password pages
export function AuthLayout({ title, subtitle, children }) {
  useDocumentTitle(title);
  return (
    <div className="auth">
      <aside className="auth__aside" aria-label="About the platform">
        <Logo />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>Your health, organised in one calm place.</h2>
          <ul>
            <li><CalendarCheck aria-hidden="true" /> Book verified doctors in minutes</li>
            <li><Video aria-hidden="true" /> In-person, video or phone consultations</li>
            <li><ShieldCheck aria-hidden="true" /> Role-based privacy for every user</li>
          </ul>
        </div>
        <p className="text-xs" style={{ position: 'relative', zIndex: 1 }}>Demonstration project — fictional data only. Not for medical emergencies (call 112).</p>
      </aside>
      <main className="auth__main" id="main">
        <div className="auth__card">
          <div className="row row--between mb-6">
            <Link to="/" className="btn btn--ghost btn--sm"><ArrowLeft aria-hidden="true" /> Home</Link>
            <ThemeToggle />
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="auth__sub">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
