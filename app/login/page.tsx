'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { apiRequest } from '@/lib/api';
import { clearAdminSession, storeAdminSession } from '@/lib/admin-auth';

type Session = {
  accessToken: string;
  refreshToken: string;
  user: { roles: string[] };
};

const inputClass =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] text-ink placeholder:text-faint transition-colors hover:border-line-strong focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/10';
const labelClass = 'mb-2 block text-sm font-medium text-ink-soft';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn() {
    clearAdminSession();
    const session = await apiRequest<Session>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, '');
    if (!session.user?.roles?.includes('admin')) {
      throw new Error('This account does not have admin access.');
    }
    storeAdminSession(session.accessToken, session.refreshToken);
    router.replace('/');
  }

  async function requestReset() {
    const result = await apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }, '');
    setMessage(result.message);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await (forgot ? requestReset() : signIn());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : forgot ? 'Could not send the reset link.' : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  function showForgot(next: boolean) {
    setForgot(next);
    setError('');
    setMessage('');
  }

  return (
    <div className="theme-mono grid min-h-screen bg-canvas text-ink lg:grid-cols-[1.15fr_1fr]">
      <section className="relative h-52 overflow-hidden bg-black text-white sm:h-64 lg:h-auto">
        <Image
          src="/login-sports.jpg"
          alt=""
          fill
          preload
          sizes="(min-width: 1024px) 54vw, 100vw"
          className="object-cover object-[28%_30%] grayscale"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-black/45" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/85 to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-6 sm:p-10 lg:justify-between lg:p-14">
          <p className="hidden text-lg font-bold tracking-tight lg:block">SportLK</p>
          <div className="max-w-md">
            <p className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-5xl lg:leading-[1.08]">
              Behind every great game.
            </p>
            <p className="mt-2 text-sm text-white/75 lg:mt-5 lg:text-base">Performance. Unity. Excellence.</p>
          </div>
        </div>
      </section>

      <main className="relative flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>

        <form onSubmit={submit} className="w-full max-w-sm">
          <Image src="/logo.jpeg" alt="SportLK" width={64} height={64} className="rounded-xl border border-line grayscale" />
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">{forgot ? 'Reset your password' : 'Admin Portal'}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {forgot ? 'Enter your email and we will send a link to set a new password.' : 'Sign in with your administrator account.'}
          </p>

          <div className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className={labelClass}>Email</label>
              <input
                id="email"
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
                className={inputClass}
              />
            </div>

            {!forgot && (
              <div>
                <label htmlFor="password" className={labelClass}>Password</label>
                <div className="relative">
                  <input
                    id="password"
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-muted transition-colors hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p id="login-error" role="alert" className="rounded-xl border border-line-strong bg-subtle px-4 py-3 text-sm font-medium text-ink">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-ink-soft">{message}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-strong px-4 py-3.5 text-[15px] font-semibold text-on-strong transition duration-200 hover:bg-strong-hover active:scale-[0.99] disabled:opacity-60"
            >
              {busy && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
              {forgot ? (busy ? 'Sending…' : 'Send reset link') : busy ? 'Signing in…' : 'Sign in'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => showForgot(!forgot)}
              className="mx-auto flex items-center gap-1.5 text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {forgot ? <><ArrowLeft size={15} /> Back to sign in</> : 'Forgot password?'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
