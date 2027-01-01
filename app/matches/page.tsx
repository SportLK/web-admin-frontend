'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { matchesApi } from '../services/api';
import { adminSocket } from '../services/socket';
import { Match, MatchStatus } from '../types';
import { MatchDetailsModal } from './components/MatchDetailsModal';

const loadMatches = () => matchesApi.getAll();

export default function MatchesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<MatchStatus | 'ALL'>('ALL');
  const [detailsMatchId, setDetailsMatchId] = useState<string | null>(null);

  const {
    data: matches,
    error,
    loading,
    reload: fetchMatches,
    setData: setMatches,
  } = useResource<Match[]>(loadMatches, [], {
    // A live update can be missed while the tab is hidden or the connection is renewed.
    refreshMs: 30_000,
  });
  const detailsMatch = matches.find((m) => m.id === detailsMatchId) ?? null;

  useEffect(() => {
    const stopScores = adminSocket.onScoreUpdated(({ matchId, score }) => {
      setMatches((current) =>
        current.map((m) => (m.id === matchId ? { ...m, score: { ...m.score, ...score } } : m)),
      );
    });
    const stopStatuses = adminSocket.onStatusChanged(({ matchId, match }) => {
      setMatches((current) =>
        current.some((m) => m.id === matchId)
          ? current.map((m) => (m.id === matchId ? { ...m, ...match } : m))
          : [match, ...current],
      );
    });
    const stopReconnects = adminSocket.onReconnected(fetchMatches);
    return () => {
      stopScores();
      stopStatuses();
      stopReconnects();
    };
  }, [fetchMatches, setMatches]);

  const filteredMatches = matches.filter((m) => {
    if (selectedStatus !== 'ALL' && m.matchStatus !== selectedStatus) return false;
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
        pillClass: 'bg-accent-soft text-accent',
        ctaLabel: 'Inspect match',
      };
    }
    if (status === 'COMPLETED') {
      return {
        pillLabel: 'Completed',
        pillClass: 'bg-warning-soft text-warning',
        ctaLabel: 'Review result',
      };
    }
    if (status === 'ABANDONED' || status === 'POSTPONED') {
      return {
        pillLabel: status === 'ABANDONED' ? 'Abandoned' : 'Postponed',
        pillClass: 'bg-subtle text-ink-soft',
        ctaLabel: 'View match',
      };
    }
    return {
      pillLabel: 'Scheduled',
      pillClass: 'bg-accent-soft text-accent',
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
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Matches &amp; results
            </h1>
            <p className="text-sm text-muted mt-1">
              Monitor live activity and result verification.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search matches..."
              className="w-52 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-faint focus:outline-none focus:border-ink"
            />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as MatchStatus | 'ALL')}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              <option value="ALL">All statuses</option>
              <option value="LIVE">Live</option>
              <option value="COMPLETED">Completed</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="POSTPONED">Postponed</option>
              <option value="ABANDONED">Abandoned</option>
            </select>
          </div>
        </div>

        <LoadError message={error} onRetry={fetchMatches} />

        {loading ? (
          <div className="rounded-xl border border-line bg-surface p-12 text-center text-xs text-muted">
            Loading matches…
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface p-12 text-center">
            <p className="text-sm font-semibold text-ink">
              {error && matches.length === 0 ? 'Matches could not be loaded' : 'No matches found'}
            </p>
            <p className="text-xs text-muted mt-1">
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
              const notPlayed = m.matchStatus === 'SCHEDULED' || m.matchStatus === 'POSTPONED';
              const displayBig =
                notPlayed
                  ? formatScheduledDate(m.scheduledStartTime)
                  : `${m.score?.homeTeamScoreDisplay || '0'} : ${m.score?.awayTeamScoreDisplay || '0'}`;

              const subInfo =
                notPlayed
                  ? `${m.venue?.venueName || m.tournament?.tournamentName || 'Venue TBA'} · ${new Date(
                      m.scheduledStartTime,
                    ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : `${m.tournament?.tournamentName || 'SportLK Fixture'} · ${
                      m.score?.detailedScorecardJson?.clock ||
                      (m.score?.detailedScorecardJson?.overs
                        ? `${m.score.detailedScorecardJson.overs} ov`
                        : m.matchStatus === 'COMPLETED'
                        ? 'Full time'
                        : m.matchStatus === 'ABANDONED'
                        ? 'Abandoned'
                        : 'In play')
                    }`;

              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-line bg-surface p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${meta.pillClass}`}
                      >
                        {meta.pillLabel}
                      </span>
                      <span className="text-xs font-medium text-muted">
                        {formatSport(m.sportType)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-ink leading-snug">{title}</h3>

                    <div className="text-3xl font-bold tracking-tight text-ink my-5">
                      {displayBig}
                    </div>

                    <p className="text-xs text-muted mb-5 truncate">{subInfo}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailsMatchId(m.id)}
                    className="w-full rounded-lg border border-line bg-surface hover:bg-subtle py-2.5 text-xs font-semibold text-ink transition-colors"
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
        onClose={() => setDetailsMatchId(null)}
      />
    </>
  );
}
