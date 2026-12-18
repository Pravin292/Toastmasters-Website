import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';

export const NotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const navigate = useNavigate();

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(res.unreadCount);
    } catch (err) {
      // Quiet fail if unauthorized/loading
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      onClick={() => navigate('/notifications')}
      style={{
        position: 'relative',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 38,
        height: 38,
        borderRadius: '50%',
        background: 'rgba(0, 65, 101, 0.06)',
        border: '1px solid rgba(0, 65, 101, 0.09)'
      }}
    >
      <Bell size={18} color="var(--st-text-3)" />
      {unreadCount > 0 && (
        <span style={{
          position: 'absolute',
          top: -2,
          right: -2,
          background: 'var(--st-danger)',
          color: '#FFF',
          fontSize: 'var(--fs-2xs)',
          fontWeight: 700,
          borderRadius: '50%',
          width: 18,
          height: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </div>
  );
};
