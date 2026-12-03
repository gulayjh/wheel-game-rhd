import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// Lets `next dev` work when opened by this computer's network address (for
// example from a phone), not only on localhost.
const ownAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4")
  .map((address) => address.address);

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ownAddresses,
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
