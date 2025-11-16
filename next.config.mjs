import createNextIntlPlugin from "next-intl/plugin";

const nextConfig = {
  // Allow origins (hosts) to access the dev server's client resources when testing from
  // another machine on the LAN. Add any development hostnames/ips you use (including port).
  // This avoids the "Cross origin request detected" warning during development.
  allowedDevOrigins: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://192.168.100.226:3000',
    // also allow the 3001 port (Next sometimes picks next available port)
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://192.168.100.226:3001',
    // allow dev.motorssooq.com for testing
    'https://dev.motorssooq.com',
    // Some browsers / proxies may include an explicit port or use http during testing;
    // include common variants to avoid "Blocked cross-origin request" in dev.
    'http://dev.motorssooq.com',
    'https://dev.motorssooq.com:443'
    // If Next dev runs on a non-standard port (this project uses PORT=49160 in package.json),
    // include that explicit origin as well so proxied requests succeed.
    , 'http://dev.motorssooq.com:49160',
    'https://dev.motorssooq.com:49160'
    // Add 'https://dev.motorssooq.com' and 'http://dev.motorssooq.com' to the allowedDevOrigins array to resolve the cross-origin request issue.
    , 'https://dev.motorssooq.com',
    'http://dev.motorssooq.com'
  ],
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? true : false
  },
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      // Fix WebSocket HMR connection issues in development
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
      };
    }
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "dashboard.motorssooq.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "backend.motorssooq.com",
        pathname: "/**",
      },
    ],
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
