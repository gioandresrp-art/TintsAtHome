import { consentStorageKey, consentVersion } from "./consentDefaults";

const trackingKeys = ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const visitKey = "tah-tracking";

export function clearCampaignTracking() {
  try { sessionStorage.removeItem(visitKey); } catch { /* storage unavailable */ }
}

export function readCampaignTracking(): Record<string, string> {
  try {
    const consent = JSON.parse(localStorage.getItem(consentStorageKey) ?? "null");
    if (consent?.v !== consentVersion || consent.ads !== true) {
      clearCampaignTracking();
      return {};
    }
    const select = (entries: Iterable<[string, unknown]>) => Object.fromEntries(
      Array.from(entries).filter((entry): entry is [string, string] =>
        trackingKeys.includes(entry[0]) && typeof entry[1] === "string" && /^[a-z0-9][a-z0-9._~ -]{0,119}$/i.test(entry[1])),
    );
    const current = select(new URLSearchParams(window.location.search));
    if (Object.keys(current).length) {
      try { sessionStorage.setItem(visitKey, JSON.stringify(current)); } catch { /* storage unavailable */ }
      return current;
    }
    return select(Object.entries(JSON.parse(sessionStorage.getItem(visitKey) ?? "{}")));
  } catch {
    return {};
  }
}
