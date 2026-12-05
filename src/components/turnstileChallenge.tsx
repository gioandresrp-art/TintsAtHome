"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { businessContact } from "@/businessContact";
import { track } from "@/utils/analytics";

type Locale = "en" | "es";
type Api = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  isExpired: (id: string) => boolean;
  remove: (id: string) => void;
};
type Status = "idle" | "loading" | "ready" | "failed";
const tokenLifetimeMs = 300_000;
const retryNoticeMs = 15_000;

const siteKey = process.env.NEXT_PUBLIC_TINTS_TURNSTILE_SITE_KEY?.trim() ?? "";
const QuoteDemoContext = createContext(false);
export function QuoteDemoProvider({ demo, children }: { demo: boolean; children: ReactNode }) {
  return <QuoteDemoContext.Provider value={demo}>{children}</QuoteDemoContext.Provider>;
}
const scriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export const turnstileAction = "web_quote";
const api = () => (window as Window & { turnstile?: Api }).turnstile;

let loader: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (api()) return Promise.resolve();
  loader ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      loader = null;
      reject(new Error("turnstile_script"));
    };
    const timeout = setTimeout(fail, retryNoticeMs);
    script.onload = () => {
      clearTimeout(timeout);
      if (api()) resolve();
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return loader;
}

const copy = {
  es: { checking: "Verificando que eres una persona…", failed: "No pudimos completar la verificación de seguridad.",
    demo: "Entorno de demostración. Puedes revisar tu configuración, pero aquí no se envían cotizaciones.",
    retry: "Reintentar verificación", fallback: "O escríbenos por WhatsApp", missing: "La verificación de seguridad no está disponible." },
  en: { checking: "Checking that you're a person…", failed: "We couldn't complete the security check.",
    demo: "Demo environment. You can review your configuration, but quote requests are disabled here.",
    retry: "Retry verification", fallback: "Or message us on WhatsApp", missing: "The security check is unavailable." },
};

/**
 * Cloudflare Turnstile, rendered only while a request can be sent.
 * Interaction-only appearance keeps the approved design: most visitors never see a widget.
 * Error 600010 and other client failures are retried by Cloudflare first, then offered as a manual retry with a WhatsApp fallback.
 */
export function useTurnstile(locale: Locale, active: boolean) {
  const demo = useContext(QuoteDemoContext);
  const host = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const issued = useRef<{ value: string; expiresAt: number } | null>(null);
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [attempt, setAttempt] = useState(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const clearToken = useCallback(() => {
    issued.current = null;
    setToken("");
  }, []);

  const waitForChallenge = useCallback(() => {
    clearTimeout(retryTimer.current);
    clearToken();
    setStatus("loading");
    retryTimer.current = setTimeout(() => setStatus("failed"), retryNoticeMs);
  }, [clearToken]);

  useEffect(() => {
    if (demo || !active || !siteKey || !host.current) return;
    let cancelled = false;
    waitForChallenge();
    const fail = () => {
      if (cancelled) return;
      clearTimeout(retryTimer.current);
      clearToken();
      setStatus("failed");
    };
    loadScript().then(() => {
      const turnstile = api();
      if (cancelled || !turnstile || !host.current) return;
      widget.current = turnstile.render(host.current, {
        sitekey: siteKey, action: turnstileAction, language: locale, appearance: "interaction-only",
        retry: "auto", "retry-interval": 4000, "refresh-expired": "auto", "refresh-timeout": "never",
        callback: (value: string) => {
          if (cancelled) return;
          clearTimeout(retryTimer.current);
          issued.current = { value, expiresAt: Date.now() + tokenLifetimeMs };
          setToken(value);
          setStatus("ready");
        },
        "expired-callback": () => { if (!cancelled) waitForChallenge(); },
        "timeout-callback": fail,
        // Returning true tells Turnstile the error was handled; it keeps retrying on its own when it can.
        "error-callback": (code: string) => {
          fail();
          if (!cancelled) track("lead_challenge_error", { challenge_error: String(code).slice(0, 6) });
          return true;
        },
      });
    }).catch(fail);
    return () => {
      cancelled = true;
      clearTimeout(retryTimer.current);
      if (widget.current) api()?.remove(widget.current);
      widget.current = undefined;
      clearToken();
    };
  }, [active, locale, attempt, demo, clearToken, waitForChallenge]);

  /** Remount only the widget so callbacks from the previous challenge cannot update this one. */
  const reset = useCallback(() => {
    waitForChallenge();
    setAttempt(value => value + 1);
  }, [waitForChallenge]);

  const takeToken = () => {
    const current = issued.current;
    if (!active || demo || !current) return "";
    const expired = Date.now() >= current.expiresAt || !widget.current || api()?.isExpired(widget.current) !== false;
    clearToken();
    if (expired) {
      // Cloudflare may already be refreshing. Leave one widget in flight and offer manual recovery.
      waitForChallenge();
      return "";
    }
    return current.value;
  };

  const t = copy[locale];
  const element = !active ? null : demo ? <p className="quote-challenge-status" role="status">{t.demo}</p> : <div className="quote-challenge">
    <div ref={host} />
    {!siteKey ? <p role="status">{t.missing}</p>
      : status === "failed" ? <div className="quote-challenge-failed" role="alert">
        <p>{t.failed}</p>
        <button type="button" className="quote-review-edit" onClick={reset}>{t.retry}</button>
        <a href={businessContact.whatsapp.href} target="_blank" rel="noopener noreferrer"><WhatsApp fontSize="small" aria-hidden="true" />{t.fallback}</a>
      </div>
      : !token ? <p className="quote-challenge-status" role="status">{t.checking}</p> : null}
  </div>;

  return { token: demo ? "" : token, takeToken, reset, element, enabled: !demo && Boolean(siteKey) };
}
