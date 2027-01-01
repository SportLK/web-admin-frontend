'use client';

import React, { useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { TeamDetailModal } from '@/components/TeamDetailModal';
import { SuspendTeamModal } from '@/components/SuspendTeamModal';
import { Team } from '@/types/team';
import { adminApi } from '@/services/adminApi';
import { useResource } from '@/lib/use-resource';

const loadTeams = () => adminApi.getTeams();
const SPORTS: Team['sport'][] = ['Badminton', 'Basketball', 'Cricket', 'Football', 'Futsal', 'Volleyball'];
const STATUSES: Team['status'][] = ['Active', 'Inactive', 'Suspended'];

export default function TeamsPage() {
  const {
    data: teams,
    error: loadError,
    loading,
    reload: fetchLiveTeams,
  } = useResource<Team[]>(loadTeams, [], { refreshMs: 10000 });
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedTeamForView, setSelectedTeamForView] = useState<Team | null>(null);
  const [selectedTeamForSuspension, setSelectedTeamForSuspension] = useState<Team | null>(null);
  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((team) => {
      if (sportFilter !== 'ALL' && team.sport !== sportFilter) return false;
      if (statusFilter !== 'ALL' && team.status !== statusFilter) return false;
      if (!q) return true;
      return (
        team.name.toLowerCase().includes(q) ||
        team.manager.name.toLowerCase().includes(q) ||
        team.location.toLowerCase().includes(q) ||
        team.sport.toLowerCase().includes(q)
      );
    });
  }, [teams, searchQuery, sportFilter, statusFilter]);

  const refreshTeam = async (teamId: string) => {
    const [detail] = await Promise.all([adminApi.getTeamDetail(teamId), fetchLiveTeams()]);
    setSelectedTeamForView((open) => (open?.id === teamId ? detail : open));
  };

  /** Runs a moderation action from the open team; the modal shows what went wrong. */
  const runTeamAction = async (teamId: string, action: () => Promise<unknown>) => {
    await action();
    await refreshTeam(teamId);
  };

  return (
    <>
      <AdminShell breadcrumbs={[{ label: 'Teams' }]}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Team management</h1>
          <p className="text-sm text-muted mt-1">
            Teams are created by their managers in the SportLK app and listed at once.
          </p>
        </div>

        <LoadError message={loadError} onRetry={fetchLiveTeams} />

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams or managers.."
            className="w-full sm:w-72 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs text-ink placeholder:text-faint focus:outline-none focus:border-ink"
          />
          <select
            aria-label="Filter by sport"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="w-full sm:w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">All sports</option>
            {SPORTS.map((sport) => <option key={sport}>{sport}</option>)}
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>

        {/* Table Card */}
        <div className="rounded-xl border border-line bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle border-b border-line text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-6 py-3.5">TEAM</th>
                  <th className="px-6 py-3.5">SPORT</th>
                  <th className="px-6 py-3.5">MANAGER</th>
                  <th className="px-6 py-3.5">MEMBERS</th>
                  <th className="px-6 py-3.5">STATUS</th>
                  <th className="px-6 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted">
                      Loading teams…
                    </td>
                  </tr>
                ) : filteredTeams.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted">
                      {teams.length > 0
                        ? 'No teams match your search criteria.'
                        : loadError
                        ? 'Teams could not be loaded.'
                        : 'No teams registered yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredTeams.map((team) => (
                    <tr key={team.id} className="hover:bg-subtle transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-ink">{team.name}</p>
                        <p className="text-[11px] text-muted mt-0.5">{team.location}</p>
                      </td>
                      <td className="px-6 py-4 text-ink-soft">{team.sport}</td>
                      <td className="px-6 py-4 text-ink-soft">{team.manager.name}</td>
                      <td className="px-6 py-4 text-ink-soft">
                        {team.squad ? team.squad.length : team.membersCount}
                      </td>
                      <td
                        className={`px-6 py-4 font-semibold ${
                          team.status === 'Active' ? 'text-accent' : 'text-danger'
                        }`}
                      >
                        {team.status}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTeamForView(team)}
                          className="rounded-lg border border-line bg-surface hover:bg-subtle px-4 py-1.5 text-xs font-semibold text-ink transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>

      <TeamDetailModal
        key={selectedTeamForView?.id ?? 'closed'}
        team={selectedTeamForView}
        onClose={() => setSelectedTeamForView(null)}
        onOpenSuspension={(team) => {
          setSelectedTeamForView(null);
          setSelectedTeamForSuspension(team);
        }}
        onReactivateTeam={(teamId) => runTeamAction(teamId, () => adminApi.reactivateTeam(teamId))}
        onRemoveMember={(teamId, memberId) =>
          runTeamAction(teamId, () => adminApi.removeMember(teamId, memberId))
        }
        onRequestPlayer={(teamId, userId) =>
          runTeamAction(teamId, () => adminApi.requestPlayerToJoin(teamId, userId))
        }
        onSquadChanged={refreshTeam}
        onDeleteTeam={async (teamId) => {
          await adminApi.deleteTeam(teamId);
          setSelectedTeamForView(null);
          await fetchLiveTeams();
        }}
      />

      {selectedTeamForSuspension && (
        <SuspendTeamModal
          team={selectedTeamForSuspension}
          onClose={() => setSelectedTeamForSuspension(null)}
          onConfirmSuspension={(teamId, reason, duration, notes) =>
            runTeamAction(teamId, () => adminApi.suspendTeam(teamId, { reason, duration, notes }))
          }
        />
      )}
    </>
  );
}
