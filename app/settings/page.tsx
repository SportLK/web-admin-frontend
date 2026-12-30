'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import {
  DEFAULT_ALERT_PREFERENCES,
  readAlertPreferences,
  saveAlertPreferences,
} from '@/lib/alert-preferences';
import { errorMessage, signOut } from '@/lib/api';
import { platformAdminApi } from '@/services/platformAdminApi';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState('SportLK Admin');
  const [email, setEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [prefs, setPrefs] = useState(DEFAULT_ALERT_PREFERENCES);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadProfile = useCallback(async () => {
    try {
      const me = await platformAdminApi.getMe();
      setDisplayName(me.displayName || me.fullName || 'SportLK Admin');
      setEmail(me.email || '');
      setLoadError(null);
    } catch (cause) {
      setLoadError(errorMessage(cause, 'Could not load your profile.'));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => {
      setPrefs(readAlertPreferences());
      void loadProfile();
    }, 0);
    return () => clearTimeout(first);
  }, [loadProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      await platformAdminApi.updateMe({ displayName: displayName.trim() });
      window.dispatchEvent(new Event('sportlk:profile-updated'));
      showToast('Admin profile updated');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = () => {
    try {
      saveAlertPreferences(prefs);
      window.dispatchEvent(new Event('sportlk:profile-updated'));
      showToast('Preferences saved');
    } catch {
      showToast('Could not save local preferences');
    }
  };

  return (
    <AdminShell breadcrumbs={[{ label: 'Settings' }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Administration settings
        </h1>
        <p className="text-sm text-[#64748B] mt-1">Your profile and system preferences.</p>
      </div>

      <LoadError message={loadError} onRetry={loadProfile} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left: Admin Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 rounded-xl border border-[#EAEDF1] bg-white p-6 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#0F172A]">Admin profile</h2>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Display name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2.5 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#111A2B]/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Email
            </label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full rounded-lg border border-[#EAEDF1] bg-[#FAFBFD] px-3.5 py-2.5 text-xs text-[#475569]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-[#111A2B] hover:bg-[#1E293B] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
          >
            {savingProfile ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        {/* Right: Notification Preferences */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Notification preferences</h2>
          <p className="text-xs text-[#64748B]">
            Choose what lights up the alert dot on the bell. Saved in this browser.
          </p>

          <div className="divide-y divide-[#EEF1F5] border-y border-[#EEF1F5] text-xs">
            <label className="flex items-center justify-between py-3 cursor-pointer">
              <span className="text-[#334155]">New role applications</span>
              <input
                type="checkbox"
                checked={prefs.roleApplications}
                onChange={(e) => setPrefs((p) => ({ ...p, roleApplications: e.target.checked }))}
                className="w-4 h-4 accent-[#111A2B] rounded"
              />
            </label>
            <label className="flex items-center justify-between py-3 cursor-pointer">
              <span className="text-[#334155]">New content reports</span>
              <input
                type="checkbox"
                checked={prefs.contentReports}
                onChange={(e) => setPrefs((p) => ({ ...p, contentReports: e.target.checked }))}
                className="w-4 h-4 accent-[#111A2B] rounded"
              />
            </label>
            <label className="flex items-center justify-between py-3 cursor-pointer">
              <span className="text-[#334155]">Tournament alerts</span>
              <input
                type="checkbox"
                checked={prefs.tournamentAlerts}
                onChange={(e) => setPrefs((p) => ({ ...p, tournamentAlerts: e.target.checked }))}
                className="w-4 h-4 accent-[#111A2B] rounded"
              />
            </label>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleSavePrefs}
              className="w-full rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] py-2.5 text-xs font-semibold text-[#0F172A] transition-colors"
            >
              Save preferences
            </button>
            <button
              type="button"
              onClick={signOut}
              className="w-full rounded-lg border border-[#E2E6EC] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
