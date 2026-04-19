import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(process.cwd()),
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  experimental: {
    scrollRestoration: true,
  },
};

export default nextConfig;