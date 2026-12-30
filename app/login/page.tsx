'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';
import { clearAdminSession, storeAdminSession } from '@/lib/admin-auth';

type Session = {
  accessToken: string;
  refreshToken: string;
  user: { roles: string[] };
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    clearAdminSession();
    try {
      const session = await apiRequest<Session>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }, '');
      if (!session.user?.roles?.includes('admin')) {
        throw new Error('This account does not have admin access.');
      }
      storeAdminSession(session.accessToken, session.refreshToken);
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-5">
      <form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-2xl border border-[#EAEDF1] bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-11 h-11 rounded-xl bg-white border border-[#EAEDF1] overflow-hidden flex items-center justify-center shrink-0">
            <Image src="/logo.jpeg" alt="SportLK" width={44} height={44} className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">SportLK</h1>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4D7C0F]">Administration</p>
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">Sign in to workspace</h2>
          <p className="mt-1 text-sm text-[#64748B]">Enter your administrator credentials to continue.</p>
        </div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#475569]">Email
          <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#E2E6EC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#111A2B] focus:outline-none focus:ring-2 focus:ring-[#111A2B]/10" />
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#475569]">Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#E2E6EC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#111A2B] focus:outline-none focus:ring-2 focus:ring-[#111A2B]/10" />
        </label>
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#111A2B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
