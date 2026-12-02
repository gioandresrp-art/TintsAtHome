import { QuoteFormValues } from "@/types/globalTypes";
import emailjs from "emailjs-com";

export const sendEmail = async (data: QuoteFormValues) => {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID?.trim();
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID?.trim();
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY?.trim();
  if (!serviceId || !templateId || !publicKey) throw new Error("Quote delivery is unavailable");

  const detailingNote =
    data.detailingService && data.detailingService !== "---"
      ? ` y tambien le gustaria incluir ${data.detailingService}`
      : "";

  const templateParams: Record<string, string> = {
    name: data.firstName + " " + data.lastName,
    email: data.email,
    phone: data.phone,
    message: data.message,
    service: data.tintingService,
    detailingService: data.detailingService,
    detailingNote: detailingNote,
  };

  return emailjs.send(serviceId, templateId, templateParams, publicKey);
};
