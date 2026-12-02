"use client";

import { useState } from "react";

export function FilmComparison({ label, specs, years }: { label: string; specs: readonly string[]; years: readonly string[] }) {
  const [metric, setMetric] = useState(0);
  const values = [["70%", "99%", years[0]], ["99%", "99%", years[1]]];
  return (
    <>
      <fieldset className="film-metrics">
        <legend>{label}</legend>
        {specs.map((name, index) => <label key={name}>
          <input type="radio" name="film-metric" checked={index === metric} onChange={() => setMetric(index)} />
          <span>{name}</span>
        </label>)}
      </fieldset>
      <div className="technology-grid" aria-live="polite">
        {["Ceramic", "Ultra Ceramic"].map((name, index) => (
          <article key={name} className="technology-card">
            <h3>{name}</h3>
            <p className="film-value">{values[index][metric]}</p>
            <p className="film-unit">{specs[metric]}</p>
            {metric < 2 && <div className="film-meter" aria-hidden="true"><i style={{ width: values[index][metric] }} /></div>}
          </article>
        ))}
      </div>
    </>
  );
}
