'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { PlatformUser, platformAdminApi } from '@/services/platformAdminApi';
import { X } from 'lucide-react';

export default function UsersPage() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'suspended' | 'disabled'>('ALL');
  const [selectedUser, setSelectedUser] = useState<PlatformUser | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadUsers = useCallback(async () => {
    try {
      const data = await platformAdminApi.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      showToast('Failed to load users from database');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const status = u.status || 'active';
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.displayName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, statusFilter]);

  const getInitials = (name: string) =>
    (name || 'U')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

  const getWorkspaceLabel = (u: PlatformUser) => {
    if (u.baseRole === 'ADMIN') return 'Admin';
    if (u.isTournamentOrganizer) return 'Organizer';
    if (u.isTeamManager) return 'Team Manager';
    return 'Player';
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

  const handleStatusChange = async (userId: string, nextStatus: 'active' | 'suspended' | 'disabled') => {
    setUpdatingStatus(true);
    try {
      const updated = await platformAdminApi.updateUserStatus(userId, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updated, status: nextStatus } : u)));
      setSelectedUser((prev) => (prev && prev.id === userId ? { ...prev, ...updated, status: nextStatus } : prev));
      showToast(`Account updated to ${nextStatus}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update account status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <AdminShell breadcrumbs={[{ label: 'Users' }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">User management</h1>
        <p className="text-sm text-[#64748B] mt-1">Manage accounts and workspace access.</p>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or email.."
          className="w-full sm:w-72 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#111A2B]/10 focus:border-[#111A2B]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="w-full sm:w-80 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#111A2B]/10"
        >
          <option value="ALL">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="disabled">Disabled</option>
        </select>
        <span className="text-xs text-[#64748B] sm:ml-auto whitespace-nowrap">
          {filteredUsers.length} account{filteredUsers.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Table Card */}
      <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                <th className="px-6 py-3.5">USER</th>
                <th className="px-6 py-3.5">WORKSPACE</th>
                <th className="px-6 py-3.5">JOINED</th>
                <th className="px-6 py-3.5">STATUS</th>
                <th className="px-6 py-3.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
                    Loading live accounts…
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#64748B]">
                    No accounts match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const display = u.displayName || u.fullName || 'User';
                  const statusLabel =
                    u.status === 'suspended'
                      ? 'Suspended'
                      : u.status === 'disabled'
                      ? 'Disabled'
                      : 'Active';
                  const statusColor =
                    u.status === 'suspended'
                      ? 'text-amber-600'
                      : u.status === 'disabled'
                      ? 'text-rose-600'
                      : 'text-[#4D7C0F]';

                  return (
                    <tr key={u.id} className="hover:bg-[#FAFBFD] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#E9EEF5] text-[#334155] font-semibold text-[11px] flex items-center justify-center shrink-0">
                            {getInitials(display)}
                          </div>
                          <div>
                            <p className="font-semibold text-[#0F172A]">{display}</p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#334155]">{getWorkspaceLabel(u)}</td>
                      <td className="px-6 py-4 text-[#334155]">{formatDate(u.createdAt)}</td>
                      <td className={`px-6 py-4 font-semibold ${statusColor}`}>{statusLabel}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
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

      {/* Manage User Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#EAEDF1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {selectedUser.displayName || selectedUser.fullName}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1 rounded-md text-[#64748B] hover:bg-[#F3F5F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg bg-[#F8FAFC] border border-[#EEF1F5] p-3.5 text-xs space-y-1.5 text-[#334155]">
              <p><span className="font-semibold text-[#0F172A]">Workspace:</span> {getWorkspaceLabel(selectedUser)}</p>
              <p><span className="font-semibold text-[#0F172A]">Roles:</span> {(selectedUser.roles || ['player']).join(', ')}</p>
              <p><span className="font-semibold text-[#0F172A]">City:</span> {selectedUser.city || 'Not specified'}</p>
              <p><span className="font-semibold text-[#0F172A]">Joined:</span> {formatDate(selectedUser.createdAt)}</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Account status
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['active', 'suspended', 'disabled'] as const).map((st) => {
                  const active = (selectedUser.status || 'active') === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus || selectedUser.baseRole === 'ADMIN'}
                      onClick={() => handleStatusChange(selectedUser.id, st)}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize border transition-colors ${
                        active
                          ? 'bg-[#111A2B] text-white border-[#111A2B]'
                          : 'bg-white text-[#334155] border-[#E2E6EC] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
              {selectedUser.baseRole === 'ADMIN' && (
                <p className="text-[11px] text-[#64748B] mt-2">
                  Administrator accounts cannot be suspended from the directory.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
