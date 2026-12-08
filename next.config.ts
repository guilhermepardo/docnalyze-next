import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Dev server only trusts localhost by default; the app is opened through this hostname
  allowedDevOrigins: [process.env.LOCAL_DEVELOPMENT_URL ?? 'localhost'  ],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
