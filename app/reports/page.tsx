'use client';

import React, { useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { adminApi } from '@/services/adminApi';
import { tournamentAdminApi } from '@/services/tournamentAdminApi';
import { platformAdminApi } from '@/services/platformAdminApi';
import { X } from 'lucide-react';

interface UnifiedReport {
  uid: string;
  source: 'PLATFORM' | 'TEAM' | 'TOURNAMENT';
  rawId: string;
  title: string;
  subtitle: string;
  reason: string;
  details: string;
  receivedAt: string;
  statusLabel: 'Open' | 'In Review' | 'Resolved' | 'Dismissed';
  notes?: string | null;
}

interface ReportsData {
  reports: UnifiedReport[];
  /** Sources that could not be loaded; their reports are missing from the list. */
  unavailable: string[];
}

const NO_REPORTS: ReportsData = { reports: [], unavailable: [] };

async function loadReports(): Promise<ReportsData> {
  const results = await Promise.allSettled([
    platformAdminApi.getPlatformReports(),
    adminApi.getReports(),
    tournamentAdminApi.getReports(),
  ]);
  const failed = results.filter((result) => result.status === 'rejected');
  if (failed.length === results.length) throw failed[0].reason;

  const [platform, team, tournament] = results;
  const platformRows = platform.status === 'fulfilled' ? platform.value : [];
  const teamRows = team.status === 'fulfilled' ? team.value : [];
  const tournamentRows = tournament.status === 'fulfilled' ? tournament.value : [];
  const unavailable = ['community', 'team', 'tournament'].filter(
    (_, index) => results[index].status === 'rejected',
  );

  const merged: UnifiedReport[] = [];

  for (const r of platformRows || []) {
    merged.push({
      uid: `PLATFORM-${r.id}`,
      source: 'PLATFORM',
      rawId: r.id,
      title:
        r.targetType === 'post'
          ? 'Reported community post'
          : r.targetType === 'community'
          ? 'Reported community'
          : 'Reported member account',
      subtitle: `${r.targetType.charAt(0).toUpperCase() + r.targetType.slice(1)} · Report #${String(
        r.id,
      ).slice(0, 6)}`,
      reason: r.reason,
      details: r.reason,
      receivedAt: r.createdAt,
      statusLabel:
        r.status === 'resolved'
          ? 'Resolved'
          : r.status === 'dismissed'
          ? 'Dismissed'
          : r.status === 'reviewing'
          ? 'In Review'
          : 'Open',
      notes: r.moderatorNote,
    });
  }

  for (const r of teamRows || []) {
    merged.push({
      uid: `TEAM-${r.id}`,
      source: 'TEAM',
      rawId: r.id,
      title: r.teamName || 'Team report',
      subtitle: `Team · Report #${r.reportNumber}`,
      reason: String(r.reason).replace(/_/g, ' '),
      details: r.details || '',
      receivedAt: r.receivedDate,
      statusLabel: r.status,
      notes: r.resolutionNotes,
    });
  }

  for (const r of tournamentRows || []) {
    merged.push({
      uid: `TOURNAMENT-${r.id}`,
      source: 'TOURNAMENT',
      rawId: String(r.id),
      title: r.tournament?.tournamentName || 'Tournament dispute',
      subtitle: `Tournament · Report #${r.reportNumber}`,
      reason: String(r.reason).replace(/_/g, ' '),
      details: r.description || '',
      receivedAt: r.createdAt,
      statusLabel:
        r.status === 'RESOLVED'
          ? 'Resolved'
          : r.status === 'DISMISSED'
          ? 'Dismissed'
          : r.status === 'INVESTIGATING'
          ? 'In Review'
          : 'Open',
      notes: r.adminResolutionNotes,
    });
  }

  merged.sort(
    (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
  );
  return { reports: merged, unavailable };
}

export default function ReportsPage() {
  const {
    data: { reports, unavailable },
    error,
    loading,
    reload: fetchAllReports,
  } = useResource(loadReports, NO_REPORTS);
  const loadProblem =
    error ||
    (unavailable.length > 0
      ? `Reports about ${unavailable.join(' and ')} items could not be loaded, so this list is incomplete.`
      : null);
  const [selectedReport, setSelectedReport] = useState<UnifiedReport | null>(null);
  const [nextDecision, setNextDecision] = useState<'RESOLVED' | 'DISMISSED' | 'IN_REVIEW'>('RESOLVED');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return iso?.slice(0, 10) || '—';
    }
  };

  const handleOpenReview = (r: UnifiedReport) => {
    setSelectedReport(r);
    setNotes(r.notes || '');
    setNextDecision(r.statusLabel === 'Dismissed' ? 'DISMISSED' : 'RESOLVED');
  };

  const handleSaveDecision = async () => {
    if (!selectedReport) return;
    setSubmitting(true);
    try {
      if (selectedReport.source === 'PLATFORM') {
        const mapped =
          nextDecision === 'RESOLVED'
            ? 'resolved'
            : nextDecision === 'DISMISSED'
            ? 'dismissed'
            : 'reviewing';
        await platformAdminApi.updatePlatformReport(selectedReport.rawId, {
          status: mapped,
          moderatorNote: notes,
        });
      } else if (selectedReport.source === 'TEAM') {
        await adminApi.updateReport(selectedReport.rawId, {
          status: nextDecision,
          resolutionNotes: notes,
        });
      } else {
        const mapped =
          nextDecision === 'RESOLVED'
            ? 'RESOLVED'
            : nextDecision === 'DISMISSED'
            ? 'DISMISSED'
            : 'INVESTIGATING';
        await tournamentAdminApi.resolveReport(selectedReport.rawId, notes, mapped);
      }

      showToast('Report status updated');
      setSelectedReport(null);
      await fetchAllReports();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell breadcrumbs={[{ label: 'Reports' }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-strong px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Reports &amp; moderation
        </h1>
        <p className="text-sm text-muted mt-1">
          Review concerns across posts, teams and tournaments.
        </p>
      </div>

      <LoadError message={loadProblem} onRetry={fetchAllReports} />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle border-b border-line text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-6 py-3.5">REPORTED ITEM</th>
                <th className="px-6 py-3.5">REASON</th>
                <th className="px-6 py-3.5">RECEIVED</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    Loading reports…
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    {loadProblem ? 'Reports could not be loaded.' : 'No moderation reports filed.'}
                  </td>
                </tr>
              ) : (
                reports.map((r) => {
                  const statusColor =
                    r.statusLabel === 'Resolved'
                      ? 'text-accent'
                      : r.statusLabel === 'Dismissed'
                      ? 'text-muted'
                      : 'text-warning';
                  return (
                    <tr key={r.uid} className="hover:bg-subtle transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-ink">{r.title}</p>
                        <p className="text-[11px] text-muted mt-0.5">{r.subtitle}</p>
                      </td>
                      <td className="px-6 py-4 text-ink-soft capitalize">
                        {r.reason.toLowerCase()}
                      </td>
                      <td className="px-6 py-4 text-ink-soft">{formatDate(r.receivedAt)}</td>
                      <td className={`px-6 py-4 font-semibold ${statusColor}`}>
                        {r.statusLabel}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenReview(r)}
                          className="rounded-lg border border-line bg-surface hover:bg-subtle px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors"
                        >
                          Review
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

      {/* Review Report Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4">
          <div className="w-full max-w-lg rounded-xl border border-line bg-surface p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-warning">
                  {selectedReport.subtitle}
                </p>
                <h2 className="text-base font-bold text-ink mt-0.5">
                  {selectedReport.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-1 rounded-md text-muted hover:bg-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-subtle border border-line p-3.5 text-xs space-y-1 text-ink-soft">
              <p className="font-semibold text-ink capitalize">
                Reason: {selectedReport.reason.toLowerCase()}
              </p>
              {selectedReport.details && selectedReport.details !== selectedReport.reason && (
                <p>{selectedReport.details}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Decision
              </label>
              <select
                value={nextDecision}
                onChange={(e) => setNextDecision(e.target.value as typeof nextDecision)}
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink"
              >
                <option value="IN_REVIEW">Keep under review</option>
                <option value="RESOLVED">Resolve report</option>
                <option value="DISMISSED">Dismiss report</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">
                Moderator notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Include context and reason for this moderation action..."
                className="w-full rounded-lg border border-line px-3 py-2 text-xs text-ink"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink-soft"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveDecision}
                className="rounded-lg bg-strong hover:bg-strong-hover disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
              >
                {submitting ? 'Saving…' : 'Save decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
