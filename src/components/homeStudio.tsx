"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import ArrowOutward from "@mui/icons-material/ArrowOutward";
import ThreeDRotation from "@mui/icons-material/ThreeDRotation";
import { QuoteForm } from "./quoteForm";
import { studioCopy } from "./vehicleStudio/copy";
import { availablePanes, bodyTypes, paneGroups, panes, tintPreferences, type BodyType, type Pane, type ShadeChoice } from "./vehicleStudio/options";
import type { FocusRequest } from "./vehicleStudio/cameraFocus";
import { VehicleIdentification, type Identity } from "./vehicleStudio/VehicleIdentification";
import { films, installationModes } from "@/service/quoteInput";

const Loading = () => <span className="studio-loading" role="status"><FormattedMessage id="modelViewer.loading" /></span>;
const VehicleScene = dynamic(() => import("./vehicleStudio/scene"), { ssr: false, loading: Loading });
export function HomeStudio({ locale, load3d }: {
  locale: "en" | "es";
  load3d: string;
}) {
  const ui = studioCopy[locale];
  const [step, setStep] = useState(0);
  const [body, setBody] = useState<BodyType>("suv");
  const [vehicle, setVehicle] = useState<Identity>({ year: "", make: "", model: "" });
  const bodyConfirmed = useRef(false);
  const [selected, setSelected] = useState<readonly Pane[]>([]);
  const [focusRequest, setFocusRequest] = useState<FocusRequest>({});
  const [windows, setWindows] = useState<Partial<Record<Pane, ShadeChoice>>>({});
  const [film, setFilm] = useState<number | null>(null);
  const [installation, setInstallation] = useState<number | null>(null);
  const [zip, setZip] = useState("");
  const [started, setStarted] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const plan = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!stage.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setStarted(true);
        observer.disconnect();
      }
    }, { rootMargin: "140px" });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const go = (next: number) => {
    setPanelOpen(true);
    setStep(next);
    if (window.matchMedia("(max-width: 890px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      plan.current?.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
    }
  };

  const supported = availablePanes(body);
  const incompatible = panes.filter(pane => windows[pane] !== undefined && !supported.includes(pane));
  const active = selected.filter(pane => supported.includes(pane));
  const activeChoice = active.length && active.every(pane => windows[pane] === windows[active[0]]) ? windows[active[0]] : undefined;
  const label = (pane: Pane) => {
    if (body === "sedan" && pane === "cargoLeft") return locale === "es" ? "Custodia izquierda" : "Left quarter glass";
    if (body === "sedan" && pane === "cargoRight") return locale === "es" ? "Custodia derecha" : "Right quarter glass";
    return ui.windows[panes.indexOf(pane)];
  };
  const describe = (choice: ShadeChoice) => {
    if (choice === "advice") return ui.advice;
    if (choice === "pending") return ui.pending;
    if (choice === "none") return ui.noTint;
    return `${choice}%`;
  };
  const selectGlass = (group: readonly Pane[]) => {
    setSelected(group);
    setFocusRequest(group.length === 1 ? { pane: group[0] } : {});
    setWindows(previous => {
      const requested = { ...previous };
      for (const pane of group) requested[pane] ??= "pending";
      return requested;
    });
  };
  const windowSummary = supported.flatMap(pane => {
    const choice = windows[pane];
    return choice === undefined ? [] : [`${label(pane)} — ${describe(choice)}`];
  });
  const summary = [
    [ui.bodies[bodyTypes.indexOf(body)], [vehicle.year, vehicle.make, vehicle.model].map(text => text.trim()).filter(Boolean).join(" ")]
      .filter(Boolean).join(" · "),
    ...windowSummary,
    ...(film === null ? [] : [ui.films[film]]),
    ...(installation === null ? [] : [ui.installation[installation]]),
    ...(zip ? [`${ui.zip}: ${zip}`] : []),
  ];
  const applyChoice = (choice?: ShadeChoice) => {
    setWindows(previous => ({ ...previous, ...Object.fromEntries(active.map(pane => [pane, choice])) }));
  };
  const suggestBody = useCallback((type: BodyType) => {
    if (bodyConfirmed.current) return;
    setBody(type);
    setSceneFailed(false);
    setSelected([]);
    setFocusRequest({});
  }, []);
  const bodyChoices = bodyTypes.map((type, i) => <button key={type} type="button" aria-pressed={body === type}
    onClick={() => {
      bodyConfirmed.current = true;
      if (body !== type) setSceneFailed(false);
      setBody(type);
      setSelected([]);
      setFocusRequest({});
      setStarted(true);
    }}>{ui.bodies[i]}</button>);

  const renderShades = () => <div className="dealer-shade">
    <div className="tint-percent" role="group" aria-label={ui.shade}>
      {tintPreferences.map(({ value, swatch }) => <button key={value} type="button" disabled={!active.length}
        aria-pressed={activeChoice === value} onClick={() => applyChoice(value)}>
        <i style={{ backgroundColor: swatch }} aria-hidden="true" /><strong>{value}%</strong>
      </button>)}
    </div>
    <div className="tint-scale"><span>{ui.lighter}</span><span>{ui.darker}</span></div>
    <div className="vehicle-choice dealer-advice">
      <button type="button" disabled={!active.length} aria-pressed={activeChoice === "none"} onClick={() => applyChoice("none")}>{ui.noTint}</button>
      <button type="button" disabled={!active.length} aria-pressed={activeChoice === "advice"} onClick={() => applyChoice("advice")}>{ui.advice}</button>
      {active.some(pane => windows[pane] !== undefined) &&
        <button type="button" onClick={() => applyChoice()}>{ui.remove}</button>}
    </div>
  </div>;

  const renderSummary = (items: string[]) => <div className="vehicle-summary" aria-live="polite">
    <strong>{ui.summary}</strong>
    {items.length ? <ul>{items.map((value, index) => <li key={index}>{value}</li>)}</ul> : <p>{ui.empty}</p>}
  </div>;

  return (
    <div className="studio-grid vehicle-experience tint-experience dealer-experience" id="contact">
      <div className="studio-viewer" id="tint-preview">
        <div className="studio-toolbar">
          <span><ThreeDRotation fontSize="small" aria-hidden="true" /> {ui.tint}</span>
          <div className="tint-view-modes">
            {started && !sceneFailed && <button type="button"
              className="viewer-alternative" aria-pressed={showResult}
              onClick={() => setShowResult(previous => !previous)}>{ui.showResult}</button>}
          </div>
        </div>
        <div className="studio-stage tint-showroom" ref={stage}>
          {started && !sceneFailed ? (
            <VehicleScene body={body} windows={windows} active={step === 1 ? active : []} showResult={showResult}
              focusRequest={focusRequest} onPick={pane => { selectGlass([pane]); setStep(1); setPanelOpen(true); }} onFailure={() => setSceneFailed(true)}
              label={ui.label} actions={[ui.actions[0], ui.actions[1], ui.actions[2], ui.actions[3], ui.actions[4]]} />
          ) : (
            <>
              {sceneFailed ? <div className="studio-error">
                <span role="status">{ui.fallback}</span>
                <button type="button" onClick={() => setSceneFailed(false)}>{ui.retry}</button>
              </div>
                : <button className="home-button studio-open" type="button" onClick={() => setStarted(true)}>{load3d}</button>}
            </>
          )}
          {!sceneFailed && step === 1 && active.length === 1 &&
            <span className="dealer-glass-feedback" role="status">{ui.selectedGlass} · {label(active[0])}
              {typeof windows[active[0]] === "number" && ` · ${windows[active[0]]}%`}
            </span>}
        </div>
        <div className="vehicle-tools">
          <p>{ui.instruction}</p>
          <p className="tint-disclaimer">{ui.representative}</p>
          {step === 0 && <div className="vehicle-choice vehicle-mobile-body" role="group" aria-label={ui.steps[0]}>{bodyChoices}</div>}
          {step === 1 && active.length > 0 && <div className="tint-mobile-controls">
            <p>{ui.targeting} <strong>{active.map(label).join(", ")}</strong></p>
            {renderShades()}
          </div>}
        </div>
      </div>

      <aside className="studio-plan" ref={plan} aria-labelledby="quote-preview-title" data-panel-open={panelOpen}>
        <header>
          <span className="tint-step-count">{ui.step} {step + 1} {ui.of} {ui.steps.length}</span>
          <h3 id="quote-preview-title">{ui.title}</h3><p>{ui.subtitle}</p>
          <progress value={step + 1} max={ui.steps.length} aria-label={`${ui.step} ${step + 1} ${ui.of} ${ui.steps.length}`} />
        </header>
        <button className="studio-panel-toggle" type="button" aria-expanded={panelOpen} aria-controls="studio-panel-body"
          onClick={() => setPanelOpen(open => !open)}>{panelOpen ? ui.collapseOptions : ui.expandOptions}</button>
        <div className="studio-panel-body" id="studio-panel-body">
        <ol className="quote-steps tint-steps">
          {ui.steps.map((name, index) => <li key={name}><button type="button" aria-current={step === index ? "step" : undefined}
            onClick={() => go(index)}><span>{index + 1}</span><b>{name}</b></button></li>)}
        </ol>
        <div className="quote-steps-panel">
          <fieldset hidden={step !== 0}>
            <legend>{ui.steps[0]}</legend>
            <VehicleIdentification locale={locale} identity={vehicle} onChange={next => {
              if (next.year !== vehicle.year || next.make !== vehicle.make || next.model !== vehicle.model) bodyConfirmed.current = false;
              setVehicle(next);
            }} onSuggestedBody={suggestBody} />
            <div className="vehicle-choice tint-option-cards">{bodyChoices}</div>
            {incompatible.length > 0 && <p className="tint-disclaimer" role="status">{ui.unavailableGlass} {incompatible.map(label).join(", ")}</p>}
          </fieldset>
          {step === 1 && <div className="dealer-customize">
            <fieldset>
              <legend>{ui.chooseGlass}</legend>
              <div className="dealer-groups">
                {paneGroups.map((group, index) => {
                  const available = group.filter(pane => supported.includes(pane));
                  return <button type="button" key={ui.groups[index]} disabled={!available.length}
                    aria-pressed={available.length > 0 && active.length === available.length && available.every(pane => active.includes(pane))}
                    onClick={() => selectGlass(available)}><i aria-hidden="true" />{ui.groups[index]}</button>;
                })}
              </div>
              <details className="dealer-individual"><summary>{ui.individual}</summary>
                <div className="vehicle-choice">
                  {supported.map(pane => <button key={pane} type="button" aria-pressed={active.length === 1 && active.includes(pane)}
                    onClick={() => selectGlass([pane])}>{label(pane)}
                    {typeof windows[pane] === "number" && <small>{windows[pane]}%</small>}</button>)}
                </div>
              </details>
            </fieldset>
            <fieldset>
              <legend>{ui.shade}</legend>
              <p className="tint-targets">{active.length ? <>{ui.targeting} <strong>{active.map(label).join(", ")}</strong></> : ui.chooseFirst}</p>
              {renderShades()}
              <p className="tint-disclaimer">{ui.note}</p>
              <a href="#tint-preview" className="tint-text-action tint-mobile-controls">{ui.seeVehicle}</a>
            </fieldset>
            {renderSummary(windowSummary)}
          </div>}
          {step === 2 && <fieldset>
              <legend>{ui.film}</legend>
              <div className="quote-choice-grid tint-radio">{ui.films.map((name, index) => <label key={name}>
                <input type="radio" name="studio-film" checked={film === index} onChange={() => setFilm(index)} />{name}
              </label>)}</div>
            </fieldset>}
          {step === 3 && <fieldset>
            <legend>{ui.steps[3]}</legend>
            <div className="quote-choice-grid tint-radio">{ui.installation.map((name, index) => <label key={name}>
              <input type="radio" name="studio-installation" checked={installation === index} onChange={() => setInstallation(index)} />{name}
            </label>)}</div>
            <div className="quote-fields"><label>{ui.zip}<input type="text" inputMode="numeric" maxLength={5}
              autoComplete="postal-code" value={zip} onChange={event => setZip(event.target.value.replace(/[^0-9]/g, ""))} /></label></div>
          </fieldset>}
          <div hidden={step !== 4}>
            {renderSummary(summary)}
            <QuoteForm requestDetails={`${ui.summary}\n${summary.join("\n")}`} vehicle={{
              body, ...vehicle, zip,
              glass: Object.fromEntries(supported.filter(pane => windows[pane] !== undefined).map(pane => [pane, windows[pane]])),
              film: film === null ? null : films[film],
              installation: installation === null ? null : installationModes[installation],
            }} />
          </div>
        </div>
        <div className="quote-step-actions">
          {step > 0 && <button type="button" className="quote-back" onClick={() => go(step - 1)}>{ui.back}</button>}
          {step < 4 && <button type="button" className="home-button home-button-primary" disabled={step === 3 && zip.length > 0 && zip.length !== 5}
            onClick={() => go(step + 1)}>{ui.next}<ArrowOutward fontSize="small" /></button>}
        </div>
        </div>
      </aside>
    </div>
  );
}
