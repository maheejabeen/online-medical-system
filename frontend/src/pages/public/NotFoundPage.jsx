import { Compass } from 'lucide-react';
import { useAuth, useDocumentTitle } from '../../hooks/index.js';
import { Button } from '../../components/ui/index.js';

export default function NotFoundPage({ inPortal = false }) {
  useDocumentTitle('Page not found');
  const { isAuthenticated, homePath } = useAuth();
  return (
    <section className="error-page" style={inPortal ? { minHeight: '50vh' } : undefined}>
      <div>
        <div className="state__icon" style={{ margin: '0 auto var(--space-4)' }}><Compass aria-hidden="true" /></div>
        <p className="error-page__code">404</p>
        <h1>Page not found</h1>
        <p className="text-muted">The page you are looking for does not exist or has moved.</p>
        <div className="row row--wrap" style={{ justifyContent: 'center' }}>
          <Button to={isAuthenticated ? homePath : '/'}>{isAuthenticated ? 'Back to dashboard' : 'Go home'}</Button>
          <Button variant="secondary" to="/doctors">Find doctors</Button>
        </div>
      </div>
    </section>
  );
}
