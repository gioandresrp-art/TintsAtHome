import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const isPreview = process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview";
    return isPreview ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }] : [];
  },
  allowedDevOrigins: ["http://*.local", "http://10.0.0.67:3000"],
};

export default nextConfig;
