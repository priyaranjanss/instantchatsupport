/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production'

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Vercel packages the standalone server (`npm run package`). Netlify's Next
  // runtime publishes the default build; standalone there fails the deploy.
  // NETLIFY is set only on Netlify, so the Vercel build is unchanged.
  output: process.env.NETLIFY ? undefined : 'standalone',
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
  // The plugin download reads these files at request time, so they must ship with the function.
  outputFileTracingIncludes: {
    '/api/chatbots/[id]/wordpress-plugin': ['./wordpress-plugin/ics-widget/**/*'],
  },
  // Disable static optimization for API routes to prevent Server Action hash errors
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
  async redirects() {
    // The default Vercel address serves the same pages as the real domain, and search engines
    // had indexed those copies. Send page visits to www. API calls, the widget script and static
    // files stay put, so old embed snippets that point at this host keep working.
    const vercelHost = [{ type: 'host', value: 'instantchatsupport.vercel.app' }];
    return [
      { source: '/', has: vercelHost, destination: 'https://www.instantchatsupport.com/', permanent: true },
      {
        source: '/:path((?!api/|_next/|widget\\.js|tinymce/|favicon|icon\\.svg|inbox-sw\\.js|inbox\\.webmanifest|demo-chat\\.html|restaurant_knowledge_base\\.pdf).+)',
        has: vercelHost,
        destination: 'https://www.instantchatsupport.com/:path',
        permanent: true,
      },
      // The homepage also answers at /index; send that duplicate to the real URL.
      { source: '/index', destination: '/', permanent: true },
      { source: '/ai-chatbot-pricing-india', destination: '/chatbot-cost-in-india', permanent: true },
      { source: '/admin', destination: '/super-admin', permanent: true },
      // Old email-confirmation path (blocked by Chrome Safe Browsing). Query string is kept.
      { source: '/verification', destination: '/confirm-email', permanent: true },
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
      { source: '/dashboard/inbox', destination: '/dashboard/conversations', permanent: false },
      { source: '/dashboard/inbox/:path*', destination: '/dashboard/conversations/:path*', permanent: false },
      { source: '/privacy', destination: '/privacy-policy', permanent: true },
      { source: '/terms', destination: '/terms-of-service', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // React's dev build uses eval() to reconstruct callstacks; it is never used in production.
              `script-src 'self' ${isDev ? "'unsafe-eval'" : ''} 'unsafe-inline' https://checkout.razorpay.com https://api.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com`.replace(/\s+/g, ' '),
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              "connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.google-analytics.com https://*.google-analytics.com",
              "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
              "worker-src 'self' blob:",
              "media-src 'self' blob: data:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'self'",
            ].join('; '),
          },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com"), microphone=(self)' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
      {
        source: '/dashboard',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/dashboard/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/super-admin',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/super-admin/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/login',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/register',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/forgot-password',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/reset-password',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/confirm-email',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/verify-email',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/plans',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/my-tickets',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/my-tickets/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/submit-ticket',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/widget-preview',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/payment',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/payment/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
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

