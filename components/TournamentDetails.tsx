'use client';

import React, { useCallback } from 'react';
import Image from 'next/image';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { tournamentAdminApi } from '@/services/tournamentAdminApi';
import { AdminTournament } from '@/types/tournamentAdmin';

const ENTRY = { CONFIRMED: 'Confirmed', PAYMENT_PENDING: 'Waiting for the organizer', DISQUALIFIED: 'Disqualified' };

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase text-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold text-ink break-words">{children}</dd>
    </div>
  );
}

/** Everything the organizer entered, who the organizer is, and the teams that entered. */
export function TournamentDetails({ tournament: t, formatDate }: { tournament: AdminTournament; formatDate: (iso?: string) => string }) {
  const load = useCallback(() => tournamentAdminApi.getTournament(t.id), [t.id]);
  const { data: detail, error, loading, reload } = useResource<AdminTournament | null>(load, null);
  const entries = detail?.registrations ?? [];
  const fee = Number(t.registrationFee || 0);
  const organizer = t.organizer;

  return (
    <div className="space-y-4 text-xs text-ink-soft">
      {t.bannerImageUrl && (
        <Image src={t.bannerImageUrl} alt="" width={640} height={240} unoptimized className="h-44 w-full rounded-lg border border-line object-cover" />
      )}
      {t.description && <p className="whitespace-pre-line leading-relaxed">{t.description}</p>}

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 rounded-lg bg-subtle border border-line p-3.5">
        <Fact label="Format">{t.tournamentFormat.replace(/_/g, ' ')}</Fact>
        <Fact label="Venue / City">{[t.venue?.venueName, t.venue?.city || t.city].filter(Boolean).join(', ') || 'Not set'}</Fact>
        <Fact label="Dates">{formatDate(t.startDate)} – {formatDate(t.endDate)}</Fact>
        <Fact label="Start time">{t.startTime || 'Not set'}</Fact>
        <Fact label="Registration closes">{t.registrationDeadline ? formatDate(t.registrationDeadline) : 'No deadline'}</Fact>
        <Fact label="Teams">{t.minParticipatingTeams} to {t.maxParticipatingTeams}</Fact>
        <Fact label="Entry fee">{fee > 0 ? `LKR ${fee.toLocaleString()}` : 'Free'}</Fact>
        <Fact label="Prize">{t.prizePool || 'Not set'}</Fact>
        <Fact label="Created">{formatDate(t.createdAt)}</Fact>
      </dl>

      <section className="rounded-lg border border-line p-3.5">
        <h3 className="font-semibold text-ink">Organizer</h3>
        <p className="mt-1">{organizer?.displayName || organizer?.fullName || 'Unknown'}</p>
        {organizer?.email && <p className="text-muted">{organizer.email}{organizer.phoneNumber ? ` · ${organizer.phoneNumber}` : ''}</p>}
      </section>

      {t.rules && (
        <section className="rounded-lg border border-line p-3.5">
          <h3 className="font-semibold text-ink">Rules</h3>
          <p className="mt-1 whitespace-pre-line leading-relaxed">{t.rules}</p>
        </section>
      )}

      <section className="rounded-lg border border-line p-3.5">
        <h3 className="font-semibold text-ink">Teams entered{detail ? ` (${entries.length})` : ''}</h3>
        <LoadError message={error} onRetry={reload} />
        {loading ? (
          <p className="mt-1 text-muted">Loading teams…</p>
        ) : !error && entries.length === 0 ? (
          <p className="mt-1 text-muted">No team has entered yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="truncate font-medium text-ink">{entry.team?.teamName ?? 'Team'}</span>
                <span className="shrink-0 text-muted">{ENTRY[entry.registrationStatus]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
