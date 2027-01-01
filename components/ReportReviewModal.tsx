'use client';

import React, { useState } from 'react';
import {
  X,
  Flag,
  CheckCircle,
  XCircle,
  Ban,
  Clock,
  User,
} from 'lucide-react';
import { TeamReport } from '../types/team';

interface ReportReviewModalProps {
  report: TeamReport | null;
  onClose: () => void;
  onResolveReport: (reportId: string, status: TeamReport['status'], notes: string) => void;
  onTriggerTeamSuspension?: (teamId: string) => void;
}

export const ReportReviewModal: React.FC<ReportReviewModalProps> = ({
  report,
  onClose,
  onResolveReport,
  onTriggerTeamSuspension,
}) => {
  const [resolutionNotes, setResolutionNotes] = useState('');

  if (!report) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-surface rounded-3xl border border-line shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-line bg-subtle flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning flex items-center justify-center border border-warning-line shrink-0">
              <Flag className="w-5 h-5 text-warning" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-ink">Review Team Report</h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-tint text-ink-soft">
                  #{report.reportNumber}
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Reported Item: <strong>{report.teamName}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-faint hover:text-ink hover:bg-tint rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          {/* Metadata Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-subtle border border-line">
              <span className="text-[10px] uppercase font-bold text-faint block mb-1">
                Violation Type
              </span>
              <span className="font-semibold text-ink block">{report.reason}</span>
            </div>
            <div className="p-3 rounded-xl bg-subtle border border-line">
              <span className="text-[10px] uppercase font-bold text-faint block mb-1">
                Received Date
              </span>
              <span className="font-semibold text-ink block flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-faint" />
                {report.receivedDate}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-faint block mb-0.5">
                Submitted By
              </span>
              <span className="font-bold text-ink flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-faint" />
                {report.reportedBy} ({report.reporterRole})
              </span>
            </div>
            <span
              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                report.severity === 'High'
                  ? 'bg-danger-soft text-danger border border-danger-line'
                  : report.severity === 'Medium'
                  ? 'bg-warning-soft text-warning border border-warning-line'
                  : 'bg-info-soft text-info border border-info-line'
              }`}
            >
              {report.severity} Severity
            </span>
          </div>

          {/* Description */}
          <div className="p-3.5 rounded-xl bg-surface border border-line">
            <span className="text-[10px] uppercase font-bold text-faint block mb-1">
              Report Details & Specifics
            </span>
            <p className="text-ink-soft leading-relaxed">{report.details}</p>
          </div>

          {/* Resolution Notes Input */}
          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Admin Resolution Remarks
            </label>
            <textarea
              rows={2}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Record findings, warnings issued, or dismissal reason..."
              className="w-full text-xs rounded-xl border border-line-strong p-2.5 text-ink focus:outline-hidden focus:ring-2 focus:ring-lime-500/20 focus:border-zinc-800 transition-colors resize-none"
            />
          </div>

          {/* Action Resolution Buttons */}
          <div className="pt-2 border-t border-line space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onResolveReport(report.id, 'Dismissed', resolutionNotes || 'Dismissed as unfounded');
                  onClose();
                }}
                className="flex-1 py-2 px-3 rounded-xl border border-line text-ink-soft hover:bg-subtle font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5 text-muted" />
                Dismiss Report
              </button>

              <button
                type="button"
                onClick={() => {
                  onResolveReport(
                    report.id,
                    'Resolved',
                    resolutionNotes || 'Official warning dispatched to team manager'
                  );
                  onClose();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-accent-bright hover:bg-accent-bright text-ink font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <CheckCircle className="w-3.5 h-3.5 text-ink" />
                Mark Resolved
              </button>
            </div>

            {onTriggerTeamSuspension && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerTeamSuspension(report.teamId);
                }}
                className="w-full py-2 px-3 rounded-xl bg-danger-soft border border-danger-line text-danger hover:bg-danger-soft font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
                Escalate & Suspend Team
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
