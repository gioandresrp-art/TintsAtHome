
"use client";
import { usePublicQuoteCatalog } from "./vehicleStudio/publicQuote";

export function FilmComparison({ locale }: { locale: "es" | "en" }) {
  const catalog = usePublicQuoteCatalog();
  const es = locale === "es";
  if (!catalog?.length) return <p className="editorial-lead" role="status">
    {es ? "Consulta el configurador para conocer las películas y tonalidades publicadas." : "Use the configurator to see published films and shades."}
  </p>;
  return <div className="editorial-films">
    {catalog.flatMap(area => area.content.films.map(film => <article key={area.portfolio + ":" + film.id}>
      <p className="editorial-kicker">{area.portfolio === "miami" ? "Miami" : "Orlando"}</p>
      <h3>{film.name[locale]}</h3>
      {film.benefits && <p>{film.benefits[locale]}</p>}
      {film.warranty && <p><strong>{es ? "Garantía" : "Warranty"}</strong> · {film.warranty[locale]}</p>}
      <p>{film.shades.map(shade => shade + "%").join(" · ")} VLT</p>
    </article>))}
  </div>;
}
