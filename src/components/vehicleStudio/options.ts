export const bodyTypes = ["sedan", "suv", "pickup"] as const;
export type BodyType = typeof bodyTypes[number];

export const panes = ["windshield", "frontLeft", "frontRight", "rearLeft", "rearRight", "cargoLeft", "cargoRight", "back", "roof"] as const;
export type Pane = typeof panes[number];
const proceduralPanes = panes.filter(pane => pane !== "cargoLeft" && pane !== "cargoRight");
export const availablePanes = (body: BodyType): readonly Pane[] => body === "pickup" ? proceduralPanes : panes;

export const paneGroups: readonly (readonly Pane[])[] = [
  ["frontLeft", "frontRight", "rearLeft", "rearRight", "cargoLeft", "cargoRight", "back"],
  ["frontLeft", "frontRight"],
  ["rearLeft", "rearRight", "cargoLeft", "cargoRight"],
  ["back"], ["windshield"], ["roof"],
];

// The tint levels published by the original automotive simulator.
// The preview opacity and actual visible light transmission are different measurements.
export const tintPreferences = [
  { value: 70, opacity: .25, swatch: "#b9cbd8" },
  { value: 43, opacity: .49, swatch: "#879aad" },
  { value: 35, opacity: .59, swatch: "#5e728a" },
  { value: 20, opacity: .74, swatch: "#34475f" },
  { value: 5, opacity: .95, swatch: "#101723" },
] as const;
export type Shade = typeof tintPreferences[number]["value"];
export type ShadeChoice = Shade | "advice" | "pending" | "none";
export const opacityFor = (shade?: ShadeChoice) => shade === "none" ? .08
  : tintPreferences.find(preference => preference.value === shade)?.opacity;
