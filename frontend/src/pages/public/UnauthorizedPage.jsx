import { useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth, useDocumentTitle } from '../../hooks/index.js';
import { Button } from '../../components/ui/index.js';

export default function UnauthorizedPage() {
  useDocumentTitle('Access denied');
  const { state } = useLocation();
  const { isAuthenticated, homePath, role } = useAuth();
  return (
    <section className="error-page">
      <div>
        <div className="state__icon" style={{ margin: '0 auto var(--space-4)', background: 'var(--color-danger-bg)', color: 'var(--color-danger)' }}><ShieldAlert aria-hidden="true" /></div>
        <p className="error-page__code">403</p>
        <h1>You don't have access to this page</h1>
        <p className="text-muted">
          {state?.from ? <>The page <code>{state.from}</code> is not available for </> : 'This page is not available for '}
          {role ? <>the <strong>{role}</strong> role.</> : 'your account.'}
        </p>
        <div className="row row--wrap" style={{ justifyContent: 'center' }}>
          {isAuthenticated ? <Button to={homePath}>Go to my dashboard</Button> : <Button to="/login">Log in</Button>}
          <Button variant="secondary" to="/">Home page</Button>
        </div>
      </div>
    </section>
  );
}
