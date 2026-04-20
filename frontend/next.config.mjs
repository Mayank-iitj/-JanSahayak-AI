import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  outputFileTracingRoot: path.join(process.cwd()),
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  poweredByHeader: false,
  compress: true,
  experimental: {
    scrollRestoration: true,
  },
};

export default nextConfig;