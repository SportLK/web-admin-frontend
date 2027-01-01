'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, Ban, ShieldAlert } from 'lucide-react';
import { errorMessage } from '../lib/api';
import { Team } from '../types/team';

interface SuspendTeamModalProps {
  team: Team | null;
  onClose: () => void;
  onConfirmSuspension: (
    teamId: string,
    reason: string,
    duration: string,
    notes: string
  ) => Promise<void>;
}

const REASONS = [
  'Misleading information / Fake roster participant',
  'Unsportsmanlike conduct during match / challenge',
  'Tournament forfeiture without advance notice',
  'Code of conduct violation',
  'Organizer dispute pending arbitration',
  'Ineligible squad age / regional criteria',
];

const DURATIONS = ['14 Days', '30 Days', '60 Days', '90 Days', 'Indefinite'];

export const SuspendTeamModal: React.FC<SuspendTeamModalProps> = ({
  team,
  onClose,
  onConfirmSuspension,
}) => {
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [duration, setDuration] = useState<string>(DURATIONS[1]);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!team) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await onConfirmSuspension(team.id, reason, duration, notes);
      onClose();
    } catch (cause) {
      setError(errorMessage(cause, 'Could not suspend the team.'));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-scrim backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-surface rounded-3xl border border-line shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-line bg-danger-soft flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-danger-soft text-danger flex items-center justify-center border border-danger-line shrink-0">
              <ShieldAlert className="w-5 h-5 text-danger" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Suspend Team Access</h3>
              <p className="text-xs text-danger">
                Action affects <strong>{team.name}</strong> and all squad activity.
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-warning-soft border border-warning-line rounded-xl p-3 text-xs text-warning flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Suspended teams cannot issue challenges, register for tournaments, or recruit new
              players until reactivated.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Violation / Reason for Suspension
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs rounded-xl border border-line-strong p-2.5 bg-surface text-ink focus:outline-hidden focus:ring-2 focus:ring-danger-solid/20 focus:border-danger-solid transition-colors"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Suspension Duration
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {DURATIONS.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`text-xs py-2 px-1 rounded-xl font-semibold border transition-all text-center ${
                    duration === d
                      ? 'bg-danger-soft border-danger-solid text-danger shadow-2xs'
                      : 'border-line text-ink-soft hover:border-line-strong hover:bg-subtle'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Administrative Remarks / Justification
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide evidence or internal notes for group audit log..."
              className="w-full text-xs rounded-xl border border-line-strong p-2.5 text-ink focus:outline-hidden focus:ring-2 focus:ring-danger-solid/20 focus:border-danger-solid transition-colors resize-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-line text-ink-soft hover:bg-tint text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-danger-solid hover:bg-danger-solid-hover text-white text-xs font-bold flex items-center gap-2 transition-colors shadow-sm disabled:opacity-50"
            >
              <Ban className="w-3.5 h-3.5" />
              {isSubmitting ? 'Applying...' : 'Confirm Suspension'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
