import type { MetadataRoute } from "next";

import { canonical, isPreview, serviceSlugs } from "./siteSeo";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isPreview) return [];
  return ["/", ...serviceSlugs.map(slug => `/services/${slug}`)].map(path => ({ url: canonical(path).canonical }));
}
