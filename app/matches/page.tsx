'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { matchesApi } from '../services/api';
import { adminSocket } from '../services/socket';
import { Match, MatchStatus } from '../types';
import { MatchDetailsModal } from './components/MatchDetailsModal';

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<MatchStatus | 'ALL'>('ALL');
  const [detailsMatch, setDetailsMatch] = useState<Match | null>(null);

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await matchesApi.getAll(selectedStatus);
      setMatches(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Failed to connect to backend API');
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => {
    fetchMatches();

    adminSocket.onScoreUpdated((payload) => {
      setMatches((prev) =>
        prev.map((m) => {
          if (m.id === payload.matchId && payload.score) {
            const updated = { ...m, score: { ...m.score, ...payload.score } };
            setDetailsMatch((curr) => (curr && curr.id === payload.matchId ? updated : curr));
            return updated;
          }
          return m;
        }),
      );
    });

    adminSocket.onStatusChanged((payload) => {
      setMatches((prev) =>
        prev.map((m) => {
          if (m.id === payload.matchId && payload.match) {
            const updated = { ...m, ...payload.match };
            setDetailsMatch((curr) => (curr && curr.id === payload.matchId ? updated : curr));
            return updated;
          }
          return m;
        }),
      );
    });
  }, [fetchMatches]);

  const filteredMatches = matches.filter((m) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const home = m.homeTeam?.teamName?.toLowerCase() || '';
    const away = m.awayTeam?.teamName?.toLowerCase() || '';
    const tourney = m.tournament?.tournamentName?.toLowerCase() || '';
    const venue = m.venue?.venueName?.toLowerCase() || '';
    return (
      home.includes(term) ||
      away.includes(term) ||
      tourney.includes(term) ||
      venue.includes(term)
    );
  });

  const formatSport = (sport?: string) => {
    if (!sport) return 'Match';
    return sport.charAt(0).toUpperCase() + sport.slice(1).toLowerCase();
  };

  const getStatusMeta = (status: MatchStatus) => {
    if (status === 'LIVE') {
      return {
        pillLabel: 'Live',
        pillClass: 'bg-[#EAF5D4] text-[#4D7C0F]',
        ctaLabel: 'Inspect match',
      };
    }
    if (status === 'COMPLETED') {
      return {
        pillLabel: 'Completed',
        pillClass: 'bg-[#FEF3C7] text-[#B45309]',
        ctaLabel: 'Review result',
      };
    }
    return {
      pillLabel: 'Scheduled',
      pillClass: 'bg-[#EAF5D4] text-[#4D7C0F]',
      ctaLabel: 'View schedule',
    };
  };

  const formatScheduledDate = (iso: string) => {
    try {
      return new Date(iso)
        .toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
        .toUpperCase();
    } catch {
      return 'TBD';
    }
  };

  return (
    <>
      <AdminShell breadcrumbs={[{ label: 'Matches' }]}>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              Matches &amp; results
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              Monitor live activity and result verification.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search matches..."
              className="w-52 rounded-lg border border-[#E2E6EC] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#111A2B]"
            />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="rounded-lg border border-[#E2E6EC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="ALL">All statuses</option>
              <option value="LIVE">Live</option>
              <option value="COMPLETED">Completed</option>
              <option value="SCHEDULED">Scheduled</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchMatches}
              className="font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#EAEDF1] bg-white p-12 text-center text-xs text-[#64748B]">
            Loading matches…
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="rounded-xl border border-[#EAEDF1] bg-white p-12 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No matches found</p>
            <p className="text-xs text-[#64748B] mt-1">
              Scheduled and live tournament fixtures will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMatches.map((m) => {
              const meta = getStatusMeta(m.matchStatus);
              const homeName = m.homeTeam?.teamName || 'Home Squad';
              const awayName = m.awayTeam?.teamName || 'Away Squad';
              const title = `${homeName} vs ${awayName}`;
              const displayBig =
                m.matchStatus === 'SCHEDULED'
                  ? formatScheduledDate(m.scheduledStartTime)
                  : `${m.score?.homeTeamScoreDisplay || '0'} : ${m.score?.awayTeamScoreDisplay || '0'}`;

              const subInfo =
                m.matchStatus === 'SCHEDULED'
                  ? `${m.venue?.venueName || m.tournament?.tournamentName || 'Venue TBA'} · ${new Date(
                      m.scheduledStartTime,
                    ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : `${m.tournament?.tournamentName || 'SportLK Fixture'} · ${
                      m.score?.detailedScorecardJson?.clock ||
                      (m.score?.detailedScorecardJson?.overs
                        ? `${m.score.detailedScorecardJson.overs} ov`
                        : m.matchStatus === 'COMPLETED'
                        ? 'Full time'
                        : 'In play')
                    }`;

              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#EAEDF1] bg-white p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${meta.pillClass}`}
                      >
                        {meta.pillLabel}
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {formatSport(m.sportType)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0F172A] leading-snug">{title}</h3>

                    <div className="text-3xl font-bold tracking-tight text-[#0F172A] my-5">
                      {displayBig}
                    </div>

                    <p className="text-xs text-[#64748B] mb-5 truncate">{subInfo}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailsMatch(m)}
                    className="w-full rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] py-2.5 text-xs font-semibold text-[#0F172A] transition-colors"
                  >
                    {meta.ctaLabel}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </AdminShell>

      <MatchDetailsModal
        match={detailsMatch}
        isOpen={!!detailsMatch}
        onClose={() => setDetailsMatch(null)}
      />
    </>
  );
}
