import type { NextConfig } from "next";

// No custom output mode — deploying on Vercel, which has its own build/
// output pipeline and expects the default Next.js build format. (An
// earlier, now-unused Dockerfile for self-hosting wanted
// `output: "standalone"`; that setting actively breaks Vercel's build, so
// it must not come back unless this app moves off Vercel again.)
const nextConfig: NextConfig = {};

export default nextConfig;
