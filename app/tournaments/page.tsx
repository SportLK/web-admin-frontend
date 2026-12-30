'use client';

import React, { useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { errorMessage } from '@/lib/api';
import { useResource } from '@/lib/use-resource';
import { tournamentAdminApi } from '@/services/tournamentAdminApi';
import { AdminTournament, TournamentStatus } from '@/types/tournamentAdmin';
import { X } from 'lucide-react';

const loadTournaments = () => tournamentAdminApi.getTournaments();

export default function TournamentsAdminPage() {
  const {
    data: tournaments,
    error,
    loading,
    reload: loadData,
  } = useResource<AdminTournament[]>(loadTournaments, []);
  const [searchQuery, setSearchQuery] = useState('');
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
      if (statusFilter !== 'ALL' && t.tournamentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        t.tournamentName.toLowerCase().includes(q) ||
        (t.sportType || '').toLowerCase().includes(q) ||
        (t.city || '').toLowerCase().includes(q) ||
        (t.organizer?.displayName || t.organizer?.fullName || '').toLowerCase().includes(q)
      );
    });
  }, [tournaments, searchQuery, statusFilter]);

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
        return { label: 'Open', color: 'text-[#B45309]' };
      case 'ONGOING':
        return { label: 'Ongoing', color: 'text-[#4D7C0F]' };
      case 'COMPLETED':
        return { label: 'Completed', color: 'text-[#334155]' };
      case 'REGISTRATION_CLOSED':
        return { label: 'Closed', color: 'text-[#64748B]' };
      case 'CANCELLED':
        return { label: 'Suspended', color: 'text-rose-600' };
      default:
        return { label: 'Draft', color: 'text-[#64748B]' };
    }
  };

  return (
    <AdminShell breadcrumbs={[{ label: 'Tournaments' }]}>
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Tournament management
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Keep competition organized and transparent.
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
          className="w-full sm:w-72 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#111A2B]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-52 rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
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
      <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                <th className="px-6 py-3.5">TOURNAMENT</th>
                <th className="px-6 py-3.5">SPORT</th>
                <th className="px-6 py-3.5">ORGANIZER</th>
                <th className="px-6 py-3.5">DATE</th>
                <th className="px-6 py-3.5">REGISTRATIONS</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#64748B]">
                    Loading tournaments…
                  </td>
                </tr>
              ) : filteredTournaments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#64748B]">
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
                    <tr key={t.id} className="hover:bg-[#FAFBFD] transition-colors">
                      <td className="px-6 py-4 font-semibold text-[#0F172A]">
                        {t.tournamentName}
                      </td>
                      <td className="px-6 py-4 text-[#334155]">{formatSport(t.sportType)}</td>
                      <td className="px-6 py-4 text-[#334155]">
                        {t.organizer?.displayName ||
                          t.organizer?.fullName ||
                          'Verified Organizer'}
                      </td>
                      <td className="px-6 py-4 text-[#334155]">{formatDate(t.startDate)}</td>
                      <td className="px-6 py-4 text-[#334155]">
                        {regCount} / {t.maxParticipatingTeams} teams
                      </td>
                      <td className={`px-6 py-4 font-semibold ${st.color}`}>{st.label}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openManage(t)}
                          className="rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#EAEDF1] bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#4D7C0F]">
                  {manageTournament.sportType} CHAMPIONSHIP
                </p>
                <h2 className="text-base font-bold text-[#0F172A] mt-0.5">
                  {manageTournament.tournamentName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setManageTournament(null)}
                className="p-1 rounded-md text-[#64748B] hover:bg-[#F3F5F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#F8FAFC] border border-[#EEF1F5] p-3.5 text-xs text-[#334155]">
              <div>
                <span className="text-[10px] font-semibold uppercase text-[#94A3B8] block">
                  Format
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {manageTournament.tournamentFormat.replace(/_/g, ' ')}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase text-[#94A3B8] block">
                  Venue / City
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {manageTournament.venue?.venueName || manageTournament.city || 'Sri Lanka'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase text-[#94A3B8] block">
                  Dates
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {formatDate(manageTournament.startDate)} –{' '}
                  {formatDate(manageTournament.endDate)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase text-[#94A3B8] block">
                  Organizer
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {manageTournament.organizer?.displayName ||
                    manageTournament.organizer?.fullName ||
                    'Verified Organizer'}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-[#EEF1F5] bg-[#F8FAFC] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#334155]">
                  Current status
                </span>
                <span className={`text-xs font-semibold ${formatStatus(manageTournament.tournamentStatus).color}`}>
                  {formatStatus(manageTournament.tournamentStatus).label}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Tournament lifecycle updates (opening registration, starting, and completing events) are managed exclusively by the tournament organizer. Platform admins may suspend or remove an event.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EEF1F5]">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Delete tournament
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDelete}
                  className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {submitting ? 'Deleting…' : 'Confirm delete'}
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManageTournament(null)}
                  className="rounded-lg border border-[#E2E6EC] px-4 py-2 text-xs font-semibold text-[#334155]"
                >
                  Close
                </button>
                {manageTournament.tournamentStatus === 'CANCELLED' ? (
                  <span className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
                    Event suspended
                  </span>
                ) : !confirmSuspend ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmSuspend(true)}
                    className="rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Suspend event
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSuspend}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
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
