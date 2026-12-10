import path from "path";
import type { NextConfig } from "next";

// Hackathon setup: webpack (Turbopack hangs on this Mac), Tailwind via PostCSS.
// cacheComponents is off to avoid Suspense/caching errors in a client-heavy demo app.
const nextConfig: NextConfig = {
  // Pitch for the jury: static page in public/pitch, served at /pitch.
  async rewrites() {
    return [{ source: "/pitch", destination: "/pitch/index.html" }];
  },
  webpack: (config) => {
    // thirdweb dynamically imports @base-org/account. Webpack picks the node
    // export, which pulls optional @x402 packages this demo never installs.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@base-org/account$": path.join(process.cwd(), "node_modules/@base-org/account/dist/index.js"),
    };
    return config;
  },
};

export default nextConfig;
