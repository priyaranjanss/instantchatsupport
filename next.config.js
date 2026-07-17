/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // output: 'standalone', // Standalone mod kaldırıldı - CSS sorunları nedeniyle
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
    // Disable server actions to prevent hash errors
    serverActions: {
      bodySizeLimit: '2mb',
      allowedOrigins: [],
    },
  },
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
      { source: '/super-admin/users', destination: '/super-admin/admins', permanent: true },
      { source: '/super-admin/users/:path*', destination: '/super-admin/admins/:path*', permanent: true },
      { source: '/api/admin/users/:path*', destination: '/api/super-admin/admins/:path*', permanent: true },
      { source: '/api/admin/:path*', destination: '/api/super-admin/:path*', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Widget.js için sadece method ve header'lar (origin dinamik olarak kontrol edilecek)
        source: '/widget.js',
        headers: [
          { key: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
        ],
      },
      // API routes için CORS header'ları kaldırıldı - dinamik kontrol kullanılacak
    ];
  },
}

module.exports = nextConfig

