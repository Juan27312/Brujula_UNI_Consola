import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/dashboard/brujula/uniFIM',
  trailingSlash: true,
  images: {
    unoptimized: true,  
  },
};

export default nextConfig;
