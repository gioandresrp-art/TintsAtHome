import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import ArrowOutward from "@mui/icons-material/ArrowOutward";
import WbSunnyOutlined from "@mui/icons-material/WbSunnyOutlined";
import ThermostatOutlined from "@mui/icons-material/ThermostatOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import ShieldOutlined from "@mui/icons-material/ShieldOutlined";
import AirOutlined from "@mui/icons-material/AirOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import DirectionsCarOutlined from "@mui/icons-material/DirectionsCarOutlined";
import { FilmComparison } from "@/components/filmComparison";
import { MobileServiceVideo } from "@/components/mobileServiceVideo";
import { HomeStudio } from "@/components/homeStudio";
import { HomeActions } from "@/components/homeActions";
import { BrandMark } from "@/components/brandMark";
import { achievementStats, carWashIncludes, foundersPictures, servicesArray } from "@/constants";
import { businessContact, businessHours } from "@/businessContact";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import { getPreferences } from "./preferences";
import { homeCopy } from "./home-copy";
import styles from "./home-hero.module.css";
import { canonical, serviceSlugs, siteOrigin } from "./siteSeo";

const serviceOrder = serviceSlugs;
const benefitIcons = [WbSunnyOutlined, ThermostatOutlined, DirectionsCarOutlined];
const educationIcons = [WbSunnyOutlined, ThermostatOutlined, VisibilityOffOutlined, ShieldOutlined, AirOutlined];

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getPreferences();
  return {
    alternates: canonical("/"),
    title: locale === "es" ? "Window Tint y protección de pintura | Tints At Home" : "Window Tinting & Paint Protection | Tints At Home",
    description: locale === "es"
      ? "Polarizado automotriz, residencial y comercial, protección de pintura y servicio móvil en Florida. Explora el simulador 3D y solicita una cotización."
      : "Automotive, residential and commercial window tint, paint protection and mobile installation in Florida. Explore our 3D simulator and request a quote.",
  };
}

export default async function Home() {
  const { locale } = await getPreferences();
  const copy = homeCopy[locale];
  const messages: Record<string, string> = locale === "es" ? spanish : english;

  return (
    <main className="home-shell">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "Organization", "@id": `${siteOrigin}/#organization`,
        name: "Tints At Home", url: siteOrigin, telephone: businessContact.phone.target,
        sameAs: [businessContact.instagram.href],
      }).replace(/</g, "\\u003c") }} />
      <section id="home" className={styles.hero} aria-labelledby="home-title">
        <div className={styles.photo}>
          <Image src="/services/tinting.webp" alt="" fill priority sizes="(max-width: 720px) 100vw, 69vw" />
        </div>
        <div className={`home-width ${styles.content}`}>
          <div className={styles.intro}>
            <h1 id="home-title">{copy.heroTitle.map(line => <span key={line}>{line}</span>)}</h1>
            <p>{copy.tagline}</p>
            <div className={styles.actions}>
              <a className="home-button home-button-primary" href="#showroom-3d" aria-describedby="hero-showroom-note">
                {copy.heroShowroom}<ArrowOutward aria-hidden="true" fontSize="small" />
              </a>
              <a className="home-button home-button-ghost" href="#configure">{copy.heroQuote}</a>
            </div>
            <p id="hero-showroom-note" className={styles.showroomNote}>{copy.heroShowroomNote}</p>
          </div>
          <nav className={styles.services} aria-label={copy.explore}>
            {serviceOrder.slice(0, 3).map((slug, index) => (
              <Link key={slug} href={`/services/${slug}`}>
                {copy.heroServices[index]}<ArrowOutward aria-hidden="true" fontSize="inherit" />
              </Link>
            ))}
          </nav>
        </div>
        <ul className={`home-width ${styles.benefits}`}>
          {copy.benefits.map((benefit, index) => {
            const Icon = benefitIcons[index];
            return <li key={benefit}><Icon aria-hidden="true" />{benefit}</li>;
          })}
        </ul>
      </section>

      <section className="home-section home-band" aria-labelledby="difference-title">
        <div className="home-width education-grid">
          <div>
            <div className="section-intro">
              <p className="home-kicker"><span />{copy.difference}</p>
              <h2 id="difference-title">{copy.differenceTitle}</h2>
              <p>{copy.differenceIntro}</p>
            </div>
            <figure className="film-diagram" aria-label={`${copy.sun} → ${copy.filmLayer} → ${copy.inside}`}>
              <div className="diagram-sun"><WbSunnyOutlined aria-hidden="true" /><span>{copy.sun}</span></div>
              <div aria-hidden="true" className="diagram-rays"><i /><i /><i /></div>
              <div className="diagram-glass"><span>{copy.filmLayer}</span></div>
              <div aria-hidden="true" className="diagram-rays diagram-muted"><i /><i /><i /></div>
              <div className="diagram-interior"><ShieldOutlined aria-hidden="true" /><span>{copy.inside}</span></div>
            </figure>
          </div>
          <ul className="education-list">
            {copy.education.map(([title, description], index) => {
              const Icon = educationIcons[index];
              return <li key={title}><Icon aria-hidden="true" /><div><h3>{title}</h3><p>{description}</p></div></li>;
            })}
          </ul>
        </div>
      </section>

      <section id="technology" className="home-section home-width">
        <div className="section-intro">
          <p className="home-kicker"><span />{copy.technology}</p>
          <h2>{copy.technologyTitle}</h2>
          <p>{copy.technologyIntro}</p>
        </div>
        <FilmComparison locale={locale} />
        <p className="spec-note">{copy.specNote}</p>
      </section>

      <section id="configure" className="home-section studio-section">
        <div className="home-width">
          <div className="section-intro studio-intro">
            <p className="home-kicker"><span />{copy.studio}</p>
            <h2>{copy.studioTitle}</h2>
            <p>{copy.studioIntro}</p>
          </div>
          <HomeStudio locale={locale} load3d={copy.load3d} />
        </div>
      </section>

      <section id="services" className="home-section home-width">
        <div className="section-intro">
          <p className="home-kicker"><span />{copy.explore}</p>
          <h2>{copy.servicesTitle}</h2>
          <p>{copy.servicesIntro}</p>
        </div>
        <ul className="service-grid home-service-editorial">
          {serviceOrder.map((slug, index) => {
            const service = slug === "carwash" ? carWashIncludes : servicesArray.find(({ service }) => service === slug)!;
            const [title, description] = copy.services[index];
            return (
              <li key={slug}>
                <Link className="service-card" href={`/services/${slug}`}>
                  <div className="service-media">
                    <Image src={slug === "carwash" ? "/services/carwashBackground.png" : service.image} alt="" fill sizes={index === 0 ? "(max-width: 720px) 90vw, 58vw" : index < 3 ? "(max-width: 600px) 90vw, 45vw" : "180px"} />
                  </div>
                  <div className="service-copy"><h3>{title}</h3><p>{description}</p><span>{copy.details} <ArrowOutward fontSize="inherit" /></span></div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="gallery" className="home-section editorial-shell" aria-labelledby="gallery-title">
        <div className="section-intro"><h2 id="gallery-title">{locale === "es" ? "Acabados y aplicaciones" : "Finishes and applications"}</h2></div>
        <div className="editorial-gallery">
          {servicesArray.filter(service => ["automotive-tinting", "paint-protection-film", "residential-tinting"].includes(service.service)).map(service =>
            <figure key={service.service}>
              <div className="editorial-gallery-media"><Image src={service.image} alt={messages[service.title]} fill sizes="(max-width: 680px) 90vw, 36vw" /></div>
              <figcaption><Link href={"/services/" + service.service}>{messages[service.title]}</Link></figcaption>
            </figure>)}
        </div>
      </section>

      <section id="locations" className="home-section home-band service-film-section">
        <div className="home-width mobile-service mobile-service-editorial">
          <div className="section-intro">
            <p className="home-kicker"><span />{copy.mobile}</p>
            <h2>{copy.mobileTitle}</h2>
            <p>{copy.mobileText}</p>
            <p>{copy.otherInstallation}</p>
          </div>
          <MobileServiceVideo locale={locale} label={copy.mobile} />
          <div className="mobile-service-actions">
            <a className="home-button home-button-primary" href="#contact">{copy.mobileCta}<ArrowOutward fontSize="small" /></a>
            <a className="home-button home-button-secondary" href={businessContact.directions}>{copy.directions}<PlaceOutlined fontSize="small" /></a>
            <p className="service-region">{copy.region}</p>
            <ul className="location-list">
              {["Miami", "Orlando"].map((city) => <li key={city}><PlaceOutlined aria-hidden="true" fontSize="small" />{city}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="about" className="home-section home-width trust-grid">
        <div className="section-intro">
          <p className="home-kicker"><span />{copy.trust}</p>
          <h2>{copy.trustTitle}</h2>
          <p>{messages["block.aboutUs.left.description.1"]}</p>
          <details className="home-story">
            <summary>{messages["block.aboutUs.right.subtitle"]}</summary>
            <p>{messages["block.aboutUs.left.description.2"]}</p>
            <p>{messages["block.aboutUs.right.paragraph"]}</p>
            <p>{messages["block.aboutUs.right.founders"]}</p>
          </details>
        </div>
        <ul className="team-grid">
          {foundersPictures.map((founder) => (
            <li key={founder.name}>
              <div><Image src={founder.source} alt="" fill sizes="(max-width: 768px) 45vw, 22vw" /></div>
              <p>{founder.name}</p>
              {founder.role && <p className="team-role">{messages[founder.role]}</p>}
            </li>
          ))}
        </ul>
        <dl className="team-stats">
          {achievementStats.map(({ label, end }) => <div key={label}>
            <dt>{messages[label]}</dt><dd>{new Intl.NumberFormat(locale).format(end)}+</dd>
          </div>)}
        </dl>
      </section>

      <section id="academy" className="home-section home-width">
        <div className="academy-card">
          <Image src="/services/tinting.webp" alt="" fill sizes="(max-width: 800px) 95vw, 85vw" />
          <div className="academy-scrim" />
          <div className="section-intro">
            <BrandMark variant="academy" />
            <h2>{copy.academyTitle}</h2>
            <p>{copy.academyText}</p>
            <ul>{copy.academyTopics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
            <a className="home-button home-button-ghost" href={`${businessContact.email.href}?subject=Tints%20At%20Home%20Academy`}>{copy.academyCta}<ArrowOutward fontSize="small" /></a>
          </div>
        </div>
      </section>

      <section id="contact-info" className="home-section home-width home-contact">
        <div className="section-intro">
          <p className="home-kicker"><span />{copy.quote}</p>
          <h2>{copy.contactTitle}</h2>
          <p>{copy.contactText}</p>
          <a href={businessContact.phone.href} className="contact-phone">{businessContact.phone.text} <ArrowOutward fontSize="small" /></a>
          <p className="contact-hours"><a href={businessContact.location.href}>{businessContact.location.text}</a></p>
          <div className="contact-hours">
            <h3>{messages["block.contactUs.contactInfo.subtitle"]}</h3>
            {businessHours.map((key) => <p key={key}>{messages[key]}</p>)}
          </div>
        </div>
        <div className="home-buttons">
          <a className="home-button home-button-primary" href="#contact">{copy.quote}<ArrowOutward fontSize="small" /></a>
          <a className="home-button home-button-secondary" href={businessContact.whatsapp.href}>WhatsApp<ArrowOutward fontSize="small" /></a>
        </div>
      </section>
      <HomeActions call={copy.call} quote={copy.quote} label={copy.formNav} />
    </main>
  );
}
