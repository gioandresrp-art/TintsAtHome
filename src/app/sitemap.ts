import type { MetadataRoute } from "next";

import { canonical, isPreview, serviceSlugs } from "./siteSeo";
import { localPath, localSlugs } from "./local/localPages";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isPreview) return [];
  const local = localSlugs.flatMap(slug => [localPath("en", slug), localPath("es", slug)]);
  return ["/", ...serviceSlugs.map(slug => `/services/${slug}`), ...local].map(path => ({ url: canonical(path).canonical }));
}
