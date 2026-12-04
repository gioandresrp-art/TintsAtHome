import type { MetadataRoute } from "next";

// Staging and Preview deployments are never indexed (same rule as the X-Robots-Tag header in next.config.ts).
import { isPreview, siteOrigin } from "./siteSeo";

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
