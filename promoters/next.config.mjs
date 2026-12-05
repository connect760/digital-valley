/** @type {import('next').NextConfig} */
export default {
  basePath: '/promoters',
  serverExternalPackages: ['pg'],
  // The main site (www.digitalvalley.space) proxies /promoters/* to this app, so form posts arrive from that origin.
  experimental: { serverActions: { allowedOrigins: (process.env.ALLOWED_ORIGINS || 'www.digitalvalley.space,digitalvalley.space').split(',') } },
  // Links to the singular /promoter also work.
  async redirects() {
    return [
      { source: '/promoter', destination: '/promoters', permanent: true, basePath: false },
      { source: '/promoter/:path*', destination: '/promoters/:path*', permanent: true, basePath: false },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
};
