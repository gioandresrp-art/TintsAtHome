import { trackContact } from "@/utils/analytics";

export const scrollToView = (target: string, where = "site") => {
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target);
  const isPhone = /^\+?[\d()\s-]+$/.test(target);
  const isAnchor = target.startsWith("#");
  const isWhatsapp =
    target.includes("wa.me") || target.includes("api.whatsapp");
  const isLocation = target.includes("maps");

  // Every target is one of the business's own channels (src/businessContact.ts), never a visitor's details.
  if (isEmail) {
    trackContact("email", where);
    window.location.href = `mailto:${target}`;
  } else if (isAnchor) {
    const element = document.getElementById(target.slice(1));
    element?.scrollIntoView({ behavior: "smooth" });
  } else if (isLocation) {
    trackContact("location", where, target);
    window.open(target, "_blank");
  } else if (isPhone) {
    trackContact("phone", where);
    window.location.href = `tel:${target.replace(/[^+\d]/g, "")}`;
  } else if (isWhatsapp) {
    trackContact("whatsapp", where);
    window.open(target, "_blank");
  } else {
    trackContact("social", where, target);
    window.open(target, "_blank");
  }
};
