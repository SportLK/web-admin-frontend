/** In development the API runs on the computer that serves this page. */
const localApiUrl = () =>
  `http://${typeof window === 'undefined' ? 'localhost' : window.location.hostname}:3000/api/v1`;

function resolveApiUrl(): string {
  // next.config.ts refuses to build for production without this variable, so
  // the local default only ever applies to `next dev` and to tests.
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  return (configured || localApiUrl()).replace(/\/+$/, '');
}

export const API_URL = resolveApiUrl();

/** The Socket.IO server is the API host itself unless it is set separately. */
export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL?.trim().replace(/\/+$/, '') || new URL(API_URL).origin;
