'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { AdminNotificationItem, platformAdminApi } from '@/services/platformAdminApi';
import { Plus, X } from 'lucide-react';

export default function NotificationsPage() {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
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

  const loadNotifications = useCallback(async () => {
    try {
      const data = await platformAdminApi.getAdminNotifications();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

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
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Notifications</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Prepare and manage platform announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#111A2B] hover:bg-[#1E293B] px-4 py-2.5 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Compose notification
        </button>
      </div>

      {/* Table Card */}
      <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                <th className="px-6 py-3.5">NOTIFICATION</th>
                <th className="px-6 py-3.5">AUDIENCE</th>
                <th className="px-6 py-3.5">DATE</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
                    Loading notifications…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
                    No announcements sent yet. Use &ldquo;Compose notification&rdquo; to broadcast one.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="px-6 py-4 font-semibold text-[#0F172A]">{item.title}</td>
                    <td className="px-6 py-4 text-[#334155]">
                      {item.audience} ({item.recipientCount})
                    </td>
                    <td className="px-6 py-4 text-[#334155]">{formatDate(item.createdAt)}</td>
                    <td className="px-6 py-4 font-semibold text-[#4D7C0F]">{item.status}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleBroadcast}
            className="w-full max-w-lg rounded-xl border border-[#EAEDF1] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Compose notification</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Send an announcement directly to SportLK users&apos; notification inboxes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="p-1 rounded-md text-[#64748B] hover:bg-[#F3F5F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as any)}
                className="w-full rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs text-[#0F172A]"
              >
                <option value="ALL">All active users</option>
                <option value="PLAYERS">Players</option>
                <option value="MANAGERS">Team Managers</option>
                <option value="ORGANIZERS">Tournament Organizers</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">Title</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Colombo Futsal Cup registration closes soon"
                className="w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">Message</label>
              <textarea
                required
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the announcement message..."
                className="w-full rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs text-[#0F172A]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="rounded-lg border border-[#E2E6EC] px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#111A2B] hover:bg-[#1E293B] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
              >
                {submitting ? 'Sending…' : 'Send notification'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#EAEDF1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {previewItem.audience}
                </p>
                <h2 className="text-base font-bold text-[#0F172A] mt-0.5">{previewItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-md text-[#64748B] hover:bg-[#F3F5F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#334155] leading-relaxed bg-[#F8FAFC] border border-[#EEF1F5] rounded-lg p-3.5 whitespace-pre-wrap">
              {previewItem.body}
            </p>

            <div className="flex items-center justify-between text-[11px] text-[#64748B]">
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
