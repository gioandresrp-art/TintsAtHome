"use client";

import { useRef, useState } from "react";
import type { QuoteConfiguration } from "@/service/quoteInput";
import { Phone } from "@mui/icons-material";
import { QuoteFormValues } from "@/types/globalTypes";
import { FormattedMessage, useIntl } from "react-intl";
import { inputFields } from "@/constants";
import { CustomButton } from "../customButton";
import { scrollToView } from "@/utils/scrollToView";
import { getSocialMediaMap } from "@/utils/getSocialMediaMap";
export const QuoteForm = ({
  initialService = "Automotive Tinting",
  requestDetails,
  vehicle,
}: { initialService?: string; requestDetails?: string; vehicle?: QuoteConfiguration }) => {
  const { formatMessage } = useIntl();
  const initialForm: QuoteFormValues = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    tintingService: initialService,
    detailingService: "---",
    message: "",
  };
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const submitting = useRef(false);
  const isLoading = status === "loading";

  const updateField = (name: string, value: string) => {
    if (status === "success") submitting.current = false;
    setForm((previous) => ({ ...previous, [name]: value }));
    if (status === "success" || status === "error") setStatus("idle");
  };

  // State handlers
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    updateField(e.target.name, e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting.current || status === "success") return;
    submitting.current = true;
    setStatus("loading");
    let event = "lead_form_success";
    try {
      const website = new FormData(e.currentTarget).get("website");
      if (process.env.NEXT_PUBLIC_QUOTE_LOCAL_EMAILJS === "1" && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) {
        if (website !== "") throw new Error("Invalid submission");
        const { sendEmail } = await import("@/service/emailjs");
        const message = [form.message.trim(), requestDetails].filter(Boolean).join("\n\n");
        await sendEmail({ ...form, message });
      } else {
        const response = await fetch("/api/quotes", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contact: form, vehicle, website }),
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error("Quote request failed");
      }
      setForm(initialForm);
      setStatus("success");
    } catch {
      event = "lead_form_error";
      setStatus("error");
      submitting.current = false;
    }
    (window.dataLayer ??= []).push({ event });
  };

  return (
    <div data-quote-form className="bg-white shadow-lg rounded-lg p-6 md:w-fit">
      <h3 className="text-xl font-bold title-primary mb-1">
        <FormattedMessage id="quoteForm.title" />
      </h3>
      <p className="text-sm paragraph-primary mb-6">
        <FormattedMessage id="quoteForm.title.description" />
      </p>

      <form className="space-y-4" onSubmit={handleSubmit} aria-busy={isLoading}>
        <input hidden type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <fieldset className="space-y-4" disabled={isLoading}>
          {inputFields.map((field) => (
            <div key={field.id}>
              <label
                htmlFor={field.id}
                className="block font-medium title-primary mb-1">
                <FormattedMessage id={field.label} />
              </label>

              {field.options ? (
                <select
                  id={field.id}
                  name={field.id}
                  value={form[field.id]}
                  onChange={(e) =>
                    updateField(field.id, e.target.value)
                  }
                  className="w-full p-2 border border-gray-300 rounded-md">
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      <FormattedMessage id={option.labelId} />
                    </option>
                  ))}
                </select>
              ) : field.multiline ? (
                <textarea
                  id={field.id}
                  name={field.id}
                  rows={4}
                  value={form[field.id]}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
              ) : (
                <input
                  type={field.type || "text"}
                  id={field.id}
                  name={field.id}
                  value={form[field.id]}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  required
                />
              )}
            </div>
          ))}
        </fieldset>
        <div className="w-full flex flex-row">
          <CustomButton
            classes={`w-full ${status === "success" ? "bg-green-400" : ""}`}
            type="submit"
            id="quoteForm.submit.button"
            disabled={isLoading || status === "success"}
          />
          <CustomButton
            type="button"
            ariaLabel={formatMessage({ id: "quoteForm.call" })}
            classes="w-25 bg-dark py-2 px-4 rounded-md transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95 ml-2"
            icon={<Phone />}
            onClick={() =>
              scrollToView(getSocialMediaMap().phone.target)
            }
          />
        </div>
      </form>
      <p role="status" className="mt-2">
        {(isLoading || status === "success") && (
          <FormattedMessage id={`quoteForm.submit.button.${status}`} />
        )}
      </p>
      <p role="alert">
        {status === "error" && <FormattedMessage id="quoteForm.submit.error" />}
      </p>
    </div>
  );
};
