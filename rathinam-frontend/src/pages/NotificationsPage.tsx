import React, { useEffect, useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { PageHeader } from '../components/common/PageHeader';
import { SegmentedControl } from '../components/common/SegmentedControl';
import { EmptyState } from '../components/common/EmptyState';
import { humanize, formatDateTime } from '../utils/format';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { notificationApi } from '../api/notificationApi';
import { Notification } from '../types';
import { Bell, CheckCheck, Circle } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filterUnread, setFilterUnread] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = filterUnread
        ? await notificationApi.getUnreadNotifications(0, 50)
        : await notificationApi.getNotifications(0, 50);
      setNotifications(res.content);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filterUnread]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      fetchNotifications();
    } catch (err: any) {
      setError(err.message || 'Failed to mark notification read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      fetchNotifications();
    } catch (err: any) {
      setError(err.message || 'Failed to mark all notifications read');
    }
  };

  return (
    <AppLayout title="Notifications">
      <PageHeader
        title="Notifications"
        description="Role confirmations, points awarded and club announcements."
        actions={
          <Button variant="secondary" onClick={handleMarkAllAsRead}>
            <CheckCheck size={16} aria-hidden="true" /> Mark all as read
          </Button>
        }
      />

      <div style={{ marginBottom: 20 }}>
        <SegmentedControl
          label="Filter notifications"
          value={filterUnread ? 'unread' : 'all'}
          onChange={(v) => setFilterUnread(v === 'unread')}
          options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]}
        />
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="notice-list">
          {notifications.map((n) => (
            <article key={n.id} className={`notice ${n.read ? '' : 'is-unread'}`}>
              <div className="notice-mark" aria-hidden="true">
                {n.read ? <Bell size={18} /> : <Circle size={12} fill="currentColor" />}
              </div>
              <div className="notice-body">
                <div className="notice-title">
                  <h3>{n.title}</h3>
                  {n.type && <Badge variant="default">{humanize(n.type)}</Badge>}
                  {!n.read && <span className="sr-only">Unread</span>}
                </div>
                <p>{n.message}</p>
                <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
              </div>
              {!n.read && (
                <Button variant="secondary" onClick={() => handleMarkAsRead(n.id)}>
                  Mark as read
                </Button>
              )}
            </article>
          ))}

          {notifications.length === 0 && (
            <EmptyState title={filterUnread ? "You're all caught up" : 'No notifications yet'}>
              {filterUnread ? 'There is nothing unread.' : 'Updates about meetings and points will show up here.'}
            </EmptyState>
          )}
        </div>
      )}
    </AppLayout>
  );
};
