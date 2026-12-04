
"use client";

import type { CSSProperties } from "react";
import { tintPreferences, type BodyType, type Pane, type ShadeChoice } from "./options";

type VehicleGlassDiagramProps = {
  body: BodyType;
  panes: readonly Pane[];
  active: readonly Pane[];
  windows: Partial<Record<Pane, ShadeChoice>>;
  label: (pane: Pane) => string;
  pick: (pane: Pane) => void;
  title: string;
};

export function VehicleGlassDiagram({ body, panes, active, windows, label, pick, title }: VehicleGlassDiagramProps) {
  return <div role="group" aria-label={title} className={"glass-blueprint glass-blueprint--" + body}>
    <div className="blueprint-car" aria-hidden="true">
      <i className="blueprint-wheel wheel-fl" /><i className="blueprint-wheel wheel-fr" />
      <i className="blueprint-wheel wheel-rl" /><i className="blueprint-wheel wheel-rr" />
      <div className="blueprint-body" />
      <div className="blueprint-hood" />
      <div className="blueprint-tail" />
      <div className="blueprint-spine" />
      <i className="blueprint-mirror mirror-left" /><i className="blueprint-mirror mirror-right" />
    </div>
    {panes.map(pane => {
      const shade = windows[pane];
      const tone = tintPreferences.find(entry => entry.value === shade);
      return <button key={pane} type="button" title={label(pane)}
        aria-label={label(pane) + (tone ? " · " + tone.value + "% VLT" : "")}
        aria-pressed={active.includes(pane)} data-configured={Boolean(tone)} data-pane={pane}
        style={tone ? { "--glass-tone": tone.swatch } as CSSProperties : undefined}
        className="blueprint-glass" onClick={() => pick(pane)}>
        <span aria-hidden="true">{tone ? tone.value + "%" : ""}</span>
      </button>;
    })}
  </div>;
}
