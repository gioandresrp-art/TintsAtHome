import { canonical, isPreview } from "../siteSeo";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { getPreferences } from "../preferences";
import { ConsentLink } from "@/components/consent";

/**
 * Privacy policy approved by the owner (Tints At Home LLC). Every statement matches what the site and the app do today;
 * PRIVACIDAD_TECNICA.md (releases) maps each one to the code or setting that implements it.
 * Published on December 4, 2026 (effective date) after the owner approved the final text.
 * For a future revision: bump `privacyPolicyVersion`, set `draft` to true until it is approved, then set the new `effectiveDate`.
 */
const draft = false;
const effectiveDate: { es: string; en: string } | null = { es: "4 de diciembre de 2026", en: "December 4, 2026" };
const privacyPolicyVersion = "tah-privacy-2026-12-v1";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  const title = locale === "es" ? "Política de privacidad | Tints At Home" : "Privacy Policy | Tints At Home";
  return { title, alternates: canonical("/privacy-policy"), description: locale === "es" ? "Conoce c?mo Tints At Home usa los datos de cotizaci?n y c?mo gestionar tus preferencias de privacidad." : "Learn how Tints At Home handles quote information and how to manage your privacy preferences.", robots: draft || isPreview ? { index: false, follow: false } : undefined };
}

// Privacy contact. The phone and WhatsApp below are the policy's own and intentionally differ from other sections of the site.
const email = "tintsathome.miami@gmail.com";
const mail = <a href={`mailto:${email}`}>{email}</a>;
const phone = <a href="tel:+13052409065">+1 (305) 240-9065</a>;
const whatsapp = (label: string) => <a href="https://wa.me/13052409065" target="_blank" rel="noopener noreferrer">{label}</a>;

type Section = { id: string; title: string; body: (ReactNode | ReactNode[])[]; preferences?: boolean };
type Copy = { title: string; draft: string; back: string; effective: string; pendingDate: string; choices: string; sections: Section[] };

const copy: Record<"es" | "en", Copy> = {
  es: {
    title: "Política de privacidad", back: "Volver al inicio", choices: "Cambiar mis preferencias de cookies",
    draft: "Versión aprobada pendiente de la revisión técnica final. Entrará en vigor con la publicación definitiva de la web.",
    effective: "Fecha de entrada en vigor:", pendingDate: "se fijará el día de la publicación definitiva",
    sections: [
      { id: "who", title: "Quiénes somos", body: [
        "Esta política explica cómo Tints At Home LLC («Tints At Home», «nosotros») trata la información que recibe a través de este sitio web (www.tintsathomefl.com). Prestamos servicios de polarizado, protección y cuidado de vehículos y propiedades en Florida.",
        <>Para cualquier consulta sobre privacidad: {mail}, teléfono {phone} o {whatsapp("WhatsApp")}.</>] },
      { id: "collect", title: "Información que recogemos", body: ["Cuando solicitas una cotización nos facilitas:", [
        "nombre y apellido, correo electrónico y teléfono;",
        "código postal (ZIP), para asignar tu solicitud al equipo de Miami o de Orlando;",
        "el servicio solicitado y, si usas el configurador, el vehículo y las opciones elegidas;",
        "los comentarios que decidas añadir;",
        "si lo aceptas, tu consentimiento para recibir comunicaciones promocionales, con su fecha y la versión del aviso que aceptaste."],
        "Además, de forma automática:", [
        "los parámetros de campaña del enlace por el que llegaste (por ejemplo, utm_source), si existen;",
        "tu dirección IP, que se usa solo para comprobar que la solicitud no es automática y para limitar los envíos abusivos; para esto último se guarda como código (hash), no en claro, y se borra en menos de una hora;",
        "la información de cookies y medición que se describe más abajo, según las preferencias que elijas."]] },
      { id: "use", title: "Para qué la usamos", body: [[
        "Revisar tu solicitud, preparar la cotización y contactarte sobre ella. El equipo correspondiente recibe un aviso por correo electrónico con los datos de la solicitud.",
        "Si te conviertes en cliente: gestionar la cita, el servicio, la factura y la garantía.",
        "Proteger el formulario frente a envíos automáticos y abusos.",
        "Medir y mejorar el sitio y nuestros anuncios, solo con las cookies que aceptes.",
        "Enviarte ofertas y novedades, solo si nos das tu consentimiento expreso."]] },
      { id: "marketing", title: "Comunicaciones promocionales", body: [
        "Solo te enviamos ofertas y novedades si marcas expresamente la casilla opcional del formulario, que aparece desmarcada. Es independiente de la cotización (puedes solicitarla sin aceptarla) y de las cookies: aceptar cookies publicitarias no te suscribe a ninguna comunicación.",
        "Guardamos la fecha, el formulario desde el que lo aceptaste y la versión del texto que viste.",
        <>Puedes retirar tu consentimiento en cualquier momento escribiendo a {mail}, llamando al {phone} o por {whatsapp("WhatsApp")}. Registraremos la retirada y dejaremos de enviarte comunicaciones promocionales. Seguiremos contactándote, si hace falta, sobre una solicitud o un servicio en curso.</>] },
      { id: "security-check", title: "Verificación de seguridad", body: [
        "El formulario usa Cloudflare Turnstile para comprobar que la solicitud la envía una persona y no un programa automático. Turnstile recibe información técnica de tu navegador y tu dirección IP, no tus datos de contacto."] },
      { id: "cookies", title: "Cookies y medición", preferences: true, body: [[
        "Necesarias (siempre activas): tu idioma y tema (cookies tints-language y tints-theme), tu elección de privacidad (tah-consent) y datos temporales de la visita en tu navegador para no repetir avisos ni conversiones.",
        "Analítica (solo si la aceptas): Google Analytics y Microsoft Clarity, para entender las visitas y el uso del sitio. Clarity no graba lo que escribes en los formularios ni tus datos en el resumen de la solicitud: esas zonas están ocultas para Clarity.",
        "Publicidad (solo si la aceptas): Google Ads y el píxel de Meta, para medir y mejorar nuestros anuncios. El píxel de Meta no recoge datos de los formularios: su coincidencia avanzada automática y su configuración automática de eventos están desactivadas."],
        "Cuando envías una solicitud, estas herramientas reciben solo un evento genérico (por ejemplo, el tipo de servicio y el número de referencia de la solicitud), nunca tu nombre, correo, teléfono, código postal ni comentarios, ni en claro ni cifrados.",
        "Si rechazas la analítica o la publicidad, las etiquetas de Google pueden enviar avisos sin cookies: no guardan ni leen identificadores en tu navegador y contienen datos técnicos como la página visitada, el evento (por ejemplo, que se envió una solicitud y su número de referencia), la hora, el idioma y el tamaño de pantalla del navegador y tu elección de privacidad. Google los usa para estadísticas y mediciones agregadas. Meta y Clarity no se cargan sin tu consentimiento.",
        "Este sitio no usa TikTok ni carga ninguna herramienta de TikTok.",
        "Puedes cambiar tu elección en cualquier momento:"] },
      { id: "providers", title: "Proveedores que tratan la información", body: ["Para funcionar, el sitio y nuestra gestión interna utilizan estos proveedores, cada uno para la función indicada:", [
        "Vercel: alojamiento del sitio web.",
        "Supabase: base de datos y funciones del servidor donde se guardan las solicitudes.",
        "Cloudflare (Turnstile): verificación de seguridad del formulario.",
        "Resend: envío del aviso interno de cada nueva solicitud a nuestro correo.",
        "Google: correo electrónico (Gmail) donde el equipo recibe esos avisos y, según tus preferencias, Google Tag Manager, Google Analytics y Google Ads.",
        "Meta: píxel de Meta, solo con tu consentimiento para publicidad.",
        "Microsoft: Clarity, solo con tu consentimiento para analítica."]] },
      { id: "retention", title: "Conservación", body: [[
        "Las solicitudes que no terminan en una compra se conservan como máximo 12 meses desde su recepción. Después se eliminan o se anonimizan, salvo que una obligación legal o una necesidad legítima documentada (por ejemplo, una reclamación en curso) exija conservarlas más tiempo, y solo mientras dure esa necesidad.",
        "Si te conviertes en cliente, los datos necesarios para la cita, la factura, la garantía y las obligaciones fiscales se conservan durante el tiempo que exijan esas finalidades y la ley.",
        "Los avisos de solicitudes en nuestro correo siguen el mismo criterio de 12 meses.",
        "Las copias de seguridad de la base de datos se guardan con acceso restringido, solo para recuperar el servicio ante un fallo, y se eliminan como máximo 90 días después de crearse, salvo que una obligación legal o una excepción justificada y documentada exija conservarlas más tiempo. Una solicitud ya eliminada puede seguir en esas copias hasta que se borren.",
        "El registro de tu consentimiento promocional y de su retirada se conserva mientras sea necesario para demostrar que respetamos tu elección."]] },
      { id: "rights", title: "Tus derechos", body: [
        "Puedes pedirnos acceder a la información que tenemos sobre ti, corregirla o eliminarla, y retirar tu consentimiento promocional.",
        <>Escríbenos a {mail} o llámanos al {phone}. Para proteger tus datos comprobaremos tu identidad antes de responder, normalmente confirmando la solicitud desde el mismo correo o teléfono que usaste.</>,
        "Si una obligación legal nos impide eliminar algún dato, te lo indicaremos en nuestra respuesta."] },
      { id: "security", title: "Seguridad", body: [
        "El sitio funciona solo con conexión cifrada (HTTPS), las solicitudes se guardan en una base de datos con acceso restringido al personal autorizado y nadie puede consultar ni eliminar datos directamente desde el sitio web."] },
      { id: "changes", title: "Cambios en esta política", body: [
        "Si cambiamos esta política, publicaremos aquí la nueva versión con su fecha de entrada en vigor."] },
    ],
  },
  en: {
    title: "Privacy Policy", back: "Back to home", choices: "Change my cookie preferences",
    draft: "Approved version pending the final technical review. It takes effect when the website is definitively published.",
    effective: "Effective date:", pendingDate: "to be set on the day of the definitive publication",
    sections: [
      { id: "who", title: "Who we are", body: [
        "This policy explains how Tints At Home LLC (\"Tints At Home\", \"we\") handles the information it receives through this website (www.tintsathomefl.com). We provide tinting, protection and care services for vehicles and properties in Florida.",
        <>For any privacy question: {mail}, phone {phone} or {whatsapp("WhatsApp")}.</>] },
      { id: "collect", title: "Information we collect", body: ["When you request a quote you give us:", [
        "first and last name, email and phone;",
        "ZIP code, to route your request to the Miami or Orlando team;",
        "the service requested and, if you use the configurator, the vehicle and the options you chose;",
        "any comments you decide to add;",
        "if you agree, your consent to receive promotional messages, with its date and the version of the notice you accepted."],
        "And automatically:", [
        "the campaign parameters of the link you arrived from (for example, utm_source), if any;",
        "your IP address, used only to check that the request is not automated and to limit abusive submissions; for the latter it is stored as a code (hash), not in plain text, and deleted within an hour;",
        "the cookie and measurement information described below, according to the preferences you choose."]] },
      { id: "use", title: "How we use it", body: [[
        "To review your request, prepare the quote and contact you about it. The relevant team receives an email notice with the request details.",
        "If you become a customer: to manage the appointment, the service, the invoice and the warranty.",
        "To protect the form against automated and abusive submissions.",
        "To measure and improve the site and our ads, only with the cookies you accept.",
        "To send you offers and news, only if you give us your express consent."]] },
      { id: "marketing", title: "Promotional messages", body: [
        "We only send you offers and news if you expressly check the optional box in the form, which starts unchecked. It is independent from the quote (you can request one without accepting) and from cookies: accepting advertising cookies does not sign you up for any message.",
        "We keep the date, the form where you accepted and the version of the text you saw.",
        <>You can withdraw your consent at any time by emailing {mail}, calling {phone} or on {whatsapp("WhatsApp")}. We will record the withdrawal and stop sending you promotional messages. We may still contact you about a request or a service in progress.</>] },
      { id: "security-check", title: "Security check", body: [
        "The form uses Cloudflare Turnstile to confirm that a person, not an automated program, sends the request. Turnstile receives technical information from your browser and your IP address, not your contact details."] },
      { id: "cookies", title: "Cookies and measurement", preferences: true, body: [[
        "Necessary (always on): your language and theme (tints-language and tints-theme cookies), your privacy choice (tah-consent) and temporary visit data in your browser so notices and conversions are not repeated.",
        "Analytics (only if you accept): Google Analytics and Microsoft Clarity, to understand visits and site use. Clarity does not record what you type in the forms or your details in the request summary: those areas are hidden from Clarity.",
        "Advertising (only if you accept): Google Ads and the Meta pixel, to measure and improve our ads. The Meta pixel does not collect form data: its automatic advanced matching and automatic event setup are turned off."],
        "When you send a request, these tools receive only a generic event (for example, the type of service and the request's reference number), never your name, email, phone, ZIP code or comments, neither in plain text nor encrypted.",
        "If you decline analytics or advertising, Google's tags may send cookieless pings: they do not store or read identifiers in your browser and contain technical data such as the page visited, the event (for example, that a request was sent and its reference number), the time, the browser language and screen size, and your privacy choice. Google uses them for aggregated statistics and measurement. Meta and Clarity are not loaded without your consent.",
        "This site does not use TikTok or load any TikTok tool.",
        "You can change your choice at any time:"] },
      { id: "providers", title: "Providers that process the information", body: ["To work, the site and our internal management use these providers, each for the stated purpose:", [
        "Vercel: website hosting.",
        "Supabase: database and server functions where requests are stored.",
        "Cloudflare (Turnstile): the form's security check.",
        "Resend: delivery of the internal notice of each new request to our inbox.",
        "Google: email (Gmail) where the team receives those notices and, according to your preferences, Google Tag Manager, Google Analytics and Google Ads.",
        "Meta: the Meta pixel, only with your consent to advertising.",
        "Microsoft: Clarity, only with your consent to analytics."]] },
      { id: "retention", title: "Retention", body: [[
        "Requests that do not lead to a purchase are kept for a maximum of 12 months from receipt. They are then deleted or anonymized, unless a legal obligation or a documented legitimate need (for example, an ongoing claim) requires keeping them longer, and only for as long as that need lasts.",
        "If you become a customer, the data needed for the appointment, the invoice, the warranty and tax obligations is kept for as long as those purposes and the law require.",
        "Request notices in our inbox follow the same 12-month rule.",
        "Database backups are kept with restricted access, only to restore the service after a failure, and are deleted no later than 90 days after they are created, unless a legal obligation or a justified, documented exception requires keeping them longer. A request that has already been deleted may remain in those backups until they are deleted.",
        "The record of your promotional consent and of its withdrawal is kept as long as needed to show that we respected your choice."]] },
      { id: "rights", title: "Your rights", body: [
        "You can ask us to access the information we hold about you, to correct it or to delete it, and to withdraw your promotional consent.",
        <>Email {mail} or call {phone}. To protect your data we will verify your identity before answering, usually by confirming the request from the same email or phone you used.</>,
        "If a legal obligation prevents us from deleting some data, we will tell you in our answer."] },
      { id: "security", title: "Security", body: [
        "The site works only over an encrypted connection (HTTPS), requests are stored in a database with access restricted to authorized staff, and nobody can view or delete data directly from the website."] },
      { id: "changes", title: "Changes to this policy", body: [
        "If we change this policy, we will publish the new version here with its effective date."] },
    ],
  },
};

export default async function Page() {
  const { locale } = await getPreferences();
  const lang = locale === "es" ? "es" : "en";
  const t = copy[lang];
  return <main className="editorial-legal" data-policy-version={privacyPolicyVersion}>
    <header>
      <Link href="/" className="tint-text-action">{t.back}</Link>
      <h1 className="editorial-title">{t.title}</h1>
      {draft && <p className="legal-draft" role="note">{t.draft}</p>}
      <p>{t.effective} {effectiveDate ? effectiveDate[lang] : `[${t.pendingDate}]`}</p>
    </header>
    {t.sections.map((section, index) => <section key={section.id} id={section.id} aria-labelledby={"privacy-" + section.id}>
      <h2 id={"privacy-" + section.id}>{index + 1}. {section.title}</h2>
      {section.body.map((part, i) => Array.isArray(part)
        ? <ul key={i}>{part.map((item, j) => <li key={j}>{item}</li>)}</ul>
        : <p key={i}>{part}</p>)}
      {section.preferences && <ConsentLink label={t.choices} />}
    </section>)}
  </main>;
}
