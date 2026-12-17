'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { TeamDetailModal } from '@/components/TeamDetailModal';
import { SuspendTeamModal } from '@/components/SuspendTeamModal';
import { Team } from '@/data/mockData';
import { adminApi, RegisteredPlayer } from '@/services/adminApi';
import { Plus } from 'lucide-react';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedTeamForView, setSelectedTeamForView] = useState<Team | null>(null);
  const [selectedTeamForSuspension, setSelectedTeamForSuspension] = useState<Team | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [managerSearch, setManagerSearch] = useState('');
  const [managerResults, setManagerResults] = useState<RegisteredPlayer[]>([]);
  const [selectedManager, setSelectedManager] = useState<RegisteredPlayer | null>(null);
  const [newTeam, setNewTeam] = useState({
    teamName: '',
    sportType: 'FUTSAL',
    primaryLocationCity: '',
    teamBio: '',
  });
  const [createError, setCreateError] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);

  const fetchLiveTeams = useCallback(async () => {
    try {
      const data = await adminApi.getTeams();
      setTeams(Array.isArray(data) ? data : []);
    } catch {
      // Keep last known teams
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveTeams();
    const interval = setInterval(fetchLiveTeams, 10000);
    return () => clearInterval(interval);
  }, [fetchLiveTeams]);

  useEffect(() => {
    if (managerSearch.trim().length < 2) {
      setManagerResults([]);
      return;
    }
    const timer = setTimeout(
      () =>
        adminApi
          .searchRegisteredPlayers(managerSearch)
          .then(setManagerResults)
          .catch(() => setManagerResults([])),
      250,
    );
    return () => clearTimeout(timer);
  }, [managerSearch]);

  const handleCreateTeam = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedManager) return;
    setCreatingTeam(true);
    setCreateError('');
    try {
      await adminApi.createTeam({ ...newTeam, managerId: selectedManager.id });
      setCreateOpen(false);
      setSelectedManager(null);
      setManagerSearch('');
      setNewTeam({ teamName: '', sportType: 'FUTSAL', primaryLocationCity: '', teamBio: '' });
      await fetchLiveTeams();
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Could not create the team.');
    } finally {
      setCreatingTeam(false);
    }
  };

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((team) => {
      if (!q) return true;
      return (
        team.name.toLowerCase().includes(q) ||
        team.manager.name.toLowerCase().includes(q) ||
        team.location.toLowerCase().includes(q) ||
        team.sport.toLowerCase().includes(q)
      );
    });
  }, [teams, searchQuery]);

  const handleConfirmSuspension = async (
    teamId: string,
    reason: string,
    duration: string,
    notes: string,
  ) => {
    try {
      await adminApi.suspendTeam(teamId, { reason, duration, notes });
      await fetchLiveTeams();
      if (selectedTeamForView?.id === teamId) {
        const refreshed = await adminApi.getTeamDetail(teamId);
        setSelectedTeamForView(refreshed);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not suspend team.');
    }
  };

  const handleReactivateTeam = async (teamId: string) => {
    try {
      await adminApi.reactivateTeam(teamId);
      await fetchLiveTeams();
      if (selectedTeamForView?.id === teamId) {
        const refreshed = await adminApi.getTeamDetail(teamId);
        setSelectedTeamForView(refreshed);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not reactivate team.');
    }
  };

  const handleRemoveMember = async (teamId: string, memberId: string) => {
    try {
      await adminApi.removeMember(teamId, memberId);
      await fetchLiveTeams();
      if (selectedTeamForView?.id === teamId) {
        const refreshed = await adminApi.getTeamDetail(teamId);
        setSelectedTeamForView(refreshed);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not remove member.');
    }
  };

  return (
    <>
      <AdminShell breadcrumbs={[{ label: 'Teams' }]}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Team management</h1>
            <p className="text-sm text-[#64748B] mt-1">
              Monitor squads, managers and team activity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#111A2B] hover:bg-[#1E293B] px-4 py-2.5 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add team
          </button>
        </div>

        {/* Search Input */}
        <div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams or managers.."
            className="w-full sm:w-72 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#111A2B]"
          />
        </div>

        {/* Table Card */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                  <th className="px-6 py-3.5">TEAM</th>
                  <th className="px-6 py-3.5">SPORT</th>
                  <th className="px-6 py-3.5">MANAGER</th>
                  <th className="px-6 py-3.5">MEMBERS</th>
                  <th className="px-6 py-3.5">STATUS</th>
                  <th className="px-6 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F5] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#64748B]">
                      Loading teams…
                    </td>
                  </tr>
                ) : filteredTeams.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#64748B]">
                      No teams match your search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTeams.map((team) => (
                    <tr key={team.id} className="hover:bg-[#FAFBFD] transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-[#0F172A]">{team.name}</p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">{team.location}</p>
                      </td>
                      <td className="px-6 py-4 text-[#334155]">{team.sport}</td>
                      <td className="px-6 py-4 text-[#334155]">{team.manager.name}</td>
                      <td className="px-6 py-4 text-[#334155]">
                        {team.squad ? team.squad.length : team.membersCount}
                      </td>
                      <td
                        className={`px-6 py-4 font-semibold ${
                          team.status === 'Active' ? 'text-[#4D7C0F]' : 'text-rose-600'
                        }`}
                      >
                        {team.status}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTeamForView(team)}
                          className="rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] px-4 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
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
        team={selectedTeamForView}
        onClose={() => setSelectedTeamForView(null)}
        onOpenSuspension={(team) => {
          setSelectedTeamForView(null);
          setSelectedTeamForSuspension(team);
        }}
        onReactivateTeam={handleReactivateTeam}
        onRemoveMember={handleRemoveMember}
        onRequestPlayer={async (teamId, userId) => {
          try {
            await adminApi.requestPlayerToJoin(teamId, userId);
            alert('Join request saved.');
          } catch (error) {
            alert(error instanceof Error ? error.message : 'Could not create the join request.');
          }
        }}
      />

      <SuspendTeamModal
        team={selectedTeamForSuspension}
        onClose={() => setSelectedTeamForSuspension(null)}
        onConfirmSuspension={handleConfirmSuspension}
      />

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleCreateTeam}
            className="w-full max-w-lg space-y-4 rounded-xl border border-[#EAEDF1] bg-white p-6 shadow-xl"
          >
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Add a team</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Choose an existing SportLK account as team manager.
              </p>
            </div>
            <label className="block text-xs font-semibold text-[#334155]">
              Team name
              <input
                required
                maxLength={100}
                value={newTeam.teamName}
                onChange={(e) => setNewTeam({ ...newTeam, teamName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Sport
              <select
                value={newTeam.sportType}
                onChange={(e) => setNewTeam({ ...newTeam, sportType: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs text-[#0F172A]"
              >
                <option value="FUTSAL">Futsal</option>
                <option value="FOOTBALL">Football</option>
                <option value="CRICKET">Cricket</option>
                <option value="BADMINTON">Badminton</option>
                <option value="BASKETBALL">Basketball</option>
                <option value="VOLLEYBALL">Volleyball</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              City
              <input
                value={newTeam.primaryLocationCity}
                onChange={(e) =>
                  setNewTeam({ ...newTeam, primaryLocationCity: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Manager search (registered players)
              <input
                value={
                  selectedManager
                    ? `${selectedManager.fullName} · ${selectedManager.email}`
                    : managerSearch
                }
                onChange={(e) => {
                  setSelectedManager(null);
                  setManagerSearch(e.target.value);
                }}
                placeholder="Search by name or email"
                className="mt-1 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            {!selectedManager && managerResults.length > 0 && (
              <div className="max-h-36 overflow-auto rounded-lg border border-[#EAEDF1]">
                {managerResults.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => {
                      setSelectedManager(player);
                      setManagerSearch('');
                      setManagerResults([]);
                    }}
                    className="block w-full border-b border-[#EEF1F5] px-3 py-2 text-left text-xs text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    {player.fullName}{' '}
                    <span className="text-[#64748B]">{player.email}</span>
                  </button>
                ))}
              </div>
            )}
            <label className="block text-xs font-semibold text-[#334155]">
              Team description
              <textarea
                value={newTeam.teamBio}
                onChange={(e) => setNewTeam({ ...newTeam, teamBio: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            {createError && (
              <p role="alert" className="text-xs text-rose-600">
                {createError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-[#E2E6EC] px-4 py-2 text-xs font-semibold text-[#334155]"
              >
                Cancel
              </button>
              <button
                disabled={!selectedManager || creatingTeam}
                className="rounded-lg bg-[#111A2B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {creatingTeam ? 'Creating…' : 'Create team'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
