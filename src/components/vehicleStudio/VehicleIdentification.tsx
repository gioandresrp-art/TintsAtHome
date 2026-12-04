"use client";

import { useEffect, useId, useState } from "react";
import type { BodyType } from "./options";

export type Identity = { year: string; make: string; model: string };

type Catalog = { options?: string[]; body?: BodyType | null };
const empty = { query: "", data: null as Catalog | null, error: false };

function useCatalog(query: string) {
  const [result, setResult] = useState(empty);
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    fetch(`/api/vehicle-catalog?${query}`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json() as Promise<Catalog>;
      })
      .then(data => { if (!controller.signal.aborted) setResult({ query, data, error: false }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ query, data: null, error: true }); });
    return () => controller.abort();
  }, [query]);
  return query && result.query === query ? result : empty;
}

const label = {
  en: {
    catalog: "Search the vehicle catalog", manual: "Enter manually", year: "Year", make: "Make", model: "Model",
    chooseYear: "Select a year", chooseMake: "Find and confirm a make", chooseModel: "Find a model",
    loading: "Loading catalog…", unavailable: "The catalog is unavailable for this selection. You can enter it manually.",
    bodyUnknown: "Confirm the body style below if it differs from the preview.",
    bodyMatched: "Body style suggested by the catalog. You can change it below.",
  },
  es: {
    catalog: "Buscar en el catálogo", manual: "Escribir manualmente", year: "Año", make: "Marca", model: "Modelo",
    chooseYear: "Selecciona un año", chooseMake: "Busca y confirma una marca", chooseModel: "Busca un modelo",
    loading: "Cargando catálogo…", unavailable: "El catálogo no está disponible para esta selección. Puedes introducirla manualmente.",
    bodyUnknown: "Confirma la carrocería abajo si es diferente a la vista previa.",
    bodyMatched: "Carrocería sugerida por el catálogo. Puedes cambiarla abajo.",
  },
};

function catalogQuery(kind: string, fields: Partial<Identity>) {
  return new URLSearchParams({ kind, ...fields }).toString();
}

const match = (options: string[], input: string) => options.find(option => option.toUpperCase() === input.trim().toUpperCase());

export function VehicleIdentification({ locale, identity, onChange, onSuggestedBody }: {
  locale: "en" | "es";
  identity: Identity;
  onChange: (identity: Identity) => void;
  onSuggestedBody: (body: BodyType) => void;
}) {
  const ui = label[locale];
  const id = useId();
  const [manual, setManual] = useState(false);
  const [confirmedMake, setConfirmedMake] = useState("");
  const [confirmedModel, setConfirmedModel] = useState("");
  const topYear = new Date().getUTCFullYear() + 1;
  const makes = useCatalog(!manual && identity.year ? catalogQuery("makes", { year: identity.year }) : "");
  const models = useCatalog(!manual && identity.year && confirmedMake ? catalogQuery("models", { year: identity.year, make: confirmedMake }) : "");
  const classification = useCatalog(!manual && identity.year && confirmedMake && confirmedModel
    ? catalogQuery("body", { year: identity.year, make: confirmedMake, model: confirmedModel }) : "");
  const makesList = makes.data?.options ?? [];
  const modelsList = models.data?.options ?? [];
  const suggested = classification.data?.body;

  useEffect(() => {
    if (suggested === "sedan" || suggested === "suv" || suggested === "pickup") onSuggestedBody(suggested);
  }, [suggested, onSuggestedBody]);

  const changeYear = (year: string) => {
    setConfirmedMake("");
    setConfirmedModel("");
    onChange({ year, make: "", model: "" });
  };
  const confirmMake = () => {
    if (manual) return;
    const name = match(makesList, identity.make);
    if (!name || name === confirmedMake) return;
    setConfirmedMake(name);
    onChange({ ...identity, make: name, model: "" });
  };
  const confirmModel = () => {
    if (manual) return;
    const name = match(modelsList, identity.model);
    if (!name || name === confirmedModel) return;
    setConfirmedModel(name);
    onChange({ ...identity, model: name });
  };
  const unavailable = makes.error || models.error || makes.data?.options?.length === 0 || models.data?.options?.length === 0;
  const loading = !manual && !!identity.year && !unavailable && (!makes.data || (!!confirmedMake && !models.data));

  return (
    <>
      <div className="vehicle-choice vehicle-entry-mode">
        <button type="button" aria-pressed={!manual} onClick={() => {
          setManual(false);
          setConfirmedMake("");
          setConfirmedModel("");
        }}>{ui.catalog}</button>
        <button type="button" aria-pressed={manual} onClick={() => setManual(true)}>{ui.manual}</button>
      </div>
      <div className="quote-fields vehicle-identity">
        <label>{ui.year}{manual ? (
          <input inputMode="numeric" maxLength={4} value={identity.year} onChange={e => onChange({ ...identity, year: e.target.value.replace(/\D/g, "") })} />
        ) : (
          <select value={identity.year} onChange={e => changeYear(e.target.value)}>
            <option value="">{ui.chooseYear}</option>
            {Array.from({ length: topYear - 1995 }, (_, i) => topYear - i).map(year => <option key={year}>{year}</option>)}
            {identity.year && (+identity.year < 1996 || +identity.year > topYear) && <option>{identity.year}</option>}
          </select>
        )}</label>
        <label>{ui.make}
          <input list={manual ? undefined : id + "-makes"} value={identity.make} maxLength={60}
            placeholder={manual ? undefined : ui.chooseMake} disabled={!manual && !identity.year}
            onChange={event => {
              setConfirmedMake("");
              setConfirmedModel("");
              onChange({ ...identity, make: event.target.value, model: "" });
            }} onBlur={confirmMake} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); confirmMake(); } }} />
          {!manual && <datalist id={id + "-makes"}>{makesList.map(name => <option key={name} value={name} />)}</datalist>}
        </label>
        <label>{ui.model}
          <input list={manual ? undefined : id + "-models"} value={identity.model} maxLength={60}
            placeholder={manual ? undefined : ui.chooseModel} disabled={!manual && !confirmedMake}
            onChange={event => {
              setConfirmedModel("");
              onChange({ ...identity, model: event.target.value });
            }} onBlur={confirmModel} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); confirmModel(); } }} />
          {!manual && <datalist id={id + "-models"}>{modelsList.map(name => <option key={name} value={name} />)}</datalist>}
        </label>
      </div>
      <p className="vehicle-catalog-state" role="status">
        {manual ? null : unavailable ? ui.unavailable : loading ? ui.loading : suggested ? ui.bodyMatched : confirmedModel ? ui.bodyUnknown : null}
      </p>
    </>
  );
}
