'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Columns2,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  UsersRound,
  X,
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  adminName?: string;
  onSignOut?: () => void;
}

const NAV_ITEMS = [
  { name: 'Overview', href: '/', icon: LayoutGrid },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Role applications', href: '/organizers', icon: ShieldCheck },
  { name: 'Teams', href: '/teams', icon: UsersRound },
  { name: 'Tournaments', href: '/tournaments', icon: Trophy },
  { name: 'Matches', href: '/matches', icon: Columns2 },
  { name: 'Venues', href: '/venues', icon: MapPin },
  { name: 'Community', href: '/community', icon: MessageSquare },
  { name: 'Reports', href: '/reports', icon: ShieldCheck },
  { name: 'Notifications', href: '/notifications', icon: Bell },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen = false,
  onClose,
  adminName = 'SportLK Admin',
  onSignOut,
}) => {
  const pathname = usePathname();

  const initials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'SA';

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px] z-40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-white border-r border-[#EAEDF1] flex flex-col justify-between px-4 py-6 select-none transition-transform duration-300 ease-in-out lg:static lg:h-screen lg:sticky lg:top-0 lg:translate-x-0 shrink-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto pr-0.5">
          <div className="px-3 mb-4 flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#64748B] uppercase">
              ADMINISTRATION
            </p>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                title="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname?.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onClose?.()}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-colors ${
                    isActive
                      ? 'bg-[#EAF5D4] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F4F6F8] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-[17px] h-[17px] shrink-0 ${
                      isActive ? 'text-[#0F172A]' : 'text-[#64748B]'
                    }`}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4">
          <div className="border border-[#EAEDF1] rounded-lg px-3 py-2.5 bg-white flex items-center justify-between gap-2">
            <Link href="/settings" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-[#E7F3CA] text-[#365314] font-semibold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] leading-tight truncate">
                  {adminName}
                </p>
                <p className="text-[11px] text-[#64748B] leading-tight mt-0.5 truncate">
                  Platform administrator
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className="text-[#475569] hover:text-[#0F172A] p-1.5 rounded-md hover:bg-[#F3F5F8] transition-colors shrink-0"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
