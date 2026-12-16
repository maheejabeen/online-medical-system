// Route guards. NOTE: these only hide pages in the browser.
// The backend checks the token and role again on every request.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { useAuth } from '../hooks/index.js';
import { PageLoader, Button } from '../components/ui/index.js';

// Requires login. Remembers the page so we can return after login.
export function ProtectedRoute({ children }) {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === 'checking') return <PageLoader label="Checking your session…" />;
  if (status === 'offline') {
    return (
      <div className="state state--error" style={{ minHeight: '80vh' }} role="alert">
        <div className="state__icon"><WifiOff aria-hidden="true" /></div>
        <h3>Cannot reach the server</h3>
        <p>Please make sure the backend is running (npm run dev inside /backend), then try again.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return children ?? <Outlet />;
}

// Requires one of the given roles; other roles see the Unauthorized page.
export function RoleRoute({ allow, children }) {
  const { role } = useAuth();
  const location = useLocation();
  if (!allow.includes(role)) {
    return <Navigate to="/unauthorized" replace state={{ from: location.pathname, role }} />;
  }
  return children ?? <Outlet />;
}

// For login/register pages: logged-in users go to their dashboard.
export function GuestRoute({ children }) {
  const { status, homePath, role } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <PageLoader />;
  if (status === 'authenticated') {
    // go back to the page that asked for login, if this role may open it
    const from = location.state?.from;
    return <Navigate to={from && from.startsWith(`/${role}`) ? from : homePath} replace />;
  }
  return children ?? <Outlet />;
}
