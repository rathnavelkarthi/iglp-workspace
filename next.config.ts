import type { NextConfig } from "next";

const nextConfig = {
  // Needed for Hostinger VPS / any Node host that runs `node server.js`.
  output: "standalone",

  // Allow large file uploads via Server Actions (default is 1MB)
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },

  // Supabase auth cookies + avatar images
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
} satisfies NextConfig;

export default nextConfig;
