
import type { BodyType, Pane } from "./options";

const mainGlass = ["windshield", "frontLeft", "frontRight", "rearLeft", "rearRight", "back"] as const satisfies readonly Pane[];
const extendedGlass = [...mainGlass, "cargoLeft", "cargoRight"] as const satisfies readonly Pane[];

export type ShowroomModel = {
  id: string;
  body: BodyType;
  src: string;
  optimizedSrc?: string;
  title: string;
  author: string;
  source: string;
  make: string;
  matches: RegExp;
  glass: readonly Pane[];
  segmented?: boolean;
};

export const showroomModels: readonly ShowroomModel[] = [
  {
    id: "g-wagon", body: "suv", src: "/models/mercedes_g_wagon.glb", title: "Mercedes G Wagon", author: "Mona x Supercars (Car2022)",
    optimizedSrc: "/models/mercedes_g_wagon.web.glb",
    source: "https://sketchfab.com/3d-models/mercedes-g-wagon-46e4138a69604e348058b91c58cd488f",
    make: "mercedes", matches: /g[ -]?(class|wagon|55|63)/i, glass: extendedGlass, segmented: true,
  },
  {
    id: "civic", body: "sedan", src: "/models/honda_civic_2022.glb", title: "Honda Civic 2022", author: "Ricy",
    optimizedSrc: "/models/honda_civic_2022.web.glb",
    source: "https://sketchfab.com/3d-models/honda-civic-2022-free-download-d5ca29a5d2f341b691118ffb5560b19b",
    make: "honda", matches: /civic/i, glass: extendedGlass,
  },
  {
    id: "raptor", body: "pickup", src: "/models/ford_f150_raptor_2021.glb", title: "Ford F-150 Raptor 2021", author: "David_Holiday",
    optimizedSrc: "/models/ford_f150_raptor_2021.web.glb",
    source: "https://sketchfab.com/3d-models/ford-f150-raptor-2021-5acc96d65a374f7280ddbd1c2d5bf12e",
    make: "ford", matches: /f[ -]?150|raptor/i, glass: mainGlass,
  },
];

export function showroomModelForBody(body: BodyType): ShowroomModel {
  return showroomModels.find(model => model.body === body) ?? showroomModels[0];
}
