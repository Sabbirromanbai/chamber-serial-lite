import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;

// Makes Cloudflare bindings/env available during `next dev` when
// developing against the Workers runtime locally. No-op in production
// builds for other targets (the plain `next build` still works).
initOpenNextCloudflareForDev();
