import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(process.cwd()),
  experimental: {
    scrollRestoration: true,
  },
};

export default nextConfig;