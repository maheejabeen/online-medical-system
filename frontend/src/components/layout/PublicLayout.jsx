// Template: public website (navbar + page + footer)
import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X, Siren, LayoutDashboard, Mail, Phone, MapPin } from 'lucide-react';
import { Logo, ThemeToggle } from '../common/Common.jsx';
import { Button } from '../ui/index.js';
import { useAuth } from '../../hooks/index.js';
import { PUBLIC_LINKS } from './navConfig.js';

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, homePath } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]); // close menu after navigation

  const links = (
    <ul className="nav-links">
      {PUBLIC_LINKS.map((link) => (
        <li key={link.to}><NavLink to={link.to} end={link.end} className="nav-link">{link.label}</NavLink></li>
      ))}
    </ul>
  );

  return (
    <header className="site-header glass">
      <div className="container site-header__inner">
        <Logo />
        <nav aria-label="Main" className="nav-links--desktop">{links}</nav>
        <div className="site-header__actions">
          <ThemeToggle />
          {isAuthenticated ? (
            <Button size="sm" to={homePath} icon={LayoutDashboard}>Dashboard</Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" to="/login" className="btn--hide-sm">Log in</Button>
              <Button size="sm" to="/register" className="btn--hide-xs">Get started</Button>
            </>
          )}
          <button type="button" className="btn btn--ghost btn--icon menu-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile">
          {links}
          {!isAuthenticated && (
            <div className="stack-sm mt-4">
              <Button variant="secondary" block to="/login">Log in</Button>
              <Button block to="/register">Get started</Button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p className="footer-disclaimer mt-4">
              An academic demonstration project. All doctors, patients and medical data are fictional.
              This website does not provide medical advice, diagnosis, treatment or emergency services.
            </p>
          </div>
          <nav aria-label="Platform">
            <h4>Platform</h4>
            <ul className="footer-links">
              <li><Link to="/doctors">Find doctors</Link></li>
              <li><Link to="/specialties">Specialties</Link></li>
              <li><Link to="/register">Create account</Link></li>
              <li><Link to="/login">Log in</Link></li>
            </ul>
          </nav>
          <nav aria-label="Company">
            <h4>Company</h4>
            <ul className="footer-links">
              <li><Link to="/about">About us</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
              <li><Link to="/privacy">Privacy policy</Link></li>
              <li><Link to="/terms">Terms &amp; conditions</Link></li>
            </ul>
          </nav>
          <address style={{ fontStyle: 'normal' }}>
            <h4>Contact (demo)</h4>
            <ul className="footer-links">
              <li className="row" style={{ gap: 8 }}><Mail size={16} aria-hidden="true" /> support@oms-demo.example</li>
              <li className="row" style={{ gap: 8 }}><Phone size={16} aria-hidden="true" /> +91 00000 00000</li>
              <li className="row" style={{ gap: 8 }}><MapPin size={16} aria-hidden="true" /> KL University campus (demo)</li>
            </ul>
          </address>
        </div>
        <div className="footer-bottom">
          <span>© {year} Online Medical System · Frontend Development academic project</span>
          <span className="row" style={{ gap: 6 }}><Siren size={14} aria-hidden="true" /> In an emergency, call your local emergency number (112 in India).</span>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  return (
    <div className="public-shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="demo-banner" role="note">
        Demonstration project with fictional data — not for real medical use. In an emergency call <strong>112</strong>.
      </div>
      <PublicNavbar />
      <main id="main" className="public-main" tabIndex={-1}>
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
