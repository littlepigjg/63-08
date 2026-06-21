import { useState, useRef, useEffect } from 'react';
import { Bell, Check, Trash2, Plus, Pencil, Settings } from 'lucide-react';
import { useNotificationStore } from '@/stores/notificationStore';
import { useAppStore } from '@/stores/appStore';
import type { ConfigNotification } from '../../shared/types';

interface NotificationCenterProps {
  onNavigateToConfig: (projectId: string, envName: string, key: string) => void;
}

export default function NotificationCenter({ onNavigateToConfig }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotifications, loadNotifications } = useNotificationStore();
  const { projects } = useAppStore();

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notification: ConfigNotification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
    setIsOpen(false);
    onNavigateToConfig(notification.projectId, notification.environment, notification.key);
  };

  const getChangeTypeIcon = (changeType: ConfigNotification['changeType']) => {
    switch (changeType) {
      case 'add':
        return <Plus className="w-3.5 h-3.5 text-emerald-400" />;
      case 'update':
        return <Pencil className="w-3.5 h-3.5 text-blue-400" />;
      case 'delete':
        return <Trash2 className="w-3.5 h-3.5 text-rose-400" />;
    }
  };

  const getChangeTypeLabel = (changeType: ConfigNotification['changeType']) => {
    switch (changeType) {
      case 'add':
        return '新增';
      case 'update':
        return '更新';
      case 'delete':
        return '删除';
    }
  };

  const getChangeTypeBadgeClass = (changeType: ConfigNotification['changeType']) => {
    switch (changeType) {
      case 'add':
        return 'bg-emerald-500/15 text-emerald-400';
      case 'update':
        return 'bg-blue-500/15 text-blue-400';
      case 'delete':
        return 'bg-rose-500/15 text-rose-400';
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  const getProjectName = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    return project?.name || projectId;
  };

  const envLabel = (env: string) => {
    const labels: Record<string, string> = {
      development: '开发',
      testing: '测试',
      production: '生产',
    };
    return labels[env] || env;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-[#334155] transition-colors text-[#94A3B8] hover:text-[#F1F5F9]"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-xs font-medium rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-[380px] bg-[#1E293B] border border-[#334155] rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#334155]">
            <h3 className="text-sm font-medium text-[#F1F5F9]">通知中心</h3>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-[#64748B] hover:text-emerald-400 rounded transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  全部已读
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearNotifications}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-[#64748B] hover:text-rose-400 rounded transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  清空
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#64748B]">
                <Settings className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm">暂无通知</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`px-4 py-3 border-b border-[#334155]/50 cursor-pointer transition-colors ${
                    notification.read ? 'opacity-60 hover:bg-[#334155]/30' : 'bg-[#334155]/20 hover:bg-[#334155]/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {!notification.read && (
                        <span className="inline-block w-2 h-2 bg-emerald-400 rounded-full mr-2" />
                      )}
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${getChangeTypeBadgeClass(notification.changeType)}`}>
                        {getChangeTypeIcon(notification.changeType)}
                        {getChangeTypeLabel(notification.changeType)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-sm text-emerald-400 truncate">{notification.key}</span>
                        <span className="text-xs text-[#64748B] flex-shrink-0 ml-2">{formatTime(notification.timestamp)}</span>
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        <span className="text-[#64748B]">{getProjectName(notification.projectId)}</span>
                        <span className="mx-1">·</span>
                        <span className="text-[#64748B]">{envLabel(notification.environment)}环境</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
