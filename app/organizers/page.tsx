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
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            {toastMessage}
          </div>
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Role applications
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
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
            className="w-full sm:w-72 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#111A2B]"
          />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full sm:w-96 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A]"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {/* Table Card */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                  <th className="px-6 py-3.5">APPLICANT</th>
                  <th className="px-6 py-3.5">REQUESTED ROLE</th>
                  <th className="px-6 py-3.5">SUBMITTED</th>
                  <th className="px-6 py-3.5">STATUS</th>
                  <th className="px-6 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F5] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
                      Loading applications…
                    </td>
                  </tr>
                ) : filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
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
                        ? 'text-[#4D7C0F]'
                        : app.status === 'REJECTED'
                        ? 'text-rose-600'
                        : 'text-[#B45309]';

                    return (
                      <tr key={app.id} className="hover:bg-[#FAFBFD] transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#E9EEF5] text-[#334155] font-semibold text-[11px] flex items-center justify-center shrink-0">
                              {getInitials(applicantName)}
                            </div>
                            <div>
                              <p className="font-semibold text-[#0F172A]">{applicantName}</p>
                              <p className="text-[11px] text-[#64748B] mt-0.5">
                                {app.organization || 'Player account'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-[#334155]">{roleLabel}</td>
                        <td className="px-6 py-4 text-[#334155]">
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
                            className="rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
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
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#EAEDF1] max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#EEF1F5] pb-3">
              <div>
                <p className="text-[10.5px] font-semibold text-[#4D7C0F] uppercase tracking-wider">
                  {reviewModalApp.requestedRole === 'TEAM_MANAGER'
                    ? 'TEAM MANAGER APPLICATION'
                    : 'TOURNAMENT ORGANIZER APPLICATION'}
                </p>
                <h3 className="text-base font-bold text-[#0F172A] mt-0.5">
                  {reviewModalApp.organization || reviewModalApp.user?.displayName || reviewModalApp.user?.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="p-1 rounded-md text-[#64748B] hover:bg-[#F3F5F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] p-3.5 rounded-lg border border-[#EEF1F5]">
              <div>
                <span className="text-[#94A3B8] block text-[10px] uppercase font-semibold">
                  Applicant
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {reviewModalApp.user?.displayName || reviewModalApp.user?.fullName}
                </span>
              </div>
              <div>
                <span className="text-[#94A3B8] block text-[10px] uppercase font-semibold">
                  Email
                </span>
                <span className="font-semibold text-[#0F172A] truncate block">
                  {reviewModalApp.user?.email}
                </span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider block mb-1">
                Experience &amp; Background
              </span>
              <p className="text-xs text-[#334155] leading-relaxed bg-[#F8FAFC] p-3.5 rounded-lg border border-[#EEF1F5] whitespace-pre-line">
                {reviewModalApp.experience || 'No additional notes provided.'}
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#334155] block mb-1.5">
                Review feedback
              </label>
              <textarea
                rows={2}
                value={adminFeedback}
                onChange={(e) => setAdminFeedback(e.target.value)}
                placeholder="Optional feedback sent to the applicant..."
                className="w-full rounded-lg border border-[#E2E6EC] p-3 text-xs text-[#0F172A]"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#EEF1F5]">
              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="rounded-lg border border-[#E2E6EC] px-4 py-2 text-xs font-semibold text-[#334155]"
              >
                Close
              </button>

              {reviewModalApp.status === 'PENDING' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReview('REJECTED')}
                  disabled={isSubmitting}
                  className="rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 px-4 py-2 text-xs font-semibold"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => handleReview('APPROVED')}
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#111A2B] hover:bg-[#1E293B] text-white px-4 py-2 text-xs font-semibold"
                >
                  Approve access
                </button>
              </div>
              ) : (
                <span className="text-xs font-semibold text-[#64748B]">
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
