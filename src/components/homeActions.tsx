"use client";

import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import WhatsApp from "@mui/icons-material/WhatsApp";
import ArrowOutward from "@mui/icons-material/ArrowOutward";
import { useEffect, useRef, useState } from "react";
import { businessContact } from "@/businessContact";
import { trackContact } from "@/utils/analytics";

export function HomeActions({ call, quote, label }: { call: string; quote: string; label: string }) {
  const bar = useRef<HTMLElement>(null);
  const [cameraOverlap, setCameraOverlap] = useState(false);

  useEffect(() => {
    const viewer = document.getElementById("tint-preview");
    if (!viewer) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const controls = viewer.querySelector(".vehicle-controls")?.getBoundingClientRect();
        const actions = bar.current?.getBoundingClientRect();
        setCameraOverlap(Boolean(controls && actions?.height && controls.bottom > actions.top && controls.top < actions.bottom));
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewer);
    const changes = new MutationObserver(measure);
    changes.observe(viewer, { childList: true, subtree: true });
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <nav ref={bar} className="home-mobile-actions" aria-label={label} data-camera-overlap={cameraOverlap}>
      <a href={businessContact.phone.href} onClick={() => trackContact("phone", "mobile_actions")}><PhoneOutlined fontSize="small" />{call}</a>
      <a href="#contact"><ArrowOutward fontSize="small" />{quote}</a>
      <a href={businessContact.whatsapp.href} onClick={() => trackContact("whatsapp", "mobile_actions")}><WhatsApp fontSize="small" />WhatsApp</a>
    </nav>
  );
}
