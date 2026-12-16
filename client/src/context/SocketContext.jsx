import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

  // Load notifications from REST API
  const fetchNotifications = useCallback(async () => {
    const currentToken = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!currentToken) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setLoading(true);
      const [listRes, countRes] = await Promise.all([
        api.get('/notifications?limit=25'),
        api.get('/notifications/unread-count'),
      ]);

      setNotifications(listRes.data.notifications || []);
      setUnreadCount(countRes.data.unreadCount || 0);
    } catch (err) {
      console.warn('⚠️ [SocketContext] Unable to fetch notifications:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Mark single notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true, readAt: new Date() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('❌ [SocketContext] Failed to mark as read:', err.message);
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date() }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('❌ [SocketContext] Failed to mark all as read:', err.message);
    }
  }, []);

  // Manage socket connection lifecycle
  useEffect(() => {
    const currentToken = localStorage.getItem('accessToken') || localStorage.getItem('token');

    if (!currentToken) {
      disconnectSocket();
      setSocket(null);
      setIsConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    // Connect socket
    const s = connectSocket(currentToken);
    setSocket(s);

    if (!s) return;

    // Fetch initial notifications via REST API
    fetchNotifications();

    // Event listeners
    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onConnectError = (err) => {
      console.warn('⚠️ [Socket.IO] Connection error:', err.message);
      setIsConnected(false);
    };

    // Realtime notification listeners
    const onNewNotification = (data) => {
      const newNotif = data.notification;
      if (!newNotif) return;

      setNotifications((prev) => {
        // Prevent duplicate addition
        if (prev.some((n) => n._id === newNotif._id)) return prev;
        return [newNotif, ...prev];
      });

      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      } else {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const onNotificationRead = (data) => {
      if (data.notificationId) {
        setNotifications((prev) =>
          prev.map((n) =>
            n._id === data.notificationId ? { ...n, isRead: true, readAt: new Date() } : n
          )
        );
      }
      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    };

    const onAllRead = () => {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date() }))
      );
      setUnreadCount(0);
    };

    const onCountUpdate = (data) => {
      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);
    s.on('notification:new', onNewNotification);
    s.on('notification:read', onNotificationRead);
    s.on('notification:all_read', onAllRead);
    s.on('notification:count', onCountUpdate);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
      s.off('notification:new', onNewNotification);
      s.off('notification:read', onNotificationRead);
      s.off('notification:all_read', onAllRead);
      s.off('notification:count', onCountUpdate);
    };
  }, [token, fetchNotifications]);

  const value = {
    socket,
    isConnected,
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketContext;

