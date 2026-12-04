import type { MetadataRoute } from "next";

const site = "https://www.tintsathomefl.com";
const services = ["automotive-tinting", "residential-tinting", "commercial-tinting", "paint-protection-film", "ceramic-coating", "carwash"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site, changeFrequency: "monthly", priority: 1 },
    ...services.map(slug => ({ url: `${site}/services/${slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${site}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site}/terms-conditions`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/refund-policy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
