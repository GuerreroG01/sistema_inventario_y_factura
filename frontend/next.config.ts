import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  turbopack: {
    root: __dirname,
  }/*,
  allowedDevOrigins: ['192.168.1.23']*/
};

export default nextConfig;
