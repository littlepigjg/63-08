import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import NotificationCenter from './NotificationCenter';
import { useAppStore } from '@/stores/appStore';
import { useEffect } from 'react';
import { useNotificationStore } from '@/stores/notificationStore';
import { useSSE } from '@/hooks';

export default function Layout() {
  const { sidebarCollapsed, projects, fetchProjects } = useAppStore();
  const { addNotification, loadNotifications } = useNotificationStore();
  const navigate = useNavigate();

  useEffect(() => {
    loadNotifications();
    fetchProjects();
  }, [loadNotifications, fetchProjects]);

  useSSE({
    enabled: true,
    filter: { eventTypes: ['config_changed'] },
    onConfigChanged: (event) => {
      const project = projects.find((p) => p.id === event.project);
      const projectName = project?.name || event.project;
      addNotification(event, projectName);
    },
  });

  const handleNavigateToConfig = (projectId: string, envName: string, key: string) => {
    navigate('/configs', {
      state: { projectId, envName, highlightKey: key },
    });
  };

  return (
    <div className="min-h-screen bg-[#0F172A]">
      <Sidebar />
      <main
        className={`transition-all duration-200 ${
          sidebarCollapsed ? 'ml-16' : 'ml-56'
        }`}
      >
        <header className="sticky top-0 z-30 bg-[#0F172A]/80 backdrop-blur-sm border-b border-[#334155]/50">
          <div className="flex items-center justify-between px-6 py-3 max-w-[1600px] mx-auto">
            <div className="flex-1" />
            <div className="flex items-center gap-2">
              <NotificationCenter onNavigateToConfig={handleNavigateToConfig} />
            </div>
          </div>
        </header>
        <div className="p-6 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
