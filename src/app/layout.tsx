import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./home.css";
import "./home-studio.css";
import "./editorial.css";
import { getPreferences } from "./preferences";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import { TranslateProvider } from "@/provider/translate";
import { Navbar } from "@/components/navbar";
import { SwitchProvider } from "@/provider/switch";
import { TintProvider } from "@/provider/tint";
import { Footer } from "@/components/footer";
import { GoogleTagManager } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { PPFProvider } from "@/context/ppf";
import { ConsentBanner } from "@/components/consent";
import { QuoteDemoProvider } from "@/components/turnstileChallenge";
import { isQuoteDemo } from "@/service/quoteEnvironment";
import { consentDefaultsScript } from "@/utils/consentDefaults";

export const viewport: Viewport = {
  themeColor: "#ED1C24",
  viewportFit: "cover",
};

const montserrat = localFont({
  src: "./fonts/montserrat-latin.woff2",
  weight: "100 900",
  display: "swap",
});

const isStaging = process.env.TINTS_STAGING === "1" || process.env.VERCEL_ENV === "preview";
/**
 * Staging loads GTM only through a GTM environment (gtm_auth + gtm_preview), which serves that environment's version,
 * never the live one; without the three variables there is no GTM at all. The page is marked tah_environment=preview so
 * the container can block the advertising tags and send GA4 in debug mode (excluded by GA4's developer-traffic filter).
 */
const env = (name: string, format: RegExp) => { const value = process.env[name]?.trim(); return value && format.test(value) ? value : undefined; };
const stagingGtm = { id: env("TINTS_STAGING_GTM_ID", /^GTM-[A-Z0-9]{4,12}$/), auth: env("TINTS_STAGING_GTM_AUTH", /^[A-Za-z0-9_-]{8,64}$/),
  preview: env("TINTS_STAGING_GTM_PREVIEW", /^env-[0-9]{1,4}$/) };
const gtm = !isStaging ? { gtmId: "GTM-5X767H55" }
  : stagingGtm.id && stagingGtm.auth && stagingGtm.preview ? { gtmId: stagingGtm.id, auth: stagingGtm.auth, preview: stagingGtm.preview } : undefined;

export const metadata: Metadata = {
  title: "Tints at Home | Window Tinting Experts",
  description: "Tints to the comfortness of your home",
  authors: [
    { name: "Rodrigo Celis", url: "https://github.com/Congrak" },
    { name: "Andres Medina", url: "https://github.com/andresmedtr" },
  ],
  icons: {
    icon: [
      { url: "/favicon.svg", sizes: "32x32", type: "image/svg" },
      { url: "/favicon.svg", sizes: "16x16", type: "image/svg" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    apple: "/apple-touch-icon.png",
    shortcut: "/favicon.ico",
  },
  manifest: "/manifest.json",
  ...(isStaging && { robots: { index: false, follow: false } }),
  other: {
    "msapplication-TileColor": "#E52323",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, theme } = await getPreferences();
  const messages = locale === "es" ? { ...english, ...spanish } : english;
  return (
    <html lang={locale} data-theme={theme} className="scroll-smooth">
      <head>
        {/* Consent Mode defaults run before GTM loads. */}
        <script id="consent-defaults" dangerouslySetInnerHTML={{ __html: consentDefaultsScript }} />
        {isStaging && <script id="tah-environment" dangerouslySetInnerHTML={{ __html: "window.dataLayer=window.dataLayer||[];dataLayer.push({tah_environment:'preview'});" }} />}
        {gtm && <GoogleTagManager {...gtm} />}
      </head>
      <body className={montserrat.className}>
        <TranslateProvider locale={locale} messages={messages}>
          <SwitchProvider>
            <PPFProvider>
              <TintProvider>
                <a className="site-skip" href="#main-content">{locale === "es" ? "Ir al contenido" : "Skip to content"}</a>
                <Navbar locale={locale} theme={theme} />
                <ConsentBanner locale={locale} />
                <div id="main-content" tabIndex={-1} className="site-content">
                  <QuoteDemoProvider demo={isQuoteDemo}>{children}</QuoteDemoProvider>
                </div>
                {!isStaging && <Analytics />}
                <Footer locale={locale} />
              </TintProvider>
            </PPFProvider>
          </SwitchProvider>
        </TranslateProvider>
      </body>
    </html>
  );
}
