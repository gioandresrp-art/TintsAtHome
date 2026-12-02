import { BrandMark } from "../brandMark";
import Link from "next/link";
import { businessContact, businessHours } from "@/businessContact";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";

export function Footer({ locale }: { locale: "en" | "es" }) {
  const es = locale === "es";
  const messages = es ? spanish : english;
  return (
    <footer className="site-footer">
      <div className="home-width footer-grid">
        <div>
          <Link href="/" className="site-logo">
            <BrandMark />
          </Link>
          <p>{es ? "Protección e instalación profesional en Florida." : "Professional protection and installation in Florida."}</p>
        </div>
        <div>
          <h2>{es ? "Explorar" : "Explore"}</h2>
          <Link href="/#services">{es ? "Servicios" : "Services"}</Link>
          <Link href="/#technology">{es ? "Tecnología" : "Our Technology"}</Link>
          <Link href="/#locations">{es ? "Ubicaciones" : "Locations"}</Link>
          <Link href="/#academy">{es ? "Academia" : "Academy"}</Link>
          <Link href="/#about">{es ? "Nuestro equipo" : "Our Team"}</Link>
        </div>
        <div>
          <h2>{es ? "Contacto" : "Contact"}</h2>
          <a href={businessContact.phone.href}>{businessContact.phone.text}</a>
          <a href={businessContact.whatsapp.href}>WhatsApp {businessContact.whatsapp.text}</a>
          <a href={businessContact.email.href}>{businessContact.email.text}</a>
          <a href={businessContact.instagram.href}>Instagram · @{businessContact.instagram.text}</a>
          <a href={businessContact.location.href}>{businessContact.location.text}</a>
          {businessHours.map(key => <p key={key}>{messages[key]}</p>)}
        </div>
        <div>
          <h2>{es ? "Información legal" : "Legal"}</h2>
          <Link href="/terms-conditions">{es ? "Términos y condiciones" : "Terms & Conditions"}</Link>
          <Link href="/refund-policy">{es ? "Política de reembolsos" : "Refund Policy"}</Link>
        </div>
      </div>
      <div className="home-width footer-base">© {new Date().getFullYear()} Tints At Home</div>
    </footer>
  );
}
