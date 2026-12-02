"use client";

import { IntlProvider } from "react-intl";

export function TranslateProvider({ children, locale, messages }: {
  children: React.ReactNode;
  locale: "en" | "es";
  messages: Record<string, string>;
}) {
  return <IntlProvider locale={locale} defaultLocale="en" messages={messages}>{children}</IntlProvider>;
}
