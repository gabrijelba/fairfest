import type { NextConfig } from "next";

// Hackathon setup: webpack (Turbopack hangs on this Mac), Tailwind via PostCSS.
// cacheComponents is off to avoid Suspense/caching errors in a client-heavy demo app.
const nextConfig: NextConfig = {};

export default nextConfig;
