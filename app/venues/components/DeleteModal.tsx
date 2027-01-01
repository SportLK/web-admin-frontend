'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { Venue } from '../../types';

interface DeleteModalProps {
  venue: Venue | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteModal: React.FC<DeleteModalProps> = ({ venue, onClose, onConfirm }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!venue) return null;

  const handleConfirm = async () => {
    try {
      setLoading(true);
      setError(null);
      await onConfirm();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause, 'Failed to deactivate venue'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-strong/50 backdrop-blur-xs">
      <div className="bg-surface rounded-2xl border border-line shadow-xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="w-12 h-12 rounded-xl bg-danger-soft text-danger flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-ink mb-1">
          Deactivate Sports Ground?
        </h3>
        <p className="text-xs text-muted leading-relaxed mb-6">
          Are you sure you want to deactivate <strong className="text-ink">{venue.venueName}</strong>? This ground will be hidden from the active tournament catalog and mobile spatial search.
        </p>

        {error && (
          <p role="alert" className="mb-4 text-xs font-semibold text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-xs font-bold text-ink-soft hover:bg-tint transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-danger-solid hover:bg-danger-solid-hover text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-50"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Deactivate Ground</span>
          </button>
        </div>
      </div>
    </div>
  );
};
