import type { NextConfig } from "next";

// Experimental cache/PPR features (cacheComponents, partialPrefetching) are
// intentionally left disabled so that cookie-based Supabase auth (dynamic
// per-request rendering) behaves predictably across the dashboard and
// grievance workflow pages. The Turbopack CSS rule is required for
// Tailwind CSS v4 to process styles under Next.js's default bundler.
const nextConfig: NextConfig = {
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
