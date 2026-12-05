/** @type {import('next').NextConfig} */
export default {
  basePath: '/godi',
  serverExternalPackages: ['pg'],
  experimental: { serverActions: { bodySizeLimit: '3mb', allowedOrigins: (process.env.ALLOWED_ORIGINS || 'www.digitalvalley.space,digitalvalley.space').split(',') } },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    ] }];
  },
};
