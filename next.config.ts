import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

export default nextConfig;
