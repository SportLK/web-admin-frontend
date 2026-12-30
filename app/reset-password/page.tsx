'use client';

import { FormEvent, useState, useSyncExternalStore } from 'react';
import { CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/lib/api';

const noUpdates = () => () => undefined;
const tokenInAddress = () => new URLSearchParams(window.location.search).get('token') ?? '';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Null until the page runs in the browser: the prerendered page cannot know the address.
  const token = useSyncExternalStore<string | null>(noUpdates, tokenInAddress, () => null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('This reset link is missing its token. Request a new link from the SportLK app.');
      return;
    }
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match. Please check them and try again.');
      return;
    }

    setBusy(true);
    try {
      const result = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      }, '');
      setMessage(result.message);
      setPassword('');
      setConfirmPassword('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reset your password. Request a new link and try again.');
    } finally {
      setBusy(false);
    }
  }

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10';

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f6f8] px-4 py-10 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-40 h-96 w-96 rounded-full bg-amber-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 h-[30rem] w-[30rem] rounded-full bg-blue-200/40 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_100px_-45px_rgba(15,23,42,.35)] lg:grid-cols-[.9fr_1.1fr]">
        <section className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-[#17253a] p-10 text-white lg:flex xl:p-14">
          <div aria-hidden="true" className="absolute -right-24 -top-20 h-80 w-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-24 h-80 w-80 rounded-full border border-amber-300/20" />
          <div aria-hidden="true" className="absolute bottom-8 right-8 h-48 w-48 rounded-full bg-amber-300/10 blur-2xl" />

          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/40 bg-white/5 text-2xl font-black italic text-amber-300">S</div>
            <div>
              <div className="text-lg font-extrabold tracking-tight">Sport<span className="text-amber-300">LK</span></div>
              <div className="mt-0.5 text-[9px] font-bold tracking-[.24em] text-slate-400">YOUR GAME. YOUR PEOPLE.</div>
            </div>
          </div>

          <div className="relative max-w-sm">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300 text-[#17253a] shadow-lg shadow-black/20">
              <LockKeyhole size={25} strokeWidth={2.2} />
            </div>
            <p className="mb-3 text-xs font-extrabold uppercase tracking-[.2em] text-amber-300">Account security</p>
            <h2 className="text-4xl font-extrabold leading-[1.12] tracking-tight">A fresh start, with a stronger password.</h2>
            <p className="mt-5 text-sm leading-7 text-slate-300">Choose a password you haven’t used before. Your reset link expires after 30 minutes for your protection.</p>
          </div>

          <div className="relative flex items-center gap-2 text-xs font-medium text-slate-400">
            <ShieldCheck size={16} className="text-amber-300" />
            Your account details stay protected.
          </div>
        </section>

        <section className="flex min-h-[600px] flex-col justify-center px-6 py-10 sm:px-12 lg:px-14 xl:px-16">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#17253a] text-xl font-black italic text-amber-300">S</div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[#17253a]">Sport<span className="text-amber-600">LK</span></div>
              <div className="mt-0.5 text-[9px] font-bold tracking-[.2em] text-slate-400">ACCOUNT SECURITY</div>
            </div>
          </div>

          {message ? (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={34} />
              </div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[.2em] text-emerald-700">Password updated</p>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#17253a]">You’re all set.</h1>
              <p role="status" className="mx-auto mt-4 max-w-sm text-sm leading-6 text-slate-500">{message} Return to the SportLK app and sign in with your new password.</p>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="mb-3 text-xs font-extrabold uppercase tracking-[.2em] text-amber-700">Password recovery</p>
                <h1 className="text-3xl font-extrabold tracking-tight text-[#17253a] sm:text-[2.15rem]">Set a new password</h1>
                <p className="mt-3 text-sm leading-6 text-slate-500">Create a new password for your SportLK account. Use at least 8 characters.</p>
              </div>

              {token === '' && (
                <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800">
                  This reset link is missing its token. Request a new link from the SportLK app.
                </div>
              )}
              {error && (
                <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800">
                  {error}
                </div>
              )}

              <form onSubmit={submit} className="space-y-5">
                <label className="block text-sm font-bold text-slate-700">
                  New password
                  <span className="relative mt-2 block">
                    <input
                      required
                      minLength={8}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="At least 8 characters"
                      className={inputClass}
                    />
                    <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-slate-700">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>

                <label className="block text-sm font-bold text-slate-700">
                  Confirm new password
                  <span className="relative mt-2 block">
                    <input
                      required
                      minLength={8}
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Enter the password again"
                      className={inputClass}
                    />
                    <button type="button" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-slate-700">
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={busy || token === ''}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#17253a] px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-[#17253a]/15 transition hover:bg-[#223650] focus:outline-none focus:ring-4 focus:ring-amber-400/30 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? 'Updating password…' : <><LockKeyhole size={17} /> Update password</>}
                </button>
              </form>

              <p className="mt-7 text-center text-xs leading-5 text-slate-400">The reset link expires 30 minutes after it was requested.</p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
