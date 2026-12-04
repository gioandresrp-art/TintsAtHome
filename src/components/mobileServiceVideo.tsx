"use client";

import { useEffect, useRef, useState } from "react";
import Pause from "@mui/icons-material/Pause";
import PlayArrow from "@mui/icons-material/PlayArrow";

export function MobileServiceVideo({ locale, label }: { locale: "en" | "es"; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const preference = useRef<"auto" | "play" | "pause">("auto");
  const sync = useRef<() => void>(() => {});
  const media = `/bannerVideos/banner${locale.toUpperCase()}`;
  const es = locale === "es";

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = !("IntersectionObserver" in window);
    const update = () => {
      if (visible && !document.hidden && (preference.current === "play" || (preference.current === "auto" && !reduced.matches))) {
        if (!element.hasAttribute("src")) element.src = `${media}.mp4`;
        void element.play().catch(() => {});
      } else {
        element.pause();
      }
    };
    sync.current = update;
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .35;
      update();
    }, { threshold: [.35] }) : null;
    observer?.observe(element);
    if (!observer) update();
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      element.pause();
    };
  }, [media]);

  return <figure className="mobile-service-film">
    <video key={media} ref={video} muted loop playsInline preload="none"
      poster={`${media}.webp`} aria-label={label}
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEmptied={() => setPlaying(false)} />
    <button type="button" className="mobile-film-toggle"
      aria-label={playing ? (es ? "Pausar video" : "Pause video") : (es ? "Reproducir video" : "Play video")}
      onClick={() => {
        preference.current = video.current?.paused ? "play" : "pause";
        sync.current();
      }}>{playing ? <Pause fontSize="small" /> : <PlayArrow fontSize="small" />}</button>
  </figure>;
}
