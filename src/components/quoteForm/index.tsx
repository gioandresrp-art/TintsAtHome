"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { QuoteConfiguration } from "@/service/quoteInput";
import { Phone } from "@mui/icons-material";
import { QuoteFormValues } from "@/types/globalTypes";
import { FormattedMessage, useIntl } from "react-intl";
import { inputFields } from "@/constants";
import { CustomButton } from "../customButton";
import { scrollToView } from "@/utils/scrollToView";
import { getSocialMediaMap } from "@/utils/getSocialMediaMap";
import { useTurnstile } from "@/components/turnstileChallenge";
import { requestCopy, useQuoteSubmission, type ServiceValue } from "@/components/vehicleStudio/quoteRequest";
import { knownContact, readQuoteSession, rememberQuoteSession } from "@/components/vehicleStudio/quoteSession";
import { trackOnce } from "@/utils/analytics";
import { MarketingConsent } from "@/components/marketingConsent";
export const QuoteForm = ({
  initialService = "Automotive Tinting",
  requestDetails,
  messageHint,
  vehicle, submitQuote, submitDisabled, verification, excludeAutomotive = false,
}: { initialService?: string; requestDetails?: string; messageHint?: string; vehicle?: QuoteConfiguration; submitQuote?: (form: QuoteFormValues, website: FormDataEntryValue | null) => Promise<void>; submitDisabled?: boolean; verification?: ReactNode; excludeAutomotive?: boolean }) => {
  const { formatMessage, locale } = useIntl();
  const fieldPrefix = useId();
  const initialForm: QuoteFormValues = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    tintingService: initialService,
    detailingService: "---",
    message: "",
  };
  // Contact details and ZIP typed in another quote form during this visit are reused (memory only).
  const [form, setForm] = useState<QuoteFormValues>(() => submitQuote ? initialForm : { ...initialForm, ...knownContact() });
  const [zip, setZip] = useState(() => readQuoteSession().zip);
  const [marketing, setMarketing] = useState(false);
  useEffect(() => {
    if (submitQuote) return;
    rememberQuoteSession({ firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone });
  }, [submitQuote, form.firstName, form.lastName, form.email, form.phone]);
  useEffect(() => { if (/^[0-9]{5}$/.test(zip)) rememberQuoteSession({ zip }); }, [zip]);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [reference, setReference] = useState("");
  const submitting = useRef(false);
  const isLoading = status === "loading";
  const language = locale.startsWith("es") ? "es" : "en";
  // The same flow as the configurator: one endpoint, a stable request ID and the Turnstile challenge.
  const challenge = useTurnstile(language, !submitQuote && status !== "success");
  const submission = useQuoteSubmission(challenge.reset);

  const updateField = (name: string, value: string) => {
    trackOnce("quote_start:contact_form", "quote_start", { quote_flow: "contact_form" });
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
    const turnstile = submitQuote ? "" : challenge.takeToken();
    if (!submitQuote && !turnstile) return;
    submitting.current = true;
    setStatus("loading");
    try {
      const website = new FormData(e.currentTarget).get("website");
      if (submitQuote) await submitQuote(form, website);
      else {
        const accepted = await submission.send({ website: typeof website === "string" ? website : "", vehicle, locale: language, zip,
          turnstile, flow: "contact_form", marketing, service: form.tintingService as ServiceValue, detailingService: form.detailingService,
          contact: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone,
            message: [form.message.trim(), requestDetails].filter(Boolean).join("\n\n") } });
        if (!accepted) throw new Error("Quote request failed");
        setReference(accepted);
      }
      // The contact stays filled in for another service; only the request details are cleared.
      setForm(previous => submitQuote ? initialForm : { ...previous, message: "", detailingService: "---" });
      setStatus("success");
    } catch {
      setStatus("error");
      submitting.current = false;
    }
  };

  return (
    <div data-quote-form className="bg-white shadow-lg rounded-lg p-6 md:w-fit">
      <h3 className="text-xl font-bold title-primary mb-1">
        <FormattedMessage id="quoteForm.title" />
      </h3>
      <p className="text-sm paragraph-primary mb-6">
        <FormattedMessage id="quoteForm.title.description" />
      </p>

      {/* data-clarity-mask: Clarity never records what the visitor types in this form. */}
      <form className="space-y-4" onSubmit={handleSubmit} aria-busy={isLoading} data-clarity-mask="True">
        <input hidden type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <fieldset className="space-y-4" disabled={isLoading}>
          {submitQuote && <label className="block font-medium title-primary">
            {locale.startsWith("es") ? "Nombre completo" : "Full name"}
            <input name="firstName" autoComplete="name" maxLength={140} value={form.firstName} required onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md" />
          </label>}
          {inputFields.filter(field => !submitQuote || field.id === "email" || field.id === "phone").map((field) => [
            <div key={field.id}>
              <label
                htmlFor={fieldPrefix + field.id}
                className="block font-medium title-primary mb-1">
                <FormattedMessage id={field.label} />
              </label>

              {field.options ? (
                <select
                  id={fieldPrefix + field.id}
                  name={field.id}
                  value={form[field.id]}
                  onChange={(e) =>
                    updateField(field.id, e.target.value)
                  }
                  className="w-full p-2 border border-gray-300 rounded-md">
                  {field.options?.filter(option => !excludeAutomotive || option.value !== "Automotive Tinting").map((option) => (
                    <option key={option.value} value={option.value}>
                      <FormattedMessage id={option.labelId} />
                    </option>
                  ))}
                </select>
              ) : field.multiline ? (
                <>
                  {field.id === "message" && messageHint && <p id={fieldPrefix + "message-hint"} className="mb-2 text-sm paragraph-primary">{messageHint}</p>}
                  <textarea
                    id={fieldPrefix + field.id}
                    name={field.id}
                    aria-describedby={field.id === "message" && messageHint ? fieldPrefix + "message-hint" : undefined}
                    rows={4}
                    value={form[field.id]}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </>
              ) : (
                <input
                  type={field.type || "text"}
                  id={fieldPrefix + field.id}
                  name={field.id}
                  value={form[field.id]}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  required
                />
              )}
            </div>,
            field.id === "phone" && !submitQuote ? <div key="zip">
              <label htmlFor={fieldPrefix + "zip"} className="block font-medium title-primary mb-1">
                {language === "es" ? "Código postal (ZIP)" : "ZIP code"}
              </label>
              <input id={fieldPrefix + "zip"} name="zip" type="text" inputMode="numeric" autoComplete="postal-code" maxLength={5}
                pattern="[0-9]{5}" required value={zip}
                onChange={event => { setZip(event.target.value.replace(/[^0-9]/g, "")); if (status === "success" || status === "error") setStatus("idle"); }}
                className="w-full max-w-40 p-2 border border-gray-300 rounded-md" />
            </div> : null,
          ])}
        </fieldset>
        {submitQuote && <details className="dealer-individual">
          <summary>{locale.startsWith("es") ? "Añadir un comentario (opcional)" : "Add a comment (optional)"}</summary>
          <textarea aria-label={locale.startsWith("es") ? "Comentario" : "Comment"} rows={2} maxLength={1000} name="message"
            value={form.message} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-md" />
        </details>}
        {!submitQuote && <MarketingConsent locale={language} checked={marketing} onChange={setMarketing} />}
        {verification ?? challenge.element}
        <div className="w-full flex flex-row">
          <CustomButton
            classes={`w-full ${status === "success" ? "bg-green-400" : ""}`}
            type="submit"
            id="quoteForm.submit.button"
            disabled={submitDisabled || isLoading || status === "success" || (!submitQuote && !challenge.token)}
          />
          <CustomButton
            type="button"
            ariaLabel={formatMessage({ id: "quoteForm.call" })}
            classes="w-25 bg-dark py-2 px-4 rounded-md transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95 ml-2"
            icon={<Phone />}
            onClick={() =>
              scrollToView(getSocialMediaMap().phone.target, "quote_form")
            }
          />
        </div>
      </form>
      <p role="status" className="mt-2">
        {(isLoading || status === "success") && (
          <FormattedMessage id={`quoteForm.submit.button.${status}`} />
        )}
        {status === "success" && reference && <> · {requestCopy[language].reference} <strong>{reference}</strong></>}
      </p>
      <p role="alert">
        {status === "error" && (submission.failure ? requestCopy[language][submission.failure] : <FormattedMessage id="quoteForm.submit.error" />)}
      </p>
    </div>
  );
};
