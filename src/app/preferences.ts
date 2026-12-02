import { cache } from "react";
import { cookies, headers } from "next/headers";

export const getPreferences = cache(async () => {
  const [jar, request] = await Promise.all([cookies(), headers()]);
  const preference = jar.get("tints-language")?.value;
  const accepted = (request.get("accept-language") ?? "").split(",")
    .map((entry) => {
      const [language, weight] = entry.trim().toLowerCase().split(";");
      return { language: language.split("-")[0], weight: weight ? Number(weight.trim().slice(2)) : 1 };
    })
    .filter(({ language, weight }) => weight > 0 && (language === "en" || language === "es"))
    .sort((a, b) => b.weight - a.weight);
  const locale = preference === "es" || (preference !== "en" && accepted[0]?.language === "es") ? "es" : "en";
  const theme = jar.get("tints-theme")?.value === "light" ? "light" : "dark";
  return { locale, theme } as const;
});
