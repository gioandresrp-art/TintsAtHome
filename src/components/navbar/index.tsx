"use client";

import { BrandMark } from "../brandMark";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import MenuIcon from "@mui/icons-material/Menu";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import { businessContact } from "@/businessContact";
import { trackContact } from "@/utils/analytics";

export function Navbar({ locale, theme }: { locale: "en" | "es"; theme: "dark" | "light" }) {
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [pending, startTransition] = useTransition();
  const es = locale === "es";
  const labels = es ? ["Inicio", "Servicios", "Tecnología", "Galería", "Ubicaciones", "Academia"] : ["Home", "Services", "Our Technology", "Gallery", "Locations", "Academy"];
  const anchors = ["home", "services", "technology", "gallery", "locations", "academy"];
  const quote = es ? "Cotizar" : "Get a Quote";
  const call = es ? "Llámanos" : "Call us";
  const alternateTheme = theme === "dark" ? "light" : "dark";
  const themeLabel = alternateTheme === "light" ? (es ? "Modo claro" : "Light mode") : (es ? "Modo oscuro" : "Dark mode");

  function setPreference(key: "language" | "theme", value: string) {
    document.cookie = `tints-${key}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    if (key === "theme") document.documentElement.dataset.theme = value;
    startTransition(() => router.refresh());
  }

  return (
    <header className="site-header">
      <div className="site-inner">
        <Link className="site-logo" href="/" aria-label="Tints At Home">
          <BrandMark priority decorative />
        </Link>
        <nav className="site-desktop" aria-label={es ? "Navegación principal" : "Main navigation"}>
          {anchors.map((anchor, index) => <Link key={anchor} href={`/#${anchor}`}>{labels[index]}</Link>)}
        </nav>
        <div className="site-controls">
          <div className="site-language" role="group" aria-label={es ? "Idioma" : "Language"}>
            <button type="button" disabled={pending} aria-label="English" aria-pressed={!es} onClick={() => setPreference("language", "en")}>EN</button>
            <button type="button" disabled={pending} aria-label="Español" aria-pressed={es} onClick={() => setPreference("language", "es")}>ES</button>
          </div>
          <button className="site-theme" type="button" disabled={pending} aria-label={themeLabel} title={themeLabel} onClick={() => setPreference("theme", alternateTheme)}>
            {theme === "dark" ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
          </button>
          <Link className="site-quote" href="/#contact">{quote}</Link>
          <a className="site-call" href={businessContact.phone.href} aria-label={call} title={call}
            onClick={() => trackContact("phone", "navbar")}><PhoneOutlined fontSize="small" /></a>
          <details ref={menu} className="site-mobile" onKeyDown={(event) => {
            if (event.key === "Escape") {
              menu.current?.removeAttribute("open");
              menu.current?.querySelector("summary")?.focus();
            }
          }}>
            <summary aria-label={es ? "Menú" : "Menu"}><MenuIcon fontSize="small" /></summary>
            <nav aria-label={es ? "Navegación móvil" : "Mobile navigation"}>
              {anchors.map((anchor, index) => <Link key={anchor} href={`/#${anchor}`} onClick={() => menu.current?.removeAttribute("open")}>{labels[index]}</Link>)}
              <Link href="/#contact" onClick={() => menu.current?.removeAttribute("open")}>{quote}</Link>
              <a href={businessContact.directions}>{es ? "Cómo llegar" : "Get Directions"}</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
