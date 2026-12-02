import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./home.css";
import "./home-studio.css";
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
const gtmId = isStaging ? process.env.TINTS_STAGING_GTM_ID?.trim() : "GTM-5X767H55";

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
        {gtmId && <GoogleTagManager gtmId={gtmId} />}
      </head>
      <body className={montserrat.className}>
        <TranslateProvider locale={locale} messages={messages}>
          <SwitchProvider>
            <PPFProvider>
              <TintProvider>
                <a className="site-skip" href="#main-content">{locale === "es" ? "Ir al contenido" : "Skip to content"}</a>
                <Navbar locale={locale} theme={theme} />
                <div id="main-content" tabIndex={-1} className="site-content">{children}</div>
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
