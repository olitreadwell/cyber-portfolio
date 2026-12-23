import type { NextConfig } from 'next';

// Security headers for every response.
// The Content Security Policy has two forms.
// The `/docs` route loads the Swagger interface from unpkg.
// It gets a looser policy than the app pages.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

const appCsp = [
  "default-src 'self'",
  // 'unsafe-inline' lets Next.js hydration and next-themes inline scripts
  // run under static rendering. The nonce-based strict Content Security Policy in the Next.js
  // docs is the upgrade path if pages move to dynamic rendering.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const docsCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://unpkg.com",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

// The Vercel platform build sets NEXT_ADAPTER_PATH to its own Next adapter.
// It owns the output.
// `output: 'standalone'` with that adapter makes the deployment answer 404 on every route.
// Keep standalone output for the local smoke script and the Dockerfile.
// Use it only when no adapter is present.
const standaloneOutput: Pick<NextConfig, 'output'> = process.env.NEXT_ADAPTER_PATH
  ? {}
  : { output: 'standalone' };

const nextConfig: NextConfig = {
  ...standaloneOutput,
  agentRules: false,
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1'],
  // better-sqlite3 is a native module.
  // Keep it external so the standalone build traces it with its `.node` binary.
  // Do not bundle it.
  serverExternalPackages: ['better-sqlite3'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [...securityHeaders, { key: 'Content-Security-Policy', value: appCsp }],
      },
      // Later rules override earlier ones for the same key.
      // The `/docs` rule must come after the catch-all.
      // It replaces the app Content Security Policy with the looser one.
      {
        source: '/docs',
        headers: [{ key: 'Content-Security-Policy', value: docsCsp }],
      },
    ];
  },
};

export default nextConfig;
