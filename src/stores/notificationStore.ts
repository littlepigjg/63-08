import { create } from 'zustand';
import type { ConfigNotification, SSEConfigChangeEvent } from '../../shared/types';

const STORAGE_KEY = 'config_notifications';
const MAX_NOTIFICATIONS = 100;

interface NotificationState {
  notifications: ConfigNotification[];
  unreadCount: number;

  loadNotifications: () => void;
  addNotification: (event: SSEConfigChangeEvent, projectName: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
  getUnreadCount: () => number;
}

function loadFromStorage(): ConfigNotification[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch {
    console.error('Failed to load notifications from localStorage');
  }
  return [];
}

function saveToStorage(notifications: ConfigNotification[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  } catch {
    console.error('Failed to save notifications to localStorage');
  }
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,

  loadNotifications: () => {
    const notifications = loadFromStorage();
    const unreadCount = notifications.filter((n) => !n.read).length;
    set({ notifications, unreadCount });
  },

  addNotification: (event: SSEConfigChangeEvent, projectName: string) => {
    const { notifications } = get();

    const notification: ConfigNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      changeType: event.changeType,
      projectId: event.project,
      projectName,
      environment: event.environment,
      key: event.key,
      timestamp: event.timestamp,
      read: false,
    };

    const isDuplicate = notifications.some(
      (n) =>
        n.projectId === event.project &&
        n.environment === event.environment &&
        n.key === event.key &&
        n.changeType === event.changeType &&
        n.timestamp === event.timestamp,
    );

    if (isDuplicate) return;

    const updatedNotifications = [notification, ...notifications].slice(0, MAX_NOTIFICATIONS);
    const unreadCount = updatedNotifications.filter((n) => !n.read).length;

    saveToStorage(updatedNotifications);
    set({ notifications: updatedNotifications, unreadCount });
  },

  markAsRead: (id: string) => {
    const { notifications } = get();
    const updatedNotifications = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n,
    );
    const unreadCount = updatedNotifications.filter((n) => !n.read).length;

    saveToStorage(updatedNotifications);
    set({ notifications: updatedNotifications, unreadCount });
  },

  markAllAsRead: () => {
    const { notifications } = get();
    const updatedNotifications = notifications.map((n) => ({ ...n, read: true }));

    saveToStorage(updatedNotifications);
    set({ notifications: updatedNotifications, unreadCount: 0 });
  },

  clearNotifications: () => {
    saveToStorage([]);
    set({ notifications: [], unreadCount: 0 });
  },

  removeNotification: (id: string) => {
    const { notifications } = get();
    const updatedNotifications = notifications.filter((n) => n.id !== id);
    const unreadCount = updatedNotifications.filter((n) => !n.read).length;

    saveToStorage(updatedNotifications);
    set({ notifications: updatedNotifications, unreadCount });
  },

  getUnreadCount: () => {
    return get().unreadCount;
  },
}));
