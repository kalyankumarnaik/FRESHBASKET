import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  transpilePackages: ['@freshbasket/ui', '@freshbasket/types'],
  images: { unoptimized: true },
};
export default nextConfig;
