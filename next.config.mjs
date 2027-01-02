/* Sent with every page and API response. Scripts and styles are left out of
   the policy on purpose: Next inlines both, and allowing them properly needs a
   per-request nonce, which would turn every static page into a dynamic one.
   Files served straight from Cloudflare's edge read public/_headers instead. */
const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'" },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      /* /vault sets its own, stricter versions of these two. */
      {
        source: '/((?!vault).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'gauravspace.com' }],
        destination: 'https://www.gauravspace.com/:path*',
        permanent: true,
      },
      { source: '/learning/learning', destination: '/learning', permanent: false },
    ];
  },
};

export default nextConfig;
