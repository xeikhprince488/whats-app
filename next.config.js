/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  poweredByHeader: false,
  reactCompiler: true,
  
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  
  reactStrictMode: true,
};

module.exports = nextConfig;
