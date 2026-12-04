const miamiAddress = "5141 NW 79th Ave, Doral, FL 33166-4755, United States";

export const businessContact = {
  whatsapp: { text: "(305) 240-9065", href: "https://wa.me/13052409065" },
  phone: { text: "(954) 676-4480", target: "+19546764480", href: "tel:+19546764480" },
  email: { text: "tintsathome.miami@gmail.com", href: "mailto:tintsathome.miami@gmail.com" },
  instagram: { text: "tintsathome_fl", href: "https://www.instagram.com/tintsathome_fl/" },
  location: { text: miamiAddress, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(miamiAddress)}` },
  directions: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(miamiAddress)}`,
} as const;

export const contactOrder = ["whatsapp", "phone", "email", "instagram", "location"] as const;

export const businessHours = [
  "block.contactUs.contactInfo.subtitle.schedule.1",
  "block.contactUs.contactInfo.subtitle.schedule.2",
] as const;
