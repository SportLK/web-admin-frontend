'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { clearAdminSession, getAdminAccessToken } from '@/lib/admin-auth';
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
  const [ready, setReady] = useState(false);
  const [adminName, setAdminName] = useState('SportLK Admin');
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);
  const router = useRouter();

  const loadShellContext = useCallback(async () => {
    try {
      const [me, overview] = await Promise.all([
        platformAdminApi.getMe().catch(() => null),
        platformAdminApi.getOverview().catch(() => null),
      ]);
      if (me?.displayName || me?.fullName) {
        setAdminName(me.displayName || me.fullName);
      }
      if (overview?.needsAttention) {
        const pending =
          (overview.needsAttention.pendingApplications || 0) +
          (overview.needsAttention.openReports || 0);
        setHasUnreadAlerts(pending > 0);
      }
    } catch {
      // Non-blocking context sync
    }
  }, []);

  useEffect(() => {
    const redirectToLogin = () => router.replace('/login');
    if (!getAdminAccessToken()) {
      redirectToLogin();
    } else {
      setReady(true);
      loadShellContext();
    }
    const handleProfileUpdated = () => loadShellContext();
    window.addEventListener('sportlk:auth-expired', redirectToLogin);
    window.addEventListener('sportlk:profile-updated', handleProfileUpdated);
    return () => {
      window.removeEventListener('sportlk:auth-expired', redirectToLogin);
      window.removeEventListener('sportlk:profile-updated', handleProfileUpdated);
    };
  }, [router, loadShellContext]);

  const handleSignOut = async () => {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getAdminAccessToken()}` },
      });
    } catch {
      // local logout completes regardless
    }
    clearAdminSession();
    router.replace('/login');
  };

  if (!ready) return <div className="min-h-screen bg-[#F7F8FA]" />;

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#0F172A] font-sans">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        adminName={adminName}
        onSignOut={handleSignOut}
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
