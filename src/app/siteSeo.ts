export const siteOrigin = "https://www.tintsathomefl.com";
export const serviceSlugs = ["automotive-tinting", "residential-tinting", "commercial-tinting", "paint-protection-film", "ceramic-coating", "carwash"];
export const canonical = (path: string) => ({ canonical: new URL(path, siteOrigin).href });
export const isPreview = process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview";
