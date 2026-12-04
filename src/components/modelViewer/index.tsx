"use client";

import Image from "next/image";
import { FormattedMessage } from "react-intl";
import { useTint } from "@/hooks/useTint";
import { usePPF } from "@/hooks/usePpf";
import { ModelViewerElement, ModelViewerProps } from "@/types/globalTypes";
import "@google/model-viewer/lib/model-viewer";
import { useEffect, useRef, useState } from "react";

function ModelScene({
  src,
  fallbackImage,
  alt = "3D model",
  autoRotate = true,
  cameraControls = true,
  ar = false,
  className = "",
  studio = false,
  showroom = false,
  tintOpacity,
  orbit,
}: ModelViewerProps) {
  const modelRef = useRef<ModelViewerElement | null>(null);
  const { opacity } = useTint();
  const { color } = usePPF();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const isHouse = src.includes("house");
  const localPreview = src.startsWith("/models/") && src.endsWith("-preview.glb");

  useEffect(() => {
    const viewer = modelRef.current;
    if (!viewer) return;

    const timeout = window.setTimeout(() => setStatus("error"), 30000);
    const handleLoad = () => {
      window.clearTimeout(timeout);
      setStatus("ready");
    };
    const handleError = () => {
      window.clearTimeout(timeout);
      setStatus("error");
    };
    viewer.addEventListener("load", handleLoad);
    viewer.addEventListener("error", handleError);
    if (viewer.loaded) handleLoad();

    return () => {
      window.clearTimeout(timeout);
      viewer.removeEventListener("load", handleLoad);
      viewer.removeEventListener("error", handleError);
    };
  }, [attempt]);

  useEffect(() => {
    if (status !== "ready") return;
    const materials = modelRef.current?.model?.materials;
    if (!materials) return;

    const tint = materials.filter(({ name }) =>
      ["Car_Glasses", "House_Glasses", "commercial_glass"].includes(name)
    );
    for (const glass of tint) glass.pbrMetallicRoughness.setBaseColorFactor([0, 0, 0, tintOpacity ?? opacity]);
    for (const paint of materials.filter(({ name }) => name === "Car_Paint")) {
      paint.pbrMetallicRoughness.setBaseColorFactor(color);
    }
  }, [status, opacity, color, tintOpacity]);

  return (
    <div className={`relative ${className}`} data-viewer-status={status}>
      {status === "error" ? (
        <div className="absolute inset-0 h-full">
          <Image src={fallbackImage} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-top" />
          <div className={studio ? "studio-error" : "absolute bottom-4 left-4 right-4 rounded bg-white p-2 text-sm lg:bottom-28"}>
            <p role="status"><FormattedMessage id="modelViewer.fallback" /></p>
            {studio && <button type="button" onClick={() => {
              setStatus("loading");
              setAttempt((value) => value + 1);
            }}><FormattedMessage id="modelViewer.retry" /></button>}
          </div>
        </div>
      ) : (
        <model-viewer
          ref={modelRef}
          src={src}
          loading="eager"
          alt={alt}
          auto-rotate={autoRotate || undefined}
          camera-controls={cameraControls || undefined}
          ar={ar || undefined}
          class="h-full w-full"
          disable-zoom={showroom ? undefined : true}
          camera-orbit={orbit ?? (localPreview ? "35deg 68deg auto" : isHouse ? "0deg 90deg 250m" : "0deg 90deg 40m")}
          min-camera-orbit={studio || localPreview ? "auto 55deg auto" : "auto 90deg 25m"}
          max-camera-orbit={studio || localPreview ? "auto 105deg auto" : isHouse ? "auto 90deg 250m" : "auto 90deg 50m"}
          environment-image={studio ? "neutral" : undefined}
          exposure={showroom ? 1.23 : studio ? 1.13 : undefined}
          shadow-intensity={studio ? 0.7 : undefined}
          shadow-softness={studio ? 0.85 : undefined}
          interaction-prompt={studio ? "none" : undefined}
          touch-action={studio ? "pan-y" : undefined}
        />
      )}
      {status === "loading" && (
        <div role="status" className={studio ? "studio-loading" : "absolute inset-0 z-10 flex items-center justify-center bg-[#F2F2F2] rounded-lg backdrop-blur-sm"}>
          <span aria-hidden="true" className="animate-spin w-10 h-10 border-4 border-[#E52323] border-t-transparent rounded-full" />
          <span className="sr-only"><FormattedMessage id="modelViewer.loading" /></span>
        </div>
      )}
    </div>
  );
}

export default function ModelViewer(props: ModelViewerProps) {
  return <ModelScene key={props.src} {...props} />;
}
