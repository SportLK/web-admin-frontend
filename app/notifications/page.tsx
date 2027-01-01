'use client';

import React, { useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { AdminNotificationItem, platformAdminApi } from '@/services/platformAdminApi';
import { Plus, X } from 'lucide-react';

export default function NotificationsPage() {
  const {
    data: items,
    error,
    loading,
    reload: loadNotifications,
  } = useResource<AdminNotificationItem[]>(platformAdminApi.getAdminNotifications, []);
  const [composeOpen, setComposeOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<AdminNotificationItem | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'ALL' | 'PLAYERS' | 'MANAGERS' | 'ORGANIZERS'>('ALL');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      const res = await platformAdminApi.broadcastNotification({
        title: title.trim(),
        body: body.trim(),
        audience,
        kind: 'SYSTEM',
      });
      showToast(
        res.sentCount > 0
          ? `Notification sent to ${res.sentCount} user${res.sentCount === 1 ? '' : 's'}`
          : res.message || 'No matching users found',
      );
      setComposeOpen(false);
      setTitle('');
      setBody('');
      await loadNotifications();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send notification');
    } finally {
      setSubmitting(false);
    }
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

  return (
    <AdminShell breadcrumbs={[{ label: 'Notifications' }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-strong px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Notifications</h1>
          <p className="text-sm text-muted mt-1">
            Prepare and manage platform announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-strong hover:bg-strong-hover px-4 py-2.5 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Compose notification
        </button>
      </div>

      <LoadError message={error} onRetry={loadNotifications} />

      {/* Table Card */}
      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle border-b border-line text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                <th className="px-6 py-3.5">NOTIFICATION</th>
                <th className="px-6 py-3.5">AUDIENCE</th>
                <th className="px-6 py-3.5">DATE</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    Loading notifications…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    {error
                      ? 'Announcements could not be loaded.'
                      : 'No announcements sent yet. Use “Compose notification” to broadcast one.'}
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-subtle transition-colors">
                    <td className="px-6 py-4 font-semibold text-ink">{item.title}</td>
                    <td className="px-6 py-4 text-ink-soft">
                      {item.audience} ({item.recipientCount})
                    </td>
                    <td className="px-6 py-4 text-ink-soft">{formatDate(item.createdAt)}</td>
                    <td className="px-6 py-4 font-semibold text-accent">{item.status}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="rounded-lg border border-line bg-surface hover:bg-subtle px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors"
                      >
                        Preview
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compose Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4">
          <form
            onSubmit={handleBroadcast}
            className="w-full max-w-lg rounded-xl border border-line bg-surface p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">Compose notification</h2>
                <p className="text-xs text-muted mt-0.5">
                  Send an announcement directly to SportLK users&apos; notification inboxes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1 rounded-md text-muted hover:bg-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink"
              >
                <option value="ALL">All active users</option>
                <option value="PLAYERS">Players</option>
                <option value="MANAGERS">Team Managers</option>
                <option value="ORGANIZERS">Tournament Organizers</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">Title</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Colombo Futsal Cup registration closes soon"
                className="w-full rounded-lg border border-line px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-soft mb-1.5">Message</label>
              <textarea
                required
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the announcement message..."
                className="w-full rounded-lg border border-line px-3 py-2 text-xs text-ink"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-strong hover:bg-strong-hover disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
              >
                {submitting ? 'Sending…' : 'Send notification'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  {previewItem.audience}
                </p>
                <h2 className="text-base font-bold text-ink mt-0.5">{previewItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-md text-muted hover:bg-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-ink-soft leading-relaxed bg-subtle border border-line rounded-lg p-3.5 whitespace-pre-wrap">
              {previewItem.body}
            </p>

            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Sent {formatDate(previewItem.createdAt)}</span>
              <span>
                {previewItem.readCount} / {previewItem.recipientCount} read
              </span>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
