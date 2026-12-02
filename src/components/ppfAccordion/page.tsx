"use client";

import { ppfColors } from "@/constants";
import { useIntl } from "react-intl";
import { rgbaToCss } from "@/utils/colorChange";
import { usePPF } from "@/hooks/usePpf";

export function PpfAccordion() {
  const { color, setColor } = usePPF();
  const { formatMessage } = useIntl();

  return (
    <div className="grid gap-1 p-2 [grid-template-columns:repeat(auto-fit,minmax(44px,1fr))] place-items-center">
      {ppfColors.map((rgba, index) => {
        const isSelected = rgba.every((channel, i) => channel === color[i]);
        return (
          <button
            key={index}
            type="button"
            aria-label={formatMessage({ id: "modelViewer.colorOption" }, { number: index + 1 })}
            aria-pressed={isSelected}
            onClick={() => setColor(rgba)}
            className={`h-11 w-11 rounded-full border-2 transition-all ${isSelected ? "border-[#E52323] scale-110" : "border-gray-300"}`}
            style={{ backgroundColor: rgbaToCss(rgba) }}
          />
        );
      })}
    </div>
  );
}
