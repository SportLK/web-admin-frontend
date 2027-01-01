'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Menu } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  breadcrumbs: { label: string; href?: string }[];
  actionButton?: React.ReactNode;
  onToggleSidebar?: () => void;
  adminName?: string;
  hasUnreadAlerts?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  breadcrumbs,
  actionButton,
  onToggleSidebar,
  adminName = 'SportLK Admin',
  hasUnreadAlerts = false,
}) => {
  const [dateParts, setDateParts] = useState<{ top: string; year: string } | null>(null);

  useEffect(() => {
    const updateDate = () => {
      const now = new Date();
      const top = new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now);
      const year = String(now.getFullYear());
      setDateParts({ top, year });
    };
    updateDate();
    const timer = setInterval(updateDate, 60000);
    return () => clearInterval(timer);
  }, []);

  const initials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'SA';

  return (
    <header className="h-16 border-b border-line bg-surface px-5 sm:px-9 flex items-center justify-between sticky top-0 z-30 select-none">
      <div className="flex items-center gap-3 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 -ml-1 rounded-lg text-ink-soft hover:text-ink hover:bg-subtle transition-colors"
            title="Open navigation menu"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <nav className="flex items-center gap-2 text-xs truncate">
          <Link href="/" className="text-faint hover:text-ink-soft transition-colors">
            Workspace
          </Link>
          {breadcrumbs.map((crumb) => (
            <React.Fragment key={crumb.label}>
              <span className="text-faint">/</span>
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="text-muted hover:text-ink transition-colors truncate"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-ink font-semibold truncate">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3.5 shrink-0">
        {actionButton && <div className="hidden sm:block">{actionButton}</div>}

        {dateParts && (
          <div className="hidden md:block text-right leading-tight">
            <p className="text-[11px] font-medium text-muted">{dateParts.top}</p>
            <p className="text-[11px] text-faint">{dateParts.year}</p>
          </div>
        )}

        <ThemeToggle />

        <Link
          href="/notifications"
          className="w-9 h-9 rounded-full border border-line bg-surface hover:bg-subtle flex items-center justify-center relative text-ink-soft transition-colors"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" strokeWidth={1.8} />
          {hasUnreadAlerts && (
            <span className="w-1.5 h-1.5 rounded-full bg-danger-solid absolute top-2 right-2" />
          )}
        </Link>

        <Link
          href="/settings"
          className="w-9 h-9 rounded-full bg-accent-soft text-accent font-semibold text-xs flex items-center justify-center hover:brightness-95 transition-all"
          title="Administration settings"
        >
          {initials}
        </Link>
      </div>
    </header>
  );
};
