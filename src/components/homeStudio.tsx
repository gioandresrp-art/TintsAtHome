"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";
import ArrowOutward from "@mui/icons-material/ArrowOutward";
import ThreeDRotation from "@mui/icons-material/ThreeDRotation";
import { studioCopy } from "./vehicleStudio/copy";
import { availablePanes, bodyTypes, paneGroups, panes, tintPreferences, type BodyType, type Pane, type ShadeChoice } from "./vehicleStudio/options";
import type { FocusRequest } from "./vehicleStudio/cameraFocus";
import { showroomModels, showroomModelForBody, type ShowroomModel } from "./vehicleStudio/showroomModels";
import { VehicleIdentification, type Identity } from "./vehicleStudio/VehicleIdentification";
import { films, installationModes } from "@/service/quoteInput";
import { VehicleGlassDiagram } from "./vehicleStudio/vehicleGlassDiagram";
import { useTurnstile } from "./turnstileChallenge";
import { knownContact, readQuoteSession, rememberQuoteSession } from "./vehicleStudio/quoteSession";
import { AnotherQuote, ContactFields, QuoteConfirmation, QuoteReview, contactComplete, emptyContact, requestCopy, useQuoteSubmission,
  type ContactDraft, type ReviewRow } from "./vehicleStudio/quoteRequest";
import { track, trackOnce } from "@/utils/analytics";

const reviewStep = 4;

const Loading = () => <span className="studio-loading" role="status"><FormattedMessage id="modelViewer.loading" /></span>;
const VehicleScene = dynamic(() => import("./vehicleStudio/scene"), { ssr: false, loading: Loading });
export function HomeStudio({ locale, load3d }: {
  locale: "en" | "es";
  load3d: string;
}) {
  const ui = studioCopy[locale];
  const [step, setStep] = useState(0);
  const [model, setModel] = useState(showroomModels[0]);
  const body = model.body;
  const [vehicle, setVehicle] = useState<Identity>({ year: "", make: "", model: "" });
  const bodyConfirmed = useRef(false);
  const [selected, setSelected] = useState<readonly Pane[]>([]);
  const [focusRequest, setFocusRequest] = useState<FocusRequest>({});
  const [windows, setWindows] = useState<Partial<Record<Pane, ShadeChoice>>>({});
  const [film, setFilm] = useState<number | null>(null);
  const [in3d, setIn3d] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [studioLight, setStudioLight] = useState<"studio" | "day" | "dusk" | "night">("studio");
  const [installation, setInstallation] = useState<number | null>(null);
  const [zip, setZip] = useState(() => readQuoteSession().zip);
  const [sceneFailed, setSceneFailed] = useState(false);
  const showroom = useRef<HTMLDivElement>(null);
  const handledShowroomLink = useRef(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const plan = useRef<HTMLElement>(null);
  // Contact details live in memory only, so they can be reused for another request during this visit.
  const [contact, setContact] = useState<ContactDraft>(() => ({ ...emptyContact, ...knownContact() }));
  // Shared with the other quote forms of this visit (memory only).
  useEffect(() => rememberQuoteSession({ firstName: contact.firstName, lastName: contact.lastName, email: contact.email, phone: contact.phone }),
    [contact.firstName, contact.lastName, contact.email, contact.phone]);
  useEffect(() => { if (/^[0-9]{5}$/.test(zip)) rememberQuoteSession({ zip }); }, [zip]);
  const [phase, setPhase] = useState<"edit" | "done" | "another">("edit");
  const [reference, setReference] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const challenge = useTurnstile(locale, step === reviewStep && phase === "edit");
  const submission = useQuoteSubmission(challenge.reset);
  const rq = requestCopy[locale];

  const go = (next: number) => {
    if (next === step) return;
    if (next > step) trackOnce("quote_start:configurator", "quote_start", { quote_flow: "configurator" });
    track("quote_step_view", { quote_flow: "configurator", quote_step: next + 1, previous_step: step + 1 });
    // Only the configuration, never the contact details or the ZIP. Once per distinct configuration.
    if (next === reviewStep) {
      const configured = { vehicle_body: body, glass_count: requested.length, film_selected: film === null ? "none" : films[film],
        installation_type: selectedMode ?? "none", quote_flow: "configurator" };
      trackOnce(`vehicle_configured:${round}:${Object.values(configured).join("|")}`, "vehicle_configured", configured);
    }
    if (next === 2 && step !== 2) setSelected(requested);
    setPanelOpen(true);
    setShowResult(false);
    setStep(next);
    submission.clearFailure();
    revealPanel();
  };
  function revealPanel() {
    if (!window.matchMedia("(max-width: 890px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    plan.current?.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
  }
  const finish = (accepted: string) => {
    setReference(accepted);
    setContact(previous => ({ ...previous, message: "" }));
    setPhase("done");
    setPanelOpen(true);
    revealPanel();
  };

  const supported = availablePanes(body);
  const selectedMode = installation === null ? null : installationModes[installation];
  const selection = { body, ...vehicle, zip,
    glass: Object.fromEntries(supported.filter(pane => windows[pane] !== undefined).map(pane => [pane, windows[pane]])),
    film: film === null ? null : films[film], installation: selectedMode };
  const incompatible = panes.filter(pane => windows[pane] !== undefined && !supported.includes(pane));
  const requested = supported.filter(pane => windows[pane] !== undefined);
  const hasAppliedTint = requested.some(pane => typeof windows[pane] === "number");
  const active = step === 1 ? requested : selected.filter(pane => supported.includes(pane) && windows[pane] !== undefined);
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
  const toggleGlass = (group: readonly Pane[], fromViewer = false) => {
    setShowOriginal(false);
    const remove = group.every(pane => step === 2 ? active.includes(pane) : windows[pane] !== undefined);
    setShowResult(false);
    if (step === 2) {
      setSelected(remove ? active.filter(pane => !group.includes(pane)) : [...new Set([...active, ...group])]);
      if (!remove) setWindows(previous => {
        const next = { ...previous };
        for (const pane of group) next[pane] ??= "pending";
        return next;
      });
    } else {
      setWindows(previous => {
        const next = { ...previous };
        for (const pane of group) {
          if (remove) delete next[pane];
          else next[pane] ??= "pending";
        }
        return next;
      });
      setSelected([]);
    }
    if (fromViewer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(12);
    if (!fromViewer || !remove) setFocusRequest(group.length === 1 && !remove ? { pane: group[0] } : {});
    if (step !== 1 && step !== 2) {
      setStep(1);
      setPanelOpen(true);
    }
  };
  const windowSummary = supported.flatMap(pane => {
    const choice = windows[pane];
    return choice === undefined ? [] : [`${label(pane)} — ${describe(choice)}`];
  });
  const applyChoice = (choice?: ShadeChoice) => {
    setShowOriginal(false);
    setWindows(previous => {
      const next = { ...previous };
      for (const pane of active) {
        if (choice === undefined) delete next[pane];
        else next[pane] = choice;
      }
      return next;
    });
    if (choice === undefined) setSelected([]);
  };
  const resetTint = () => {
    setShowOriginal(false);
    setShowResult(false);
    setWindows({});
    setSelected([]);
    setFocusRequest({});
    setFilm(null);
  };
  const suggestBody = useCallback((type: BodyType) => {
    if (bodyConfirmed.current) return;
    setModel(previous => previous.body === type ? previous : showroomModelForBody(type));
    setSceneFailed(false);
    setSelected([]);
    setFocusRequest({});
  }, []);
  const chooseModel = (next: ShowroomModel) => {
    setShowOriginal(false);
    bodyConfirmed.current = true;
    setModel(next);
    setSceneFailed(false);
    setSelected([]);
    setFocusRequest({});
  };

  const openShowroom = useCallback(() => {
    if (step === 0 && !bodyConfirmed.current && !vehicle.year && !vehicle.make && !vehicle.model && Object.keys(windows).length === 0) {
      setModel(showroomModelForBody("sedan"));
    }
    setSceneFailed(false);
    setIn3d(true);
  }, [step, vehicle.year, vehicle.make, vehicle.model, windows]);

  useEffect(() => {
    const enterFromHome = () => {
      if (window.location.hash !== "#showroom-3d") return;
      handledShowroomLink.current = true;
      openShowroom();
      showroom.current?.focus({ preventScroll: true });
    };
    const reopen = (event: MouseEvent) => {
      if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
        && event.target instanceof Element && event.target.closest('a[href="#showroom-3d"]')) enterFromHome();
    };
    if (!handledShowroomLink.current) enterFromHome();
    window.addEventListener("hashchange", enterFromHome);
    document.addEventListener("click", reopen);
    return () => {
      window.removeEventListener("hashchange", enterFromHome);
      document.removeEventListener("click", reopen);
    };
  }, [openShowroom]);

  const editingGlass = (step === 1 || step === 2) && active.length > 0;
  const highlighted = editingGlass && !showResult && !(in3d && showOriginal) ? active : [];
  const es = locale === "es";

  const identityText = [vehicle.year, vehicle.make, vehicle.model].map(text => text.trim()).filter(Boolean).join(" ");
  const reviewRows: ReviewRow[] = [
    { key: "vehicle", label: rq.vehicle, edit: 0, content: <>{ui.bodies[bodyTypes.indexOf(body)]} · {identityText || <em>{rq.notProvided}</em>}</> },
    { key: "glass", label: rq.glass, edit: requested.length ? 2 : 1, content: requested.length ? <span className="quote-review-glass">
      {requested.map(pane => <span key={pane}><span>{label(pane)}</span><b>{describe(windows[pane]!)}</b></span>)}</span> : <em>{rq.notProvided}</em> },
    { key: "film", label: rq.film, edit: 2, content: film === null || films[film] === "Advice requested" ? rq.filmAdvice : ui.films[film] },
    { key: "installation", label: rq.installation, edit: 3, content: installation === null && !zip ? <em>{rq.notProvided}</em>
      : <>{installation === null ? rq.notProvided : ui.installation[installation]} · {ui.zip} {zip || "—"}</> },
    { key: "contact", label: rq.contactRow, edit: 3, content: contactComplete(contact) ? <span className="quote-review-contact" data-clarity-mask="True">
      <span>{contact.firstName.trim()} {contact.lastName.trim()}</span><span>{contact.email.trim()} · {contact.phone.trim()}</span>
      {contact.message.trim() && <span className="quote-review-note">“{contact.message.trim()}”</span>}</span> : <em>{rq.notProvided}</em> },
  ];
  const missing = [
    ...(requested.length ? [] : [{ text: rq.missingGlass, edit: 1 }]),
    ...(installation !== null && /^\d{5}$/.test(zip) ? [] : [{ text: rq.missingInstall, edit: 3 }]),
    ...(contactComplete(contact) ? [] : [{ text: rq.missingContact, edit: 3 }]),
  ];
  const submitQuote = async () => {
    if (missing.length || submission.sending) return;
    const turnstile = challenge.takeToken();
    if (!turnstile) return;
    const accepted = await submission.send({ contact, marketing: contact.marketing, service: "Automotive Tinting", vehicle: selection, website: honeypot.current?.value ?? "",
      locale, turnstile, flow: "configurator" });
    if (accepted) finish(accepted);
  };
  const [round, setRound] = useState(0);
  const startAnotherVehicle = () => {
    resetTint();
    setVehicle({ year: "", make: "", model: "" });
    bodyConfirmed.current = false;
    setModel(showroomModels[0]);
    setSceneFailed(false);
    setIn3d(false);
    setRound(value => value + 1);
    setReference("");
    setStep(0);
    setPanelOpen(true);
    setPhase("edit");
  };

  const renderShades = () => <div className="dealer-shade">
    <div className="tint-percent" role="group" aria-label={ui.shade}>
      {tintPreferences.map(({ value, swatch }) => <button key={value} type="button" disabled={!active.length}
        aria-pressed={activeChoice === value} onClick={() => applyChoice(value)}>
        <i className="tint-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" /><strong>{value}%</strong>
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

  const bodyPicker = <div className="vehicle-choice showroom-picker" role="group" aria-label={es ? "Carrocería de referencia" : "Reference body style"}>
    {showroomModels.map(option => <button key={option.id} type="button" aria-pressed={model.id === option.id}
      onClick={() => chooseModel(option)}><small>{ui.bodies[bodyTypes.indexOf(option.body)]}</small>{in3d && option.title}</button>)}
  </div>;

  return (
    <div className="studio-grid vehicle-experience tint-experience dealer-experience" id="contact">
      <aside className="studio-plan" ref={plan} aria-labelledby="quote-preview-title" data-panel-open={panelOpen} data-step={step}>
        <header hidden={phase !== "edit"}>
          <span className="tint-step-count">{ui.step} {step + 1} {ui.of} {ui.steps.length}</span>
          <h3 id="quote-preview-title">{ui.title}</h3><p>{ui.subtitle}</p>
          <progress value={step + 1} max={ui.steps.length} aria-label={`${ui.step} ${step + 1} ${ui.of} ${ui.steps.length}`} />
        </header>
        <button className="studio-panel-toggle" type="button" hidden={phase !== "edit"} aria-expanded={panelOpen} aria-controls="studio-panel-body"
          onClick={() => setPanelOpen(open => !open)}>
          {panelOpen ? ui.collapseOptions : ui.expandOptions}
          <span aria-hidden="true" />
        </button>
        <div className="studio-panel-body" id="studio-panel-body">
        {phase === "done" ? <QuoteConfirmation locale={locale} reference={reference} onAnother={() => setPhase("another")} />
          : phase === "another" ? <AnotherQuote locale={locale} zip={zip} contact={contact} onContact={setContact} onAutomotive={startAnotherVehicle}
            onCancel={() => setPhase("done")} onSent={finish} /> : <>
        <ol className="quote-steps tint-steps">
          {ui.steps.map((name, index) => <li key={name}><button type="button" aria-current={step === index ? "step" : undefined}
            onClick={() => go(index)}><span>{index + 1}</span><b>{name}</b></button></li>)}
        </ol>
        <div className="quote-steps-panel">
          <fieldset hidden={step !== 0}>
            <legend>{ui.steps[0]}</legend>
            {!in3d && bodyPicker}
            {!in3d && <button type="button" className="viewer-alternative" onClick={() => {
              openShowroom();
              showroom.current?.focus({ preventScroll: true });
              showroom.current?.scrollIntoView({ block: "start" });
            }}>{load3d}</button>}
            <VehicleIdentification key={round} locale={locale} identity={vehicle} onChange={next => {
              if (next.year !== vehicle.year || next.make !== vehicle.make || next.model !== vehicle.model) bodyConfirmed.current = false;
              setVehicle(next);
              const reference = showroomModels.find(item => next.make.toLowerCase().includes(item.make) && item.matches.test(next.model));
              if (reference) {
                setModel(reference);
                setSceneFailed(false);
                setSelected([]);
                setFocusRequest({});
              }
            }} onSuggestedBody={suggestBody} />
            {incompatible.length > 0 && <p className="tint-disclaimer" role="status">{ui.unavailableGlass} {incompatible.map(label).join(", ")}</p>}
          </fieldset>
          {step === 1 && <div className="dealer-customize">
            <fieldset>
              <legend>{ui.chooseGlass}</legend>
              <div className="dealer-groups">
                {paneGroups.map((group, index) => {
                  const available = group.filter(pane => supported.includes(pane));
                  return <button type="button" key={ui.groups[index]} disabled={!available.length}
                    aria-pressed={available.length > 0 && available.every(pane => active.includes(pane))}
                    onClick={() => toggleGlass(available)}><i aria-hidden="true" />{ui.groups[index]}</button>;
                })}
              </div>
              <details className="dealer-individual"><summary>{ui.individual}</summary>
                <div className="vehicle-choice">
                  {supported.map(pane => <button key={pane} type="button" aria-pressed={active.includes(pane)}
                    onClick={() => toggleGlass([pane])}>{label(pane)}
                    {typeof windows[pane] === "number" && <small>{windows[pane]}%</small>}</button>)}
                </div>
              </details>
            </fieldset>
            {renderSummary(windowSummary)}
          </div>}
          {step === 2 && <div className="dealer-customize">
            <fieldset>
              <legend>{ui.shade}</legend>
              {requested.length > 0 && <div className="vehicle-choice tint-option-cards" role="group" aria-label={ui.chooseGlass}>
                {requested.map(pane => <button type="button" key={pane} aria-pressed={active.includes(pane)}
                  onClick={() => toggleGlass([pane])}>{label(pane)}{typeof windows[pane] === "number" && <small> {windows[pane]}%</small>}</button>)}
              </div>}
              <p className="tint-targets">{active.length ? <>{ui.targeting} <strong>{active.map(label).join(", ")}</strong></> : ui.chooseFirst}</p>
              {renderShades()}
              <p className="tint-disclaimer">{ui.vltExplanation}</p>
              <p className="tint-disclaimer">{ui.note}</p>
              <p className="tint-disclaimer">{ui.legal}</p>
              {in3d && active.some(pane => !model.glass.includes(pane)) && <p className="tint-disclaimer">
                {locale === "es" ? "Puedes solicitar estos cristales. Este modelo 3D no los muestra." : "You can request these windows. This 3D model does not show them."}
              </p>}
              <a href="#tint-preview" className="tint-text-action tint-mobile-controls">{ui.seeVehicle}</a>
            </fieldset>
            <fieldset>
              <legend>{ui.film}</legend>
              <div className="quote-choice-grid tint-radio">{ui.films.map((name, index) => <label key={name}>
                <input type="radio" name="studio-film" checked={film === index} onChange={() => setFilm(index)} />{name}
              </label>)}</div>
            </fieldset>
            {renderSummary(windowSummary)}
          </div>}
          <form id="quote-details-form" hidden={step !== 3} onSubmit={event => { event.preventDefault(); go(reviewStep); }}>
            <fieldset>
              <legend>{ui.delivery}</legend>
              <div className="quote-choice-grid tint-radio">{ui.installation.map((name, index) => <label key={name}>
                <input type="radio" name="studio-installation" required checked={installation === index} onChange={() => setInstallation(index)} />{name}
              </label>)}</div>
              <div className="quote-fields" data-clarity-mask="True"><label>{ui.zip}<input type="text" inputMode="numeric" maxLength={5} required pattern="\d{5}"
                autoComplete="postal-code" value={zip} onChange={event => setZip(event.target.value.replace(/[^0-9]/g, ""))} /></label></div>
            </fieldset>
            <ContactFields locale={locale} contact={contact} onChange={setContact} honeypot={honeypot} />
          </form>
          <div hidden={step !== reviewStep}>
            <QuoteReview locale={locale} rows={reviewRows} missing={missing} failure={submission.failure} onEdit={go} />
            {challenge.element}
          </div>
        </div>
        <div className="quote-step-actions">
          {step > 0 && <button type="button" className="quote-back" disabled={submission.sending} onClick={() => go(step - 1)}>{ui.back}</button>}
          {step < 3 && <button type="button" className="home-button home-button-primary" disabled={step === 1 && !requested.length}
            onClick={() => go(step + 1)}>{ui.next}<ArrowOutward fontSize="small" /></button>}
          {step === 3 && <button type="submit" form="quote-details-form" className="home-button home-button-primary">
            {rq.review}<ArrowOutward fontSize="small" /></button>}
          {step === reviewStep && <button type="button" className="home-button home-button-primary quote-submit"
            disabled={submission.sending || missing.length > 0 || !challenge.token} aria-busy={submission.sending} onClick={submitQuote}>
            {submission.sending ? <><span className="quote-spinner" aria-hidden="true" />{rq.sending}</> : rq.submit}</button>}
        </div>
        </>}
        </div>
      </aside>
      <div className="studio-viewer" id="tint-preview" tabIndex={-1} ref={showroom}>
        <span id="showroom-3d" className="studio-entry-anchor" aria-hidden="true" />
        <div className="studio-toolbar">
          <span><ThreeDRotation fontSize="small" aria-hidden="true" /> {es ? "Showroom de cristales" : "Window tint showroom"}</span>
          <div className="tint-view-modes">
            {editingGlass && <button type="button" className="viewer-alternative" aria-pressed={showResult}
              onClick={() => { setShowOriginal(false); setShowResult(value => !value); }}>{es ? "Resultado" : "Result"}</button>}
            <button type="button" className="viewer-alternative studio-view-toggle"
              onClick={() => { if (in3d) setIn3d(false); else openShowroom(); }}>{in3d ? (es ? "Vista 2D" : "2D view") : load3d}</button>
          </div>
        </div>
        <div className="studio-stage tint-showroom" id="studio-viewport">
          <VehicleGlassDiagram body={body} panes={supported} active={highlighted} windows={windows}
            label={label} title={es ? "Vista 2D de cristales" : "2D glass view"} pick={pane => toggleGlass([pane], true)} />
          {in3d && !sceneFailed && (
            <VehicleScene model={model} lightingMode={studioLight} loadingLabel={es ? "Cargando modelo 3D…" : "Loading 3D model…"} windows={showOriginal ? {} : windows} active={highlighted}
              focusRequest={focusRequest} onPick={pane => toggleGlass([pane], true)} onFailure={() => setSceneFailed(true)}
              label={ui.label} actions={[ui.actions[0], ui.actions[1], ui.actions[2], ui.actions[3], ui.actions[4]]}
              cameraLabel={es ? "Controles de cámara" : "Camera controls"}
              expandLabel={es ? "Expandir visor" : "Expand viewer"} collapseLabel={es ? "Contraer visor" : "Collapse viewer"} />
          )}
          {highlighted.length > 1 && <span className="dealer-glass-feedback" role="status">
            {active.length} {locale === "es" ? "cristales seleccionados" : "windows selected"}</span>}
          {highlighted.length === 1 &&
            <span className="dealer-glass-feedback" role="status">{ui.selectedGlass} · {label(active[0])}
              {typeof windows[active[0]] === "number" && ` · ${windows[active[0]]}%`}
            </span>}
        </div>
        {in3d && !sceneFailed && <div className="studio-comparison">
          <div className="studio-comparison-buttons" role="group" aria-label={es ? "Antes y después" : "Before and after"}>
            <button type="button" disabled={!hasAppliedTint} aria-pressed={showOriginal}
              onClick={() => { setShowResult(true); setShowOriginal(true); }}>{es ? "Antes" : "Before"}</button>
            <button type="button" disabled={!hasAppliedTint} aria-pressed={showResult && !showOriginal}
              onClick={() => { setShowOriginal(false); setShowResult(true); }}>{es ? "Después" : "After"}</button>
          </div>
          <label>{es ? "Iluminación" : "Lighting"}
            <select value={studioLight} onChange={event => setStudioLight(event.currentTarget.value as typeof studioLight)}>
              <option value="studio">Showroom</option>
              <option value="day">{es ? "Día" : "Daylight"}</option>
              <option value="dusk">{es ? "Atardecer" : "Dusk"}</option>
              <option value="night">{es ? "Noche" : "Night"}</option>
            </select>
          </label>
        </div>}
        {in3d && sceneFailed && <div className="studio-error studio-diagram-fallback">
          <span role="status">{ui.fallback}</span>
          <button type="button" onClick={() => setSceneFailed(false)}>{ui.retry}</button>
        </div>}
        <div className="vehicle-tools">
          {in3d && bodyPicker}
          <p>{ui.instruction}</p>
          <p className="tint-disclaimer">{es ? "Vista ilustrativa. El resultado depende del cristal original, la película y la iluminación." : "Illustrative preview. The result depends on the original glass, film and lighting."}</p>
          <p className="tint-disclaimer showroom-credit">{ui.representative} <a href={model.source}>{model.title} · {model.author}</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · {locale === "es" ? "Adaptado para el visor" : "Adapted for the viewer"}</p>
          {requested.length > 0 && <button type="button" className="viewer-alternative" onClick={resetTint}>{ui.resetTint}</button>}
        </div>
      </div>

    </div>
  );
}
