'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  X,
  Shield,
  MapPin,
  Calendar,
  Users,
  Trophy,
  Mail,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Ban,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { errorMessage } from '../lib/api';
import { Team, SquadMember } from '../types/team';
import { adminApi, RegisteredPlayer, TeamJoinRequest } from '../services/adminApi';

interface TeamDetailModalProps {
  team: Team | null;
  onClose: () => void;
  onOpenSuspension: (team: Team) => void;
  onReactivateTeam: (teamId: string) => Promise<void>;
  onRemoveMember?: (teamId: string, memberId: string) => Promise<void>;
  onRequestPlayer?: (teamId: string, userId: string) => Promise<void>;
  /** Called after a join request is accepted, when the squad has a new member. */
  onSquadChanged?: (teamId: string) => Promise<void>;
  onDeleteTeam?: (teamId: string) => Promise<void>;
}

export const TeamDetailModal: React.FC<TeamDetailModalProps> = ({
  team,
  onClose,
  onOpenSuspension,
  onReactivateTeam,
  onRemoveMember,
  onRequestPlayer,
  onSquadChanged,
  onDeleteTeam,
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'info'>('roster');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerResults, setPlayerResults] = useState<RegisteredPlayer[]>([]);
  const [joinRequests, setJoinRequests] = useState<TeamJoinRequest[]>([]);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const teamId = team?.id;

  useEffect(() => {
    if (playerSearch.trim().length < 2) return;
    const timer = setTimeout(() => adminApi.searchRegisteredPlayers(playerSearch).then(setPlayerResults).catch((cause) => {
      setPlayerResults([]);
      setActionError(errorMessage(cause, 'Player search failed.'));
    }), 250);
    return () => clearTimeout(timer);
  }, [playerSearch]);

  const loadJoinRequests = useCallback(async () => {
    if (!teamId) return;
    try {
      setJoinRequests(await adminApi.getJoinRequests(teamId));
    } catch (cause) {
      setActionError(errorMessage(cause, 'Could not load the join requests.'));
    }
  }, [teamId]);

  useEffect(() => {
    const first = setTimeout(loadJoinRequests, 0);
    return () => clearTimeout(first);
  }, [loadJoinRequests]);

  const run = async (action: () => Promise<unknown>) => {
    setActionError('');
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      setActionError(errorMessage(cause, 'The change could not be saved.'));
    } finally {
      setBusy(false);
    }
  };

  const decideRequest = (requestId: string, decision: 'accept' | 'reject') =>
    run(async () => {
      if (!teamId) return;
      await adminApi.decideJoinRequest(teamId, requestId, decision);
      setJoinRequests((current) => current.filter((request) => request.id !== requestId));
      if (decision === 'accept') await onSquadChanged?.(teamId);
    });

  const requestPlayer = (userId: string) =>
    run(async () => {
      if (!teamId || !onRequestPlayer) return;
      await onRequestPlayer(teamId, userId);
      setPlayerSearch('');
      setPlayerResults([]);
      await loadJoinRequests();
    });

  if (!team) return null;

  const winRate =
    team.matchesPlayed > 0 ? Math.round((team.winsCount / team.matchesPlayed) * 100) : 0;

  const getRoleBadge = (role: SquadMember['role']) => {
    switch (role) {
      case 'Captain':
        return 'bg-warning-soft text-warning border-warning-line';
      case 'Vice-Captain':
        return 'bg-info-soft text-info border-info-line';
      case 'Goalkeeper':
        return 'bg-success-soft text-success border-success-line';
      case 'Forward':
        return 'bg-info-soft text-info border-info-line';
      case 'Midfielder':
        return 'bg-info-soft text-info border-info-line';
      case 'Defender':
        return 'bg-success-soft text-success border-success-line';
      default:
        return 'bg-tint text-ink-soft border-line';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-scrim backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
      <div role="dialog" aria-modal="true" aria-label={team.name} className="bg-surface rounded-3xl border border-line shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-line bg-subtle flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-strong text-accent-bright font-black text-xl flex items-center justify-center border-2 border-accent-bright shadow-md">
              {team.logoUrl ? (
                <Image src={team.logoUrl} alt={`${team.name} logo`} width={56} height={56} unoptimized className="w-full h-full rounded-xl object-cover" />
              ) : (
                team.initials
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-ink">{team.name}</h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-tint text-ink-soft">
                  {team.sport}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                    team.status === 'Active'
                      ? 'bg-success-soft text-success border border-success-line'
                      : 'bg-danger-soft text-danger border border-danger-line'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      team.status === 'Active' ? 'bg-success-solid' : 'bg-danger-solid'
                    }`}
                  />
                  {team.status}
                </span>
              </div>
              <p className="text-xs text-muted flex items-center gap-3 mt-1.5">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-faint" />
                  {team.location}, Sri Lanka
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-faint" />
                  Registered: {team.createdAt || 'Unknown'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-faint hover:text-ink hover:bg-tint rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Suspension Banner (if suspended) */}
        {team.status === 'Suspended' && team.suspensionDetails && (
          <div className="bg-danger-soft border-b border-danger-line p-4 px-6 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
            <div className="flex-1 text-xs text-danger">
              <span className="font-bold block text-sm">Team is Currently Suspended</span>
              <p className="mt-0.5">
                <strong>Reason:</strong> {team.suspensionDetails.reason} (
                {team.suspensionDetails.duration})
              </p>
              {team.suspensionDetails.notes && (
                <p className="text-danger mt-1">
                  <strong>Notes:</strong> {team.suspensionDetails.notes}
                </p>
              )}
              <p className="text-[11px] text-danger mt-1">
                Suspended on {team.suspensionDetails.suspendedAt} by{' '}
                {team.suspensionDetails.suspendedBy}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => onReactivateTeam(team.id))}
              className="px-3 py-1.5 rounded-xl bg-danger-solid hover:bg-danger-solid-hover text-white text-xs font-semibold shrink-0 transition-colors shadow-2xs flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reactivate Team
            </button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-6 border-b border-line bg-surface">
          <div className="p-3.5 rounded-2xl bg-subtle border border-line">
            <div className="flex items-center gap-2 text-muted text-xs font-medium">
              <Users className="w-4 h-4 text-faint" />
              <span>Squad Size</span>
            </div>
            <p className="text-xl font-bold text-ink mt-1">
              {team.squad ? team.squad.length : team.membersCount}
              <span className="text-xs font-normal text-faint ml-1">players</span>
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-subtle border border-line">
            <div className="flex items-center gap-2 text-muted text-xs font-medium">
              <Trophy className="w-4 h-4 text-faint" />
              <span>Matches</span>
            </div>
            <p className="text-xl font-bold text-ink mt-1">
              {team.matchesPlayed}
              <span className="text-xs font-normal text-faint ml-1">played</span>
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-subtle border border-line">
            <div className="flex items-center gap-2 text-muted text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-success" />
              <span>Wins</span>
            </div>
            <p className="text-xl font-bold text-ink mt-1">
              {team.winsCount}
              <span className="text-xs font-normal text-faint ml-1">wins</span>
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-subtle border border-line">
            <div className="flex items-center gap-2 text-muted text-xs font-medium">
              <Shield className="w-4 h-4 text-accent-bright" />
              <span>Win Ratio</span>
            </div>
            <p className="text-xl font-bold text-ink mt-1">{winRate}%</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="px-6 border-b border-line flex gap-6 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`py-3 border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'roster'
                ? 'border-ink text-ink'
                : 'border-transparent text-faint hover:text-ink-soft'
            }`}
          >
            <Users className="w-4 h-4" />
            Squad Roster ({team.squad ? team.squad.length : 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`py-3 border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'info'
                ? 'border-ink text-ink'
                : 'border-transparent text-faint hover:text-ink-soft'
            }`}
          >
            <Shield className="w-4 h-4" />
            Manager & Bio
          </button>
        </div>

        {/* Modal Tab Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {actionError && <p role="alert" className="mb-4 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger">{actionError}</p>}
          {activeTab === 'roster' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-ink">Verified Team Members</h3>
                  <p className="text-xs text-muted">
                    Official players registered in this squad roster.
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-tint text-ink-soft">
                  {team.squad ? team.squad.length : 0} / 15 Maximum
                </span>
              </div>

              {onRequestPlayer && (
                <div className="mb-5 rounded-xl border border-line bg-subtle p-4">
                  <label className="block text-xs font-semibold text-ink-soft">Search registered SportLK players to request them to join
                    <input value={playerSearch} onChange={(event) => setPlayerSearch(event.target.value)} placeholder="Type at least two letters of a name or email" className="mt-2 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink" />
                  </label>
                  {playerSearch.trim().length >= 2 && playerResults.length > 0 && <div className="mt-2 max-h-40 overflow-auto rounded-lg border border-line bg-surface">{playerResults.map((player) => <div key={player.id} className="flex items-center justify-between gap-3 border-b border-line px-3 py-2 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{player.fullName}</p><p className="truncate text-xs text-muted">{player.email}</p></div><button type="button" disabled={busy} onClick={() => requestPlayer(player.id)} className="shrink-0 rounded-lg bg-success-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-success-solid-hover">Request to join</button></div>)}</div>}
                  {playerSearch.trim().length >= 2 && playerResults.length === 0 && <p className="mt-2 text-xs text-muted">No active registered players match this search.</p>}
                </div>
              )}

              {joinRequests.length > 0 && <section className="mb-5 rounded-xl border border-warning-line bg-warning-soft p-4"><h4 className="text-xs font-bold text-ink">Pending player join requests ({joinRequests.length})</h4><div className="mt-2 divide-y divide-warning-line">{joinRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><p className="text-sm font-semibold text-ink">{request.invitedUser?.fullName || `Player ${request.invitedUserId}`}</p><p className="text-xs text-muted">{request.invitedUser?.email || 'Registered SportLK player'}</p></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => decideRequest(request.id, 'accept')} className="rounded-md bg-success-solid px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-success-solid-hover">Approve</button><button type="button" disabled={busy} onClick={() => decideRequest(request.id, 'reject')} className="rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-subtle">Decline</button></div></div>)}</div></section>}

              {team.squad && team.squad.length > 0 ? (
                <div className="border border-line rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-subtle border-b border-line text-muted font-semibold uppercase text-[10px] tracking-wider">
                        <th className="py-3 px-4">Player</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Jersey</th>
                        <th className="py-3 px-4">Joined</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {team.squad.map((member) => (
                        <tr key={member.id} className="hover:bg-subtle transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-tint text-ink font-bold text-[10px] flex items-center justify-center border border-line">
                                {member.fullName
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-ink block text-xs">
                                  {member.fullName}
                                </span>
                                <span className="text-[10px] text-faint">{member.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getRoleBadge(
                                member.role
                              )}`}
                            >
                              {member.role}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {member.jerseyNumber ? (
                              <span className="font-mono font-bold text-ink bg-tint px-1.5 py-0.5 rounded">
                                #{member.jerseyNumber}
                              </span>
                            ) : (
                              <span className="text-faint">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-muted">{member.joinedDate || '—'}</td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success bg-success-soft px-2 py-0.5 rounded-full border border-success-line">
                              <span className="w-1 h-1 rounded-full bg-success-solid" />
                              {member.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {member.role !== 'Captain' && onRemoveMember && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => run(() => onRemoveMember(team.id, member.id))}
                                className="text-[11px] text-danger hover:text-danger hover:bg-danger-soft px-2 py-1 rounded-md font-medium transition-colors"
                                title="Remove ineligible player from roster"
                              >
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-faint text-xs">
                  No roster members registered yet for this team.
                </div>
              )}
            </div>
          )}

          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* Manager Card */}
              <div className="p-4 rounded-2xl bg-subtle border border-line/80">
                <h4 className="text-xs font-bold uppercase tracking-wider text-faint mb-3">
                  Designated Team Manager
                </h4>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-strong text-accent-bright font-bold text-xs flex items-center justify-center">
                      MGR
                    </div>
                    <div>
                      <h5 className="font-bold text-ink text-sm">{team.manager.name}</h5>
                      <span className="text-[11px] text-success bg-success-soft px-2 py-0.5 rounded-md font-medium border border-success-line">
                        Verified Team Manager
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-ink-soft">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-faint" />
                      {team.manager.email}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-faint" />
                      {team.manager.phone || 'Not provided'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio & Details */}
              <div className="p-4 rounded-2xl bg-surface border border-line">
                <h4 className="text-xs font-bold uppercase tracking-wider text-faint mb-2">
                  Team Bio & Description
                </h4>
                <p className="text-xs text-ink-soft leading-relaxed">{team.bio || 'No description provided.'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="p-4 px-6 border-t border-line bg-subtle flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {team.status === 'Active' ? (
              <button
                type="button"
                onClick={() => onOpenSuspension(team)}
                className="px-4 py-2 rounded-xl bg-danger-soft text-danger border border-danger-line hover:bg-danger-soft text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                Suspend Team
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => onReactivateTeam(team.id))}
                className="px-4 py-2 rounded-xl bg-success-soft text-success border border-success-line hover:bg-success-soft text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reactivate Team
              </button>
            )}
            {onDeleteTeam && !confirmDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2 rounded-xl text-danger hover:bg-danger-soft text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Team
              </button>
            )}
            {onDeleteTeam && confirmDelete && (
              <>
                <span className="text-xs text-ink-soft">This removes the team, its squad and its entries for good.</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(async () => {
                    try {
                      await onDeleteTeam(team.id);
                    } finally {
                      setConfirmDelete(false);
                    }
                  })}
                  className="px-4 py-2 rounded-xl bg-danger-solid hover:bg-danger-solid-hover text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {busy ? 'Deleting…' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-xl border border-line text-ink-soft hover:bg-tint text-xs font-semibold transition-colors"
                >
                  Keep Team
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-strong text-white hover:bg-strong-hover text-xs font-semibold transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
