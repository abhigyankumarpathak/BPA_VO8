import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static site: `next build` writes plain HTML/CSS/JS files to `out/`, which
  // Render serves from its CDN (no server, so it never spins down). All live
  // data comes from Convex in the browser. Static export can't use a Next.js
  // server: no cookies, Server Actions, proxy/middleware, or pages for URLs
  // that weren't built ahead of time (see node_modules/next/dist/docs,
  // "Static Exports").
  output: "export",
  // Builds /feed as feed/index.html so every static host finds it.
  trailingSlash: true,
  // cacheComponents and partialPrefetching are off: Next.js doesn't support
  // them with static export yet.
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
