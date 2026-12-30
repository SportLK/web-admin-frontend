type Env = Record<string, string | undefined>;

const LOCAL_HOST = /^(localhost|127\.|0\.0\.0\.0|\[?::1\]?$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

/**
 * NEXT_PUBLIC_ values are baked into the bundle at build time, so a missing or
 * local address has to stop the build: it cannot be corrected afterwards.
 */
export function assertDeployableEnv(env: Env): void {
  const problems: string[] = [];
  const isHosted = Boolean(env.VERCEL) || env.STATIC_EXPORT === 'true';

  const check = (name: string, protocols: string[], required: boolean) => {
    const value = env[name]?.trim();
    if (!value) {
      if (required) problems.push(`${name} is not set.`);
      return;
    }
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      problems.push(`${name} is not a valid URL.`);
      return;
    }
    if (!isHosted) return;
    if (LOCAL_HOST.test(url.hostname)) problems.push(`${name} points to a local address (${url.hostname}).`);
    else if (!protocols.includes(url.protocol)) problems.push(`${name} must use ${protocols[0]}// on a hosted site.`);
  };

  check('NEXT_PUBLIC_API_URL', ['https:'], true);
  check('NEXT_PUBLIC_WS_URL', ['https:', 'wss:'], false);

  if (problems.length > 0) {
    throw new Error(`Cannot build the SportLK admin site:\n- ${problems.join('\n- ')}\nSee .env.example.`);
  }
}

/** Headers for every page. `connect-src` limits where a stolen token could be sent. */
export function securityHeaders(env: Env, isDev: boolean) {
  const api = new URL(env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:3000/api/v1');
  const ws = new URL(env.NEXT_PUBLIC_WS_URL?.trim() || api.origin);
  const secure = ws.protocol === 'https:' || ws.protocol === 'wss:';
  const connect = new Set([
    "'self'",
    api.origin,
    `${secure ? 'https' : 'http'}://${ws.host}`,
    `${secure ? 'wss' : 'ws'}://${ws.host}`,
    'https://nominatim.openstreetmap.org',
  ]);
  // In development the site may be opened from a phone through the computer's LAN address.
  if (isDev) ['http:', 'ws:'].forEach((source) => connect.add(source));

  const csp = [
    "default-src 'self'",
    // Next.js inlines its bootstrap scripts; the pages are static, so there is no per-request nonce.
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${[...connect].join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  ];
}
