import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Exam-prep content is read with fs at runtime too, so ship the JSON files.
  outputFileTracingIncludes: {
    "/os/exam": ["./content/exam-prep/*.json"],
    "/os/exam/**": ["./content/exam-prep/*.json"],
  },
  // The Day Log service worker must never be cached, or updates won't reach phones.
  async headers() {
    return [
      {
        source: "/daylog-sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        source: "/daylog.webmanifest",
        headers: [{ key: "Content-Type", value: "application/manifest+json" }],
      },
    ];
  },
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
