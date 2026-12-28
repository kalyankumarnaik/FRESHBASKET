import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@freshbasket/ui', '@freshbasket/types', '@freshbasket/validation'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
