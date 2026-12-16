import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Bell, CheckCheck, Trash2, Check, BellOff } from 'lucide-react';
import { useNotifications, useToast } from '../../hooks/index.js';
import { markNotificationRead, markAllNotificationsRead, deleteNotification } from '../../features/notifications/notificationsSlice.js';
import { relativeTime, formatDate } from '../../utils/format.js';
import { PageHeader, Card, Button, Tabs, EmptyState, SkeletonTable, IconButton, Badge } from '../../components/ui/index.js';
import { NOTIF_ICONS } from '../../components/layout/DashboardLayout.jsx';

const TYPE_LABELS = {
  appointment: 'Appointments', reminder: 'Reminders', cancellation: 'Cancellations', reschedule: 'Rescheduling',
  doctor: 'Doctor updates', system: 'System', announcement: 'Announcements', support: 'Support', review: 'Reviews',
};

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { notifications, unread, loading } = useNotifications();
  const [tab, setTab] = useState('all');
  const [type, setType] = useState('');

  const types = useMemo(() => [...new Set(notifications.map((n) => n.type))], [notifications]);
  const visible = notifications.filter((n) => (tab === 'unread' ? !n.read : true) && (!type || n.type === type));

  const markAll = async () => {
    await dispatch(markAllNotificationsRead());
    toast.success('All notifications marked as read');
  };
  const remove = async (id) => {
    await dispatch(deleteNotification(id));
    toast.info('Notification deleted');
  };

  return (
    <>
      <PageHeader title="Notifications" description={`${unread} unread · ${notifications.length} total`}
        actions={<Button variant="secondary" icon={CheckCheck} onClick={markAll} disabled={!unread}>Mark all as read</Button>} />
      <div className="row row--between row--wrap">
        <Tabs tabs={[{ id: 'all', label: 'All', count: notifications.length }, { id: 'unread', label: 'Unread', count: unread }]} active={tab} onChange={setTab} label="Notification filter" />
        <div className="field" style={{ minWidth: 200 }}>
          <label htmlFor="n-type" className="sr-only">Type</label>
          <select id="n-type" className="select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {types.map((t) => <option key={t} value={t}>{TYPE_LABELS[t] || t}</option>)}
          </select>
        </div>
      </div>
      {loading && !notifications.length ? <SkeletonTable /> : visible.length === 0 ? (
        <Card><EmptyState icon={tab === 'unread' ? BellOff : Bell} title={tab === 'unread' ? 'No unread notifications' : 'No notifications'} message="You are all caught up." /></Card>
      ) : (
        <Card>
          <ul className="notif-list">
            {visible.map((n) => {
              const Icon = NOTIF_ICONS[n.type] || Bell;
              return (
                <li key={n.id} className={`notif ${n.read ? '' : 'notif--unread'}`}>
                  <span className="notif__icon"><Icon aria-hidden="true" /></span>
                  <div className="notif__body">
                    <strong>{n.title} {!n.read && <Badge tone="info">New</Badge>}</strong>
                    <p>{n.message}</p>
                    <span className="notif__time" title={formatDate(n.createdAt)}>{TYPE_LABELS[n.type] || n.type} · {relativeTime(n.createdAt)}</span>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    {!n.read && <IconButton icon={Check} label="Mark as read" size="sm" onClick={() => dispatch(markNotificationRead(n.id))} />}
                    <IconButton icon={Trash2} label="Delete notification" size="sm" onClick={() => remove(n.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
