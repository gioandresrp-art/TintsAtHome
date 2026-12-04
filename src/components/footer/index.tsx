import { BrandMark } from "../brandMark";
import Link from "next/link";
import { businessContact, businessHours } from "@/businessContact";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import { ContactLink } from "../contactLink";
import { ConsentLink } from "../consent";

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
          <Link href="/#gallery">{es ? "Galería" : "Gallery"}</Link>
          <Link href="/#technology">{es ? "Tecnología" : "Our Technology"}</Link>
          <Link href="/#locations">{es ? "Ubicaciones" : "Locations"}</Link>
          <Link href="/#academy">{es ? "Academia" : "Academy"}</Link>
          <Link href="/#about">{es ? "Nuestro equipo" : "Our Team"}</Link>
        </div>
        <div>
          <h2>{es ? "Contacto" : "Contact"}</h2>
          <ContactLink href={businessContact.phone.href} method="phone" where="footer">{businessContact.phone.text}</ContactLink>
          <ContactLink href={businessContact.whatsapp.href} method="whatsapp" where="footer">WhatsApp {businessContact.whatsapp.text}</ContactLink>
          <ContactLink href={businessContact.email.href} method="email" where="footer">{businessContact.email.text}</ContactLink>
          <ContactLink href={businessContact.instagram.href} method="social" where="footer">Instagram · @{businessContact.instagram.text}</ContactLink>
          <ContactLink href={businessContact.location.href} method="location" where="footer">{businessContact.location.text}</ContactLink>
          {businessHours.map(key => <p key={key}>{messages[key]}</p>)}
        </div>
        <div>
          <h2>{es ? "Información legal" : "Legal"}</h2>
          <Link href="/terms-conditions">{es ? "Términos y condiciones" : "Terms & Conditions"}</Link>
          <Link href="/refund-policy">{es ? "Política de reembolsos" : "Refund Policy"}</Link>
          <Link href="/privacy-policy">{es ? "Política de privacidad" : "Privacy Policy"}</Link>
          <ConsentLink label={es ? "Preferencias de privacidad" : "Privacy choices"} />
        </div>
      </div>
      <div className="home-width footer-base">© {new Date().getFullYear()} Tints At Home</div>
    </footer>
  );
}
