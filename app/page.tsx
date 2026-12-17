'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/AdminShell';
import {
  PlatformOverviewResponse,
  platformAdminApi,
} from '@/services/platformAdminApi';
import { Columns2, ShieldCheck, Trophy, Users } from 'lucide-react';

export default function OverviewPage() {
  const [overview, setOverview] = useState<PlatformOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const data = await platformAdminApi.getOverview();
      setOverview(data);
    } catch {
      // Keep last known state if request transiently fails
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    const interval = setInterval(loadOverview, 15000);
    return () => clearInterval(interval);
  }, [loadOverview]);

  const daily = overview?.dailyActivity || [];
  const maxBar = Math.max(
    1,
    ...daily.flatMap((d) => [d.players || 0, d.teams || 0]),
  );

  const dateRangeLabel = (() => {
    if (daily.length >= 2) {
      const start = new Date(`${daily[0].date}T00:00:00`);
      const end = new Date(`${daily[daily.length - 1].date}T00:00:00`);
      const startFmt = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const endFmt = end.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return `${startFmt} – ${endFmt}`;
    }
    return new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  })();

  const formatPct = (pct?: number) => {
    const val = Number(pct ?? 0);
    const sign = val >= 0 ? '+' : '';
    return `${sign}${val.toFixed(1)}%`;
  };

  const pendingApps = overview?.needsAttention?.pendingApplications ?? 0;
  const openReports = overview?.needsAttention?.openReports ?? 0;
  const liveOrScheduledMatches = overview?.needsAttention?.liveOrAwaitingMatches ?? 0;

  return (
    <AdminShell breadcrumbs={[{ label: 'Overview' }]}>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Platform overview
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Here&apos;s what&apos;s happening across SportLK today.
          </p>
        </div>
        <div className="inline-flex items-center px-3.5 py-2 rounded-lg border border-[#E2E6EC] bg-white text-xs font-semibold text-[#1E293B] self-start sm:self-auto">
          {dateRangeLabel}
        </div>
      </div>

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Featured Dark Card */}
        <div className="rounded-xl bg-[#111A2B] p-5 text-white flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#94A3B8]">Total users</span>
            <Users className="w-4 h-4 text-[#475569]" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight my-2">
            {loading && !overview ? '—' : (overview?.users?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-[#94A3B8]">
            <span className="font-semibold text-[#84CC16]">
              {formatPct(overview?.growth?.usersPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 2: Active teams */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Active teams</span>
            <ShieldCheck className="w-4 h-4 text-[#334155]" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-[#0F172A] my-2">
            {loading && !overview ? '—' : (overview?.teams?.activeTotal ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-[#64748B]">
            <span className="font-semibold text-[#4D7C0F]">
              {formatPct(overview?.growth?.teamsPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 3: Active tournaments */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Active tournaments</span>
            <Trophy className="w-4 h-4 text-[#334155]" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-[#0F172A] my-2">
            {loading && !overview
              ? '—'
              : (overview?.tournaments?.active ?? overview?.tournaments?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-[#64748B]">
            <span className="font-semibold text-[#4D7C0F]">
              {formatPct(overview?.growth?.tournamentsPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 4: Matches played */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Matches played</span>
            <Columns2 className="w-4 h-4 text-[#334155]" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-[#0F172A] my-2">
            {loading && !overview ? '—' : (overview?.matches?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-[#64748B]">
            <span className="font-semibold text-[#4D7C0F]">
              {formatPct(overview?.growth?.matchesPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>
      </div>

      {/* Bottom 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Community Activity Chart */}
        <div className="lg:col-span-2 rounded-xl border border-[#EAEDF1] bg-white p-6 flex flex-col justify-between min-h-[340px]">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Community activity</h2>
              <p className="text-xs text-[#64748B] mt-1">
                Participation over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-5 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#B5D96D]" />
                Players
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#111A2B]" />
                Teams
              </span>
            </div>
          </div>

          <div className="mt-8 pt-4">
            <div className="h-52 flex items-end justify-between gap-3 sm:gap-5 px-2">
              {(daily.length > 0
                ? daily
                : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => ({
                    date: d,
                    day: d,
                    players: 0,
                    teams: 0,
                  }))
              ).map((entry) => {
                const playerHeight = entry.players > 0 ? Math.max(14, Math.round((entry.players / maxBar) * 176)) : 8;
                const teamHeight = entry.teams > 0 ? Math.max(14, Math.round((entry.teams / maxBar) * 176)) : 8;
                return (
                  <div
                    key={entry.date}
                    className="flex-1 flex flex-col items-center gap-2.5 group"
                    title={`${entry.day}: ${entry.players} player actions, ${entry.teams} team actions`}
                  >
                    <div className="flex items-end gap-1.5 h-44">
                      <div
                        className="w-4 sm:w-5 rounded-t-md bg-[#B5D96D] transition-all duration-300 group-hover:brightness-95"
                        style={{ height: `${playerHeight}px` }}
                      />
                      <div
                        className="w-4 sm:w-5 rounded-t-md bg-[#111A2B] transition-all duration-300 group-hover:opacity-90"
                        style={{ height: `${teamHeight}px` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {entry.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Needs Attention */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-6 flex flex-col">
          <h2 className="text-sm font-bold text-[#0F172A] mb-5">Needs attention</h2>

          <div className="divide-y divide-[#EEF1F5] flex-1">
            <div className="py-4 first:pt-0 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-[#EAF5D4] text-[#4D7C0F] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {pendingApps}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                    Workspace applications
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                    Players ready to take the next step
                  </p>
                </div>
              </div>
              <Link
                href="/organizers"
                className="text-xs font-semibold text-[#658C18] hover:text-[#3F6212] shrink-0"
              >
                Review
              </Link>
            </div>

            <div className="py-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-[#EAF5D4] text-[#4D7C0F] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {openReports}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                    Open reports
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                    Content and community concerns
                  </p>
                </div>
              </div>
              <Link
                href="/reports"
                className="text-xs font-semibold text-[#658C18] hover:text-[#3F6212] shrink-0"
              >
                Review
              </Link>
            </div>

            <div className="py-4 last:pb-0 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-[#EAF5D4] text-[#4D7C0F] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {liveOrScheduledMatches}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] leading-snug">
                    Fixtures &amp; live matches
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                    Active monitoring and verification
                  </p>
                </div>
              </div>
              <Link
                href="/matches"
                className="text-xs font-semibold text-[#658C18] hover:text-[#3F6212] shrink-0"
              >
                View
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
