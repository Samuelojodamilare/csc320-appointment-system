import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite is built into Node.js 22.13+; keep it out of the bundle.
  serverExternalPackages: ["node:sqlite"],
};

export default nextConfig;
