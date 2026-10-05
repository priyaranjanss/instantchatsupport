/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // output: 'standalone', // Standalone mode removed - CSS issues
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
    // Disable server actions to prevent hash errors
    serverActions: {
      bodySizeLimit: '2mb',
      allowedOrigins: [],
    },
  },
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist'],
  // Disable static optimization for API routes to prevent Server Action hash errors
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
  async redirects() {
    return [
      { source: '/admin', destination: '/super-admin', permanent: true },
      { source: '/admin/users', destination: '/super-admin/admins', permanent: true },
      { source: '/admin/users/:path*', destination: '/super-admin/admins/:path*', permanent: true },
      { source: '/admin/:path*', destination: '/super-admin/:path*', permanent: true },
      { source: '/super-admin/subscriptions', destination: '/super-admin/admins', permanent: true },
      { source: '/super-admin/subscriptions/:path*', destination: '/super-admin/admins', permanent: true },
      { source: '/super-admin/super-admins', destination: '/super-admin/owners', permanent: true },
      { source: '/super-admin/super-admins/:path*', destination: '/super-admin/owners/:path*', permanent: true },
      { source: '/super-admin/users', destination: '/super-admin/admins', permanent: true },
      { source: '/super-admin/users/:path*', destination: '/super-admin/admins/:path*', permanent: true },
      { source: '/api/admin/users/:path*', destination: '/api/super-admin/admins/:path*', permanent: true },
      { source: '/api/admin/:path*', destination: '/api/super-admin/:path*', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
      {
        source: '/widget.js',
        headers: [
          { key: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, X-Visitor-Token' },
          { key: 'Cache-Control', value: 'no-cache, must-revalidate' },
        ],
      },
    ];
  },
}

module.exports = nextConfig

