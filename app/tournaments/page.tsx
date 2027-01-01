'use client';

import React, { useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { TournamentDetails } from '@/components/TournamentDetails';
import { errorMessage } from '@/lib/api';
import { useResource } from '@/lib/use-resource';
import { tournamentAdminApi } from '@/services/tournamentAdminApi';
import { AdminTournament, SportType, TournamentStatus } from '@/types/tournamentAdmin';
import { X } from 'lucide-react';

const loadTournaments = () => tournamentAdminApi.getTournaments();
const SPORTS: SportType[] = ['BADMINTON', 'BASKETBALL', 'CRICKET', 'FOOTBALL', 'FUTSAL', 'VOLLEYBALL'];

export default function TournamentsAdminPage() {
  const {
    data: tournaments,
    error,
    loading,
    reload: loadData,
  } = useResource<AdminTournament[]>(loadTournaments, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [manageTournament, setManageTournament] = useState<AdminTournament | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSuspend, setConfirmSuspend] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const filteredTournaments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (sportFilter !== 'ALL' && t.sportType !== sportFilter) return false;
      if (statusFilter !== 'ALL' && t.tournamentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        t.tournamentName.toLowerCase().includes(q) ||
        (t.sportType || '').toLowerCase().includes(q) ||
        (t.city || '').toLowerCase().includes(q) ||
        (t.organizer?.displayName || t.organizer?.fullName || '').toLowerCase().includes(q)
      );
    });
  }, [tournaments, searchQuery, sportFilter, statusFilter]);

  const openManage = (t: AdminTournament) => {
    setManageTournament(t);
    setConfirmSuspend(false);
    setConfirmDelete(false);
  };

  const handleSuspend = async () => {
    if (!manageTournament) return;
    setSubmitting(true);
    try {
      await tournamentAdminApi.suspendTournament(manageTournament.id);
      showToast(`"${manageTournament.tournamentName}" suspended`);
      setManageTournament(null);
      await loadData();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to suspend tournament'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!manageTournament) return;
    setSubmitting(true);
    try {
      await tournamentAdminApi.deleteTournament(manageTournament.id);
      showToast(`"${manageTournament.tournamentName}" removed`);
      setManageTournament(null);
      await loadData();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete tournament'));
    } finally {
      setSubmitting(false);
    }
  };

  const formatSport = (sport?: string) => {
    if (!sport) return 'Multi-sport';
    return sport.charAt(0) + sport.slice(1).toLowerCase();
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  const formatStatus = (status: TournamentStatus) => {
    switch (status) {
      case 'OPEN_FOR_REGISTRATION':
        return { label: 'Open', color: 'text-warning' };
      case 'ONGOING':
        return { label: 'Ongoing', color: 'text-accent' };
      case 'COMPLETED':
        return { label: 'Completed', color: 'text-ink-soft' };
      case 'REGISTRATION_CLOSED':
        return { label: 'Closed', color: 'text-muted' };
      case 'CANCELLED':
        return { label: 'Suspended', color: 'text-danger' };
      default:
        return { label: 'Draft', color: 'text-muted' };
    }
  };

  return (
    <AdminShell breadcrumbs={[{ label: 'Tournaments' }]}>
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-strong px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Tournament management
        </h1>
        <p className="text-sm text-muted mt-1">
          Organizers create and run their own tournaments. They are listed as soon as they are created.
        </p>
      </div>

      <LoadError message={error} onRetry={loadData} />

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tournaments..."
          className="w-full sm:w-72 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs text-ink placeholder:text-faint focus:outline-none focus:border-ink"
        />
        <select
          aria-label="Filter by sport"
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          className="w-full sm:w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink"
        >
          <option value="ALL">All sports</option>
          {SPORTS.map((sport) => <option key={sport} value={sport}>{formatSport(sport)}</option>)}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-52 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink"
        >
          <option value="ALL">All statuses</option>
          <option value="OPEN_FOR_REGISTRATION">Open</option>
          <option value="ONGOING">Ongoing</option>
          <option value="COMPLETED">Completed</option>
          <option value="REGISTRATION_CLOSED">Closed</option>
          <option value="CANCELLED">Suspended</option>
        </select>
      </div>

      {/* Table Card */}
      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle border-b border-line text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-6 py-3.5">TOURNAMENT</th>
                <th className="px-6 py-3.5">SPORT</th>
                <th className="px-6 py-3.5">ORGANIZER</th>
                <th className="px-6 py-3.5">DATE</th>
                <th className="px-6 py-3.5">REGISTRATIONS</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-muted">
                    Loading tournaments…
                  </td>
                </tr>
              ) : filteredTournaments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-muted">
                    {error && tournaments.length === 0
                      ? 'Tournaments could not be loaded.'
                      : 'No tournaments found.'}
                  </td>
                </tr>
              ) : (
                filteredTournaments.map((t) => {
                  const st = formatStatus(t.tournamentStatus);
                  const regCount =
                    t.registeredTeamsCount ?? t.confirmedTeamsCount ?? 0;
                  return (
                    <tr key={t.id} className="hover:bg-subtle transition-colors">
                      <td className="px-6 py-4 font-semibold text-ink">
                        {t.tournamentName}
                      </td>
                      <td className="px-6 py-4 text-ink-soft">{formatSport(t.sportType)}</td>
                      <td className="px-6 py-4 text-ink-soft">
                        {t.organizer?.displayName ||
                          t.organizer?.fullName ||
                          'Verified Organizer'}
                      </td>
                      <td className="px-6 py-4 text-ink-soft">{formatDate(t.startDate)}</td>
                      <td className="px-6 py-4 text-ink-soft">
                        {regCount} / {t.maxParticipatingTeams} teams
                      </td>
                      <td className={`px-6 py-4 font-semibold ${st.color}`}>{st.label}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openManage(t)}
                          className="rounded-lg border border-line bg-surface hover:bg-subtle px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Tournament Modal */}
      {manageTournament && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4">
          <div role="dialog" aria-modal="true" aria-label={manageTournament.tournamentName} className="w-full max-w-2xl rounded-xl border border-line bg-surface p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-accent">
                  {manageTournament.sportType} CHAMPIONSHIP
                </p>
                <h2 className="text-base font-bold text-ink mt-0.5">
                  {manageTournament.tournamentName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setManageTournament(null)}
                aria-label="Close"
                className="p-1 rounded-md text-muted hover:bg-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <TournamentDetails key={manageTournament.id} tournament={manageTournament} formatDate={formatDate} />

            <div className="rounded-lg border border-line bg-subtle p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-soft">
                  Current status
                </span>
                <span className={`text-xs font-semibold ${formatStatus(manageTournament.tournamentStatus).color}`}>
                  {formatStatus(manageTournament.tournamentStatus).label}
                </span>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                Tournament lifecycle updates (opening registration, starting, and completing events) are managed exclusively by the tournament organizer. Platform admins may suspend or remove an event.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Delete tournament
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDelete}
                  className="rounded-lg bg-danger-solid hover:bg-danger-solid-hover px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {submitting ? 'Deleting…' : 'Confirm delete'}
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManageTournament(null)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink-soft"
                >
                  Close
                </button>
                {manageTournament.tournamentStatus === 'CANCELLED' ? (
                  <span className="rounded-lg bg-tint px-3.5 py-2 text-xs font-semibold text-muted">
                    Event suspended
                  </span>
                ) : !confirmSuspend ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmSuspend(true)}
                    className="rounded-lg bg-warning-solid hover:bg-warning-solid-hover disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Suspend event
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSuspend}
                    className="rounded-lg bg-danger-solid hover:bg-danger-solid-hover disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {submitting ? 'Suspending…' : 'Confirm suspend'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
