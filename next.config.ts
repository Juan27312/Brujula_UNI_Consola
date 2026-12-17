import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/dashboard/brujula/uni",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
