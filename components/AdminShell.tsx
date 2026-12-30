'use client';

import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { clearAdminSession, getAdminAccessToken, subscribeToAdminSession } from '@/lib/admin-auth';
import { hasPendingAlerts, readAlertPreferences } from '@/lib/alert-preferences';
import { signOut } from '@/lib/api';
import { platformAdminApi } from '@/services/platformAdminApi';

interface AdminShellProps {
  breadcrumbs: { label: string; href?: string }[];
  actionButton?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  breadcrumbs,
  actionButton,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const signedIn = useSyncExternalStore(
    subscribeToAdminSession,
    () => Boolean(getAdminAccessToken()),
    () => false,
  );
  const [adminName, setAdminName] = useState('SportLK Admin');
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);
  const router = useRouter();

  const loadShellContext = useCallback(async () => {
    const [me, overview] = await Promise.all([
      platformAdminApi.getMe().catch(() => null),
      platformAdminApi.getOverview().catch(() => null),
    ]);
    // The API refuses every admin call from other accounts; this only avoids
    // leaving such an account on a page of errors.
    if (me && !me.roles.includes('admin')) {
      clearAdminSession();
      return;
    }
    if (me?.displayName || me?.fullName) setAdminName(me.displayName || me.fullName || 'SportLK Admin');
    if (overview?.needsAttention) {
      setHasUnreadAlerts(hasPendingAlerts(overview.needsAttention, readAlertPreferences()));
    }
  }, []);

  useEffect(() => {
    if (!getAdminAccessToken()) {
      router.replace('/login');
      return;
    }
    const first = setTimeout(loadShellContext, 0);
    window.addEventListener('sportlk:profile-updated', loadShellContext);
    return () => {
      clearTimeout(first);
      window.removeEventListener('sportlk:profile-updated', loadShellContext);
    };
  }, [router, loadShellContext, signedIn]);

  if (!signedIn) return <div className="min-h-screen bg-[#F7F8FA]" />;

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#0F172A] font-sans">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        adminName={adminName}
        onSignOut={signOut}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          breadcrumbs={breadcrumbs}
          actionButton={actionButton}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          adminName={adminName}
          hasUnreadAlerts={hasUnreadAlerts}
        />
        <main className="px-5 py-7 sm:px-9 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
