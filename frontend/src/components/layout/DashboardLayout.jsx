// Template shared by the Patient, Doctor and Admin portals.
// The role decides the sidebar links; the rest of the layout is the same.
import { useEffect, useState, Suspense } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Menu, Bell, LogOut, User, Settings, ChevronDown, CheckCheck, Globe, Calendar, XCircle, Megaphone, LifeBuoy, Star, Info } from 'lucide-react';
import { Logo, ThemeToggle, SearchInput } from '../common/Common.jsx';
import { ErrorBoundary } from '../common/ErrorBoundary.jsx';
import { Avatar, Badge, DropdownMenu, PageLoader } from '../ui/index.js';
import { useAuth, useNotifications, useToast, useTheme } from '../../hooks/index.js';
import { markNotificationRead, markAllNotificationsRead } from '../../features/notifications/notificationsSlice.js';
import { NAV, SEARCH_TARGET } from './navConfig.js';
import { relativeTime } from '../../utils/format.js';

export const NOTIF_ICONS = { appointment: Calendar, reminder: Bell, cancellation: XCircle, reschedule: Calendar, announcement: Megaphone, support: LifeBuoy, review: Star, doctor: User, system: Info };

function Sidebar({ role, open, onClose, badges }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };
  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label={`${role} navigation`}>
        <div className="sidebar__brand"><Logo to={`/${role}/dashboard`} /></div>
        <div className="sidebar__role"><Badge tone="default" className="capitalize">{role} portal</Badge></div>
        <nav className="sidebar__nav">
          {NAV[role].map((section) => (
            <div key={section.group}>
              <p className="sidebar__group">{section.group}</p>
              <ul className="sidebar__links">
                {section.items.map(({ to, label, icon: Icon, badgeKey }) => (
                  <li key={to}>
                    <NavLink to={to} className="side-link" onClick={onClose}>
                      <Icon aria-hidden="true" />
                      {label}
                      {badgeKey && badges[badgeKey] > 0 && <span className="badge badge--danger side-link__badge" aria-label={`${badges[badgeKey]} new`}>{badges[badgeKey]}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="sidebar__footer">
          <div className="row mb-4">
            <Avatar name={user?.name} size={38} />
            <div className="flex-1" style={{ lineHeight: 1.25 }}>
              <strong className="truncate" style={{ display: 'block', fontSize: 'var(--fs-sm)', color: 'var(--color-text-heading)' }}>{user?.name}</strong>
              <span className="text-xs text-muted truncate" style={{ display: 'block' }}>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="btn btn--secondary btn--block btn--sm" onClick={handleLogout}><LogOut aria-hidden="true" /> Log out</button>
        </div>
      </aside>
    </>
  );
}

function NotificationBell({ role }) {
  const dispatch = useDispatch();
  const { notifications, unread } = useNotifications();
  const latest = notifications.slice(0, 6);
  return (
    <DropdownMenu
      label="Notifications"
      menuClassName="notif-dropdown"
      trigger={({ toggle, ...aria }) => (
        <button type="button" className="btn btn--ghost btn--icon topbar__icon-btn" onClick={toggle} aria-label={`Notifications, ${unread} unread`} {...aria}>
          <Bell aria-hidden="true" />
          {unread > 0 && <span className="count-badge" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="notif-dropdown__head">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={() => dispatch(markAllNotificationsRead())}><CheckCheck aria-hidden="true" /> Mark all read</button>}
          </div>
          {latest.length === 0 ? <p className="text-sm text-muted" style={{ padding: 16 }}>You are all caught up.</p> : (
            <ul className="notif-list" style={{ padding: 8 }}>
              {latest.map((n) => {
                const Icon = NOTIF_ICONS[n.type] || Info;
                return (
                  <li key={n.id} className={`notif ${n.read ? '' : 'notif--unread'}`}>
                    <span className="notif__icon"><Icon aria-hidden="true" /></span>
                    <button type="button" className="notif__body" style={{ background: 'none', border: 0, textAlign: 'left', cursor: 'pointer', padding: 0 }} onClick={() => dispatch(markNotificationRead(n.id))}>
                      <strong>{n.title}</strong>
                      <p>{n.message}</p>
                      <span className="notif__time">{relativeTime(n.createdAt)}</span>
                    </button>
                    {!n.read && <span className="dot" aria-label="Unread" />}
                  </li>
                );
              })}
            </ul>
          )}
          <div style={{ padding: 8, borderTop: '1px solid var(--color-border)' }}>
            <Link to={`/${role}/notifications`} className="dropdown__item" onClick={close} style={{ justifyContent: 'center' }}>View all notifications</Link>
          </div>
        </>
      )}
    </DropdownMenu>
  );
}

function Topbar({ role, onMenu }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const target = SEARCH_TARGET[role];

  const onSearch = (event) => {
    event.preventDefault();
    navigate(`${target.path}?search=${encodeURIComponent(query.trim())}`);
  };
  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar glass">
      <button type="button" className="btn btn--ghost btn--icon menu-toggle" onClick={onMenu} aria-label="Open navigation menu"><Menu /></button>
      <form className="topbar__search" onSubmit={onSearch}>
        <SearchInput value={query} onChange={setQuery} placeholder={target.placeholder} label={target.placeholder} />
      </form>
      <div className="topbar__actions">
        <Link to="/" className="btn btn--ghost btn--icon hide-mobile" aria-label="Public website" title="Public website"><Globe aria-hidden="true" /></Link>
        <ThemeToggle />
        <NotificationBell role={role} />
        <DropdownMenu
          label="Account"
          trigger={({ toggle, ...aria }) => (
            <button type="button" className="profile-btn" onClick={toggle} {...aria} aria-label="Account menu">
              <Avatar name={user?.name} size={34} />
              <span className="profile-btn__text"><strong>{user?.name?.split(' ').slice(0, 2).join(' ')}</strong><small>{role}</small></span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <>
              <Link to={`/${role}/profile`} className="dropdown__item" role="menuitem" onClick={close}><User /> My profile</Link>
              <Link to={`/${role}/settings`} className="dropdown__item" role="menuitem" onClick={close}><Settings /> Settings</Link>
              <button type="button" className="dropdown__item dropdown__item--danger" role="menuitem" onClick={handleLogout}><LogOut /> Log out</button>
            </>
          )}
        </DropdownMenu>
      </div>
    </header>
  );
}

export function DashboardLayout({ role }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { preferences } = useTheme();
  const unread = useSelector((s) => s.notifications.unread);
  const appointments = useSelector((s) => s.appointments.items);
  const pendingApprovals = useSelector((s) => s.admin.dashboard?.pendingApprovals || 0);
  const pending = appointments.filter((a) => a.status === 'pending').length;

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  return (
    <div className="dash">
      <a href="#dash-main" className="skip-link">Skip to content</a>
      <Sidebar role={role} open={menuOpen} onClose={() => setMenuOpen(false)} badges={{ unread, pending, pendingApprovals }} />
      <div className="dash__main">
        <Topbar role={role} onMenu={() => setMenuOpen(true)} />
        <main id="dash-main" className={`dash__content ${preferences.compactTables ? 'compact' : ''}`} tabIndex={-1}>
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        <footer className="dash__footer">
          Demonstration environment · fictional data · not for real medical use. Emergency: call 112.
        </footer>
      </div>
    </div>
  );
}
