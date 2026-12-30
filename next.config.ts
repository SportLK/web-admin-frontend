import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants';
import { assertDeployableEnv, securityHeaders } from './lib/deployment-env';

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) assertDeployableEnv(process.env);

  return {
    poweredByHeader: false,
    async headers() {
      return [
        {
          source: '/:path*',
          headers: securityHeaders(process.env, phase === PHASE_DEVELOPMENT_SERVER),
        },
      ];
    },
  };
}
