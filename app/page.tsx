'use client';

import React from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import {
  PlatformOverviewResponse,
  platformAdminApi,
} from '@/services/platformAdminApi';
import { Columns2, ShieldCheck, Trophy, Users } from 'lucide-react';

export default function OverviewPage() {
  const {
    data: overview,
    error,
    reload,
  } = useResource<PlatformOverviewResponse | null>(platformAdminApi.getOverview, null, {
    refreshMs: 15000,
  });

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
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Platform overview
          </h1>
          <p className="text-sm text-muted mt-1">
            Here&apos;s what&apos;s happening across SportLK today.
          </p>
        </div>
        <div className="inline-flex items-center px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink self-start sm:self-auto">
          {dateRangeLabel}
        </div>
      </div>

      <LoadError message={error} onRetry={reload} />

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Featured Dark Card */}
        <div className="rounded-xl bg-strong p-5 text-white flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/70">Total users</span>
            <Users className="w-4 h-4 text-white/60" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight my-2">
            {!overview ? '—' : (overview?.users?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-white/70">
            <span className="font-semibold text-accent-bright">
              {formatPct(overview?.growth?.usersPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 2: Active teams */}
        <div className="rounded-xl border border-line bg-surface p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Active teams</span>
            <ShieldCheck className="w-4 h-4 text-ink-soft" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-ink my-2">
            {!overview ? '—' : (overview?.teams?.activeTotal ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-muted">
            <span className="font-semibold text-accent">
              {formatPct(overview?.growth?.teamsPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 3: Active tournaments */}
        <div className="rounded-xl border border-line bg-surface p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Active tournaments</span>
            <Trophy className="w-4 h-4 text-ink-soft" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-ink my-2">
            {!overview
              ? '—'
              : (overview?.tournaments?.active ?? overview?.tournaments?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-muted">
            <span className="font-semibold text-accent">
              {formatPct(overview?.growth?.tournamentsPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>

        {/* Card 4: Matches played */}
        <div className="rounded-xl border border-line bg-surface p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Matches played</span>
            <Columns2 className="w-4 h-4 text-ink-soft" strokeWidth={1.8} />
          </div>
          <div className="text-3xl font-bold tracking-tight text-ink my-2">
            {!overview ? '—' : (overview?.matches?.total ?? 0).toLocaleString()}
          </div>
          <p className="text-xs text-muted">
            <span className="font-semibold text-accent">
              {formatPct(overview?.growth?.matchesPct)}
            </span>{' '}
            vs. last month
          </p>
        </div>
      </div>

      {/* Bottom 2-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Community Activity Chart */}
        <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-6 flex flex-col justify-between min-h-[340px]">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-ink">Community activity</h2>
              <p className="text-xs text-muted mt-1">
                Participation over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent-bright" />
                Players
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-ink" />
                Teams
              </span>
            </div>
          </div>

          <div className="mt-8 pt-4">
            <div className="h-52 flex items-end justify-between gap-1.5 sm:gap-5 sm:px-2">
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
                    className="flex-1 min-w-0 flex flex-col items-center gap-2.5 group"
                    title={`${entry.day}: ${entry.players} player actions, ${entry.teams} team actions`}
                  >
                    <div className="flex items-end gap-1 sm:gap-1.5 h-44">
                      <div
                        className="w-3 sm:w-5 rounded-t-md bg-accent-bright transition-all duration-300 group-hover:brightness-95"
                        style={{ height: `${playerHeight}px` }}
                      />
                      <div
                        className="w-3 sm:w-5 rounded-t-md bg-ink transition-all duration-300 group-hover:opacity-90"
                        style={{ height: `${teamHeight}px` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-muted">
                      {entry.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Needs Attention */}
        <div className="rounded-xl border border-line bg-surface p-6 flex flex-col">
          <h2 className="text-sm font-bold text-ink mb-5">Needs attention</h2>

          <div className="divide-y divide-line flex-1">
            <div className="py-4 first:pt-0 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-accent-soft text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {pendingApps}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink leading-snug">
                    Workspace applications
                  </p>
                  <p className="text-[11px] text-muted mt-0.5 leading-snug">
                    Players ready to take the next step
                  </p>
                </div>
              </div>
              <Link
                href="/organizers"
                className="text-xs font-semibold text-accent hover:text-accent shrink-0"
              >
                Review
              </Link>
            </div>

            <div className="py-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-accent-soft text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {openReports}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink leading-snug">
                    Open reports
                  </p>
                  <p className="text-[11px] text-muted mt-0.5 leading-snug">
                    Content and community concerns
                  </p>
                </div>
              </div>
              <Link
                href="/reports"
                className="text-xs font-semibold text-accent hover:text-accent shrink-0"
              >
                Review
              </Link>
            </div>

            <div className="py-4 last:pb-0 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-7 h-7 rounded-md bg-accent-soft text-accent text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {liveOrScheduledMatches}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink leading-snug">
                    Fixtures &amp; live matches
                  </p>
                  <p className="text-[11px] text-muted mt-0.5 leading-snug">
                    Active monitoring and verification
                  </p>
                </div>
              </div>
              <Link
                href="/matches"
                className="text-xs font-semibold text-accent hover:text-accent shrink-0"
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
