import type { MetadataRoute } from "next";

// Staging and Preview deployments are never indexed (same rule as the X-Robots-Tag header in next.config.ts).
const isPreview = () => process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview";

export default function robots(): MetadataRoute.Robots {
  if (isPreview()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: "https://www.tintsathomefl.com/sitemap.xml",
  };
}
