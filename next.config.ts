import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off on purpose (#2): every DocGo page depends on the signed-in user,
  // so a cached static shell gains nothing, and keeping hidden routes alive with <Activity>
  // would keep an editor (and its autosave) mounted after the user leaves it.
  cacheComponents: false,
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
