import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // three ships ESM with side-effect-free modules; let Next tree-shake it properly
  transpilePackages: ["three"],
};

export default nextConfig;
