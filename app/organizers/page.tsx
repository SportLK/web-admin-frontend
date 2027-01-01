'use client';

import React, { useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { tournamentAdminApi } from '@/services/tournamentAdminApi';
import { AdminOrganizerApplication } from '@/types/tournamentAdmin';
import { X } from 'lucide-react';

export default function RoleApplicationsPage() {
  const {
    data: applications,
    error: loadError,
    loading,
    reload: loadApplications,
  } = useResource<AdminOrganizerApplication[]>(tournamentAdminApi.getOrganizerApplications, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [reviewModalApp, setReviewModalApp] = useState<AdminOrganizerApplication | null>(null);
  const [adminFeedback, setAdminFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredApplications = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return applications.filter((app) => {
      const matchStatus = selectedStatus === 'ALL' || app.status === selectedStatus;
      const matchQuery =
        !q ||
        app.organization.toLowerCase().includes(q) ||
        (app.user?.displayName && app.user.displayName.toLowerCase().includes(q)) ||
        (app.user?.fullName && app.user.fullName.toLowerCase().includes(q)) ||
        (app.user?.email && app.user.email.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [applications, selectedStatus, searchQuery]);

  const handleReview = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!reviewModalApp) return;
    setIsSubmitting(true);
    try {
      await tournamentAdminApi.reviewOrganizerApplication(
        reviewModalApp.id,
        decision,
        adminFeedback,
      );
      showToast(
        decision === 'APPROVED'
          ? 'Role application approved'
          : 'Role application declined',
      );
      setReviewModalApp(null);
      setAdminFeedback('');
      await loadApplications();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to review application');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = (name?: string) =>
    (name || 'SP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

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

  return (
    <>
      <AdminShell breadcrumbs={[{ label: 'Role applications' }]}>
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-strong px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            {toastMessage}
          </div>
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Role applications
          </h1>
          <p className="text-sm text-muted mt-1">
            Review requests before granting additional workspace access.
          </p>
        </div>

        <LoadError message={loadError} onRetry={loadApplications} />

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search applicants..."
            className="w-full sm:w-72 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs text-ink placeholder:text-faint focus:outline-none focus:border-ink"
          />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full sm:w-96 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {/* Table Card */}
        <div className="rounded-xl border border-line bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle border-b border-line text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-6 py-3.5">APPLICANT</th>
                  <th className="px-6 py-3.5">REQUESTED ROLE</th>
                  <th className="px-6 py-3.5">SUBMITTED</th>
                  <th className="px-6 py-3.5">STATUS</th>
                  <th className="px-6 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted">
                      Loading applications…
                    </td>
                  </tr>
                ) : filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted">
                      {loadError && applications.length === 0
                        ? 'Applications could not be loaded.'
                        : 'No role applications found.'}
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => {
                    const applicantName =
                      app.user?.displayName || app.user?.fullName || 'Applicant';
                    const roleLabel =
                      app.requestedRole === 'TEAM_MANAGER'
                        ? 'Team Manager'
                        : 'Tournament Organizer';
                    const statusLabel =
                      app.status === 'PENDING'
                        ? 'Pending'
                        : app.status === 'APPROVED'
                        ? 'Approved'
                        : 'Rejected';
                    const statusColor =
                      app.status === 'APPROVED'
                        ? 'text-accent'
                        : app.status === 'REJECTED'
                        ? 'text-danger'
                        : 'text-warning';

                    return (
                      <tr key={app.id} className="hover:bg-subtle transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-tint text-ink-soft font-semibold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(applicantName)}
                            </div>
                            <div>
                              <p className="font-semibold text-ink">{applicantName}</p>
                              <p className="text-[11px] text-muted mt-0.5">
                                {app.organization || 'Player account'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-ink-soft">{roleLabel}</td>
                        <td className="px-6 py-4 text-ink-soft">
                          {formatDate(app.createdAt)}
                        </td>
                        <td className={`px-6 py-4 font-semibold ${statusColor}`}>
                          {statusLabel}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setReviewModalApp(app);
                              setAdminFeedback(app.adminFeedback || '');
                            }}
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
      </AdminShell>

      {reviewModalApp && (
        <div className="fixed inset-0 z-50 bg-scrim flex items-center justify-center p-4">
          <div className="bg-surface rounded-xl border border-line max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-line pb-3">
              <div>
                <p className="text-[10.5px] font-semibold text-accent uppercase tracking-wider">
                  {reviewModalApp.requestedRole === 'TEAM_MANAGER'
                    ? 'TEAM MANAGER APPLICATION'
                    : 'TOURNAMENT ORGANIZER APPLICATION'}
                </p>
                <h3 className="text-base font-bold text-ink mt-0.5">
                  {reviewModalApp.organization || reviewModalApp.user?.displayName || reviewModalApp.user?.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="p-1 rounded-md text-muted hover:bg-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-subtle p-3.5 rounded-lg border border-line">
              <div>
                <span className="text-faint block text-[10px] uppercase font-semibold">
                  Applicant
                </span>
                <span className="font-semibold text-ink">
                  {reviewModalApp.user?.displayName || reviewModalApp.user?.fullName}
                </span>
              </div>
              <div>
                <span className="text-faint block text-[10px] uppercase font-semibold">
                  Email
                </span>
                <span className="font-semibold text-ink truncate block">
                  {reviewModalApp.user?.email}
                </span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                Experience &amp; Background
              </span>
              <p className="text-xs text-ink-soft leading-relaxed bg-subtle p-3.5 rounded-lg border border-line whitespace-pre-line">
                {reviewModalApp.experience || 'No additional notes provided.'}
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-soft block mb-1.5">
                Review feedback
              </label>
              <textarea
                rows={2}
                value={adminFeedback}
                onChange={(e) => setAdminFeedback(e.target.value)}
                placeholder="Optional feedback sent to the applicant..."
                className="w-full rounded-lg border border-line p-3 text-xs text-ink"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink-soft"
              >
                Close
              </button>

              {reviewModalApp.status === 'PENDING' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReview('REJECTED')}
                  disabled={isSubmitting}
                  className="rounded-lg border border-danger-line text-danger hover:bg-danger-soft px-4 py-2 text-xs font-semibold"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => handleReview('APPROVED')}
                  disabled={isSubmitting}
                  className="rounded-lg bg-strong hover:bg-strong-hover text-white px-4 py-2 text-xs font-semibold"
                >
                  Approve access
                </button>
              </div>
              ) : (
                <span className="text-xs font-semibold text-muted">
                  Already {reviewModalApp.status === 'APPROVED' ? 'approved' : 'declined'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
