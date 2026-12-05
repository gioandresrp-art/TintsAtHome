"use client";

import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { Pane, ShadeChoice } from "./options";
import { loadPreparedVehicle, loadRealVehicle } from "./realVehicle";
import { disposeObjects, type Vehicle } from "./vehicleResources";
import type { ShowroomModel } from "./showroomModels";
import { buildShowroom } from "./showroom";
import { cameraTransition, focusedView, paneCenter, type FocusRequest } from "./cameraFocus";

type Props = {
  model: ShowroomModel;
  windows: Partial<Record<Pane, ShadeChoice>>;
  active: readonly Pane[];
  onPick: (pane: Pane) => void;
  onFailure: () => void;
  label: string;
  loadingLabel: string;
  focusRequest: FocusRequest;
  actions: [string, string, string, string, string];
  cameraLabel: string;
  expandLabel: string;
  collapseLabel: string;
  lightingMode: "studio" | "day" | "dusk" | "night";
};

export default function VehicleScene({ model, windows, active, onPick, onFailure, label, loadingLabel, focusRequest, actions, cameraLabel, expandLabel, collapseLabel, lightingMode }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onPick, onFailure });
  const runtime = useRef<{
    replace: (next: ShowroomModel) => void;
    update: (windows: Props["windows"], active: Props["active"]) => void;
    control: (action: number) => void;
    focus: (request: FocusRequest) => void;
    relight: (mode: Props["lightingMode"]) => void;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const [painted, setPainted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState<number>();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => { callbacks.current = { onPick, onFailure }; }, [onPick, onFailure]);
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const sceneStart = performance.now();
    const mobile = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const low = mobile && memory !== undefined && memory <= 4;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: !low, powerPreference: "low-power", alpha: false });
    } catch {
      callbacks.current.onFailure();
      return;
    }
    const webglMs = performance.now() - sceneStart;
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : mobile ? 1.35 : 1.7));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.transmissionResolutionScale = low ? .35 : mobile ? .5 : .8;
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    container.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const backdrop = new T.Color();
    const fog = new T.FogExp2(0x9aaab6, .035);
    scene.background = backdrop;
    scene.fog = fog;
    const camera = new T.PerspectiveCamera(35, 1, .15, 70);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = false;
    controls.enableZoom = true;
    if (mobile) renderer.domElement.style.touchAction = "pan-y";
    controls.minDistance = 4.7;
    controls.maxDistance = 13.5;
    controls.minPolarAngle = .23;
    controls.maxPolarAngle = Math.PI / 2 - .04;
    controls.rotateSpeed = .65;
    controls.zoomSpeed = .8;
    controls.touches.ONE = T.TOUCH.ROTATE;
    controls.touches.TWO = T.TOUCH.DOLLY_PAN;

    const environmentStart = performance.now();
    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, .045);
    room.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1;
    const environmentMs = performance.now() - environmentStart;

    const ambient = new T.HemisphereLight(0xdde7ff, 0x4d4857, 1.25);
    scene.add(ambient);
    const key = new T.DirectionalLight(0xfff3ea, 2.6);
    key.position.set(-4, 7, -6);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(low ? 256 : mobile ? 512 : 1024);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    key.shadow.normalBias = .025;
    key.shadow.bias = -.00024;
    key.shadow.radius = 3.5;
    key.shadow.intensity = .62;
    scene.add(key);
    const rim = new T.DirectionalLight(0x97caff, 1.72);
    rim.position.set(-6, 3, -4);
    scene.add(rim);
    const accent = new T.PointLight(0xffe2b8, 17, 15, 2);
    accent.position.set(3, 4.2, 5);
    scene.add(accent);

    const reflective = !mobile ? new Reflector(new T.PlaneGeometry(100, 100), {
      color: 0x2e3441, textureWidth: 512, textureHeight: 512, clipBias: .002,
    }) : null;
    if (reflective) {
      reflective.rotateX(-Math.PI / 2);
      reflective.position.y = -.015;
      scene.add(reflective);
    }
    const floor = new T.Mesh(new T.PlaneGeometry(100, 100), new T.MeshStandardMaterial({
      color: 0x424c53, roughness: .48, metalness: .22,
      transparent: Boolean(reflective), opacity: reflective ? .95 : 1,
    }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const applyArchitecture = buildShowroom(scene, mobile);
    const daylight = new T.Color(0x9aaab6);
    const graphite = new T.Color(0x252b34);
    const grayFloor = floor.material.color.clone();
    const darkFloor = new T.Color(0x161920);
    const themeRoot = document.documentElement;
    let lightMode: Props["lightingMode"] = "studio";
    const themeAmount = () => lightMode === "day" ? 0 : lightMode === "dusk" ? .55 : lightMode === "night" ? 1 : Number(themeRoot.dataset.theme !== "light");
    let night = themeAmount();
    let lighting: { from: number; to: number; start: number } | null = null;
    function applyLighting(amount: number) {
      applyArchitecture(amount);
      backdrop.lerpColors(daylight, graphite, amount);
      fog.color.copy(backdrop);
      floor.material.color.lerpColors(grayFloor, darkFloor, amount);
      floor.material.roughness = T.MathUtils.lerp(.48, .42, amount);
      floor.material.metalness = T.MathUtils.lerp(.22, .68, amount);
      if (reflective) floor.material.opacity = T.MathUtils.lerp(.95, .88, amount);
      ambient.intensity = T.MathUtils.lerp(1.25, .85, amount);
      key.intensity = T.MathUtils.lerp(2.8, 1.85, amount);
      key.color.set(lightMode === "dusk" ? 0xffbb86 : 0xfff3ea);
      renderer.toneMappingExposure = lightMode === "night" ? .9 : 1.12;
      rim.intensity = T.MathUtils.lerp(1.72, 1.55, amount);
      scene.environmentIntensity = T.MathUtils.lerp(1, .85, amount);
    }
    applyLighting(night);

    let car: Vehicle | null = null;
    let original: { src: string; vehicle: Vehicle } | null = null;
    let changingModel = false;
    let reveal: Animation | undefined;
    let revision = 0;
    let appearance: Pick<Props, "windows" | "active"> = { windows: {}, active: [] };
    let frame = 0;
    let stopped = false;
    let modelDownload: AbortController | undefined;
    let visible = true;
    let motion: { start: number; advance: ReturnType<typeof cameraTransition> } | null = null;
    let requestedFocus: FocusRequest = {};
    const outlines = new WeakMap<T.Mesh, T.LineSegments<T.EdgesGeometry, T.LineBasicMaterial>>();
    const pulse = new Map<T.LineBasicMaterial, number>();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = renderer.domElement;
    canvas.dataset.quality = low ? "low" : mobile ? "medium" : "high";
    canvas.dataset.sceneSetup = JSON.stringify({ webglMs, environmentMs, totalMs: performance.now() - sceneStart });
    let firstVehicleDrawPending = false;
    const intersectsViewport = () => {
      const bounds = container.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.right > 0
        && bounds.top < window.innerHeight && bounds.left < window.innerWidth;
    };
    const drawVehicle = () => {
      const measureFirstDraw = firstVehicleDrawPending && !changingModel;
      const drawStart = measureFirstDraw ? performance.now() : 0;
      renderer.render(scene, camera);
      if (measureFirstDraw) {
        canvas.dataset.firstVehicleDraw = String(performance.now());
        canvas.dataset.firstVehicleDrawMs = String(performance.now() - drawStart);
        firstVehicleDrawPending = false;
        setPainted(true);
      }
      canvas.dataset.drawCalls = String(renderer.info.render.calls);
      canvas.dataset.triangles = String(renderer.info.render.triangles);
    };
    const render = () => {
      if (stopped || frame || !car || !visible || document.hidden) return;
      frame = requestAnimationFrame(time => {
        frame = 0;
        if (stopped || !visible || document.hidden) return;
        if (motion) {
          const moving = motion.advance(time - motion.start, controls.target, camera.position);
          controls.update();
          if (!moving) cancelMotion();
        }
        if (lighting) {
          const progress = Math.min(1, (time - lighting.start) / 220);
          night = T.MathUtils.lerp(lighting.from, lighting.to, T.MathUtils.smoothstep(progress, 0, 1));
          applyLighting(night);
          if (progress === 1) lighting = null;
        }
        for (const [material, started] of pulse) {
          const progress = Math.min(1, (time - started) / 190);
          material.opacity = 1 - .18 * Math.max(0, progress);
          if (progress === 1) pulse.delete(material);
        }
        drawVehicle();
        if (motion || lighting || pulse.size) render();
      });
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      render();
    });
    visibility.observe(container);
    document.addEventListener("visibilitychange", render);
    const syncTheme = () => {
      const target = themeAmount();
      canvas.dataset.showroomTheme = target ? "dark" : "light";
      if (reducedMotion.matches) {
        lighting = null;
        night = target;
        applyLighting(night);
      } else if (lighting?.to !== target) {
        lighting = night === target ? null : { from: night, to: target, start: performance.now() };
      }
      render();
    };
    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(themeRoot, { attributes: true, attributeFilter: ["data-theme"] });
    reducedMotion.addEventListener("change", syncTheme);
    syncTheme();
    function cancelMotion() {
      motion = null;
      canvas.dataset.cameraAnimating = "false";
    }
    function defaultView() {
      const narrow = container!.clientWidth < 560;
      const target = new T.Vector3(0, .91, 0);
      return { target, offset: new T.Vector3(narrow ? 6.1 : 5.35, narrow ? 1.09 : .84, narrow ? 7.05 : 6.17) };
    }
    function reset() {
      cancelMotion();
      const { target, offset } = defaultView();
      camera.position.copy(target).add(offset);
      controls.target.copy(target);
      controls.update();
      render();
    }
    function focus(request: FocusRequest) {
      requestedFocus = request;
      if (!car) return;
      cancelMotion();
      const pane = request.pane;
      const mesh = pane ? car.glass.get(pane) : undefined;
      if (pane && !mesh) { render(); return; }
      car.root.updateMatrixWorld(true);
      const { target, offset } = pane && mesh
        ? focusedView(pane, paneCenter(mesh), container!.clientWidth < 560)
        : defaultView();
      canvas.dataset.focusPane = pane ?? "";
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        controls.target.copy(target);
        camera.position.copy(target).add(offset);
        controls.update();
      } else {
        motion = { start: performance.now(), advance: cameraTransition(camera.position.clone(), controls.target.clone(), target, offset) };
        canvas.dataset.cameraAnimating = "true";
      }
      render();
    }
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    reset();
    resize();
    controls.addEventListener("change", render);

    const ray = new T.Raycaster();
    let pointer: { x: number; y: number; id: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      cancelMotion();
      pointer = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false } : null;
    };
    const move = (e: PointerEvent) => {
      if (pointer && e.pointerId === pointer.id && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 7) pointer.moved = true;
    };
    const up = (e: PointerEvent) => {
      const start = pointer;
      pointer = null;
      if (!start || start.moved || !car || changingModel || start.id !== e.pointerId || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) return;
      const box = renderer.domElement.getBoundingClientRect();
      camera.updateMatrixWorld();
      car.root.updateMatrixWorld();
      ray.setFromCamera(new T.Vector2((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2), camera);
      const first = ray.intersectObject(car.root, true)[0];
      if (!first) return;
      for (const [pane, item] of car.glass) {
        if (item === first.object) callbacks.current.onPick(pane);
      }
    };
    const cancelled = () => { pointer = null; };
    const lost = (event: Event) => {
      event.preventDefault();
      callbacks.current.onFailure();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancelled);
    canvas.addEventListener("wheel", cancelMotion, { capture: true, passive: true });
    canvas.addEventListener("webglcontextlost", lost);


    const clearGlass = new WeakMap<T.MeshPhysicalMaterial, {
      color: T.Color; emissive: T.Color; emissiveIntensity: number; opacity: number; transmission: number;
    }>();
    const neutralTint = new T.Color(0x8eaab5);
    const darkTint = new T.Color(0x0b1118);
    const applyMaterials = () => {
      if (!car) return;
      const { windows, active } = appearance;
      for (const [pane, item] of car.glass) {
        const tint = windows[pane];
        const selected = active.includes(pane);
        const material = item.material;
        let original = clearGlass.get(material);
        if (!original) {
          original = {
            color: material.color.clone(), emissive: material.emissive.clone(), emissiveIntensity: material.emissiveIntensity,
            opacity: material.opacity, transmission: material.transmission,
          };
          clearGlass.set(material, original);
        }
        material.color.copy(original.color);
        material.emissive.copy(original.emissive);
        material.emissiveIntensity = original.emissiveIntensity;
        material.opacity = original.opacity;
        if (selected) {
          material.color.setHex(0xd91335);
          material.emissive.setHex(0xbd0d2b);
          material.emissiveIntensity = .65;
          material.opacity = .88;
          material.transmission = 0;
        } else if (typeof tint === "number") {
          // Approximate appearance in this scene, using the clear material as the reference.
          const light = tint / 100;
          const density = (1 - light) ** .68;
          material.color.copy(neutralTint).lerp(darkTint, density);
          material.opacity = T.MathUtils.lerp(original.opacity, .82, density);
          material.transmission = original.transmission * light ** .76;
        } else {
          material.transmission = original.transmission;
        }
        let outline = outlines.get(item);
        if (!outline) {
          outline = new T.LineSegments(new T.EdgesGeometry(item.geometry, 25),
            new T.LineBasicMaterial({ transparent: true, depthWrite: false }));
          outline.raycast = () => {};
          outline.renderOrder = 4;
          outline.visible = false;
          item.add(outline);
          outlines.set(item, outline);
        }
        const activate = selected && (!outline.visible || outline.material.color.getHex() !== 0xff5368);
        outline.visible = selected || typeof tint === "number";
        outline.material.color.setHex(selected ? 0xff5368 : 0x9cb8ce);
        outline.material.opacity = selected ? .82 : .35;
        if (activate && !reducedMotion.matches) pulse.set(outline.material, performance.now());
        else if (!selected) pulse.delete(outline.material);
      }
      canvas.dataset.activeWindow = active.join(",");
      canvas.dataset.tint = active.map(pane => windows[pane] ?? "").join(",");
      canvas.dataset.glass = JSON.stringify(Object.fromEntries([...car.glass].map(([pane, item]) => [pane, {
        opacity: item.material.opacity, material: item.material.uuid, fill: item.material.emissive.getHex(),
        highlight: outlines.get(item)?.visible ? outlines.get(item)?.material.opacity : 0,
      }])));
      render();
    };
    const attach = (vehicle: Vehicle, selection: ShowroomModel) => {
      const previous = car;
      if (previous === vehicle) {
        changingModel = false;
        setLoading(false);
        return;
      }
      previous?.root.removeFromParent();
      if (previous && previous !== original?.vehicle) disposeObjects(previous.root);
      car = vehicle;
      changingModel = false;
      if (mobile) {
        // Keep the interior visible with alpha blending and environment
        // reflections. Refractive materials require a second scene pass.
        const seen = new Set<T.Material>();
        car.root.traverse(object => {
          if (!(object instanceof T.Mesh)) return;
          for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
            if (seen.has(material) || !(material instanceof T.MeshPhysicalMaterial) || material.transmission === 0) continue;
            seen.add(material);
            material.transmission = 0;
            material.transparent = true;
            material.depthWrite = false;
            material.needsUpdate = true;
          }
        });
      }
      scene.add(car.root);
      renderer.shadowMap.needsUpdate = true;
      canvas.dataset.body = selection.body;
      canvas.dataset.model = selection.segmented ? "segmented-glb" : "prepared-glb";
      canvas.dataset.vehicle = selection.id;
      setLoading(false);
      applyMaterials();
      if (requestedFocus.pane) focus(requestedFocus);
      reveal?.cancel();
      if (previous && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        reveal = canvas.animate([{ opacity: .72 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
      }
    };
    runtime.current = {
      replace(selection) {
        const { src, optimizedSrc, glass, segmented } = selection;
        const request = ++revision;
        modelDownload?.abort();
        cancelMotion();
        pulse.clear();
        if (original?.src === src) { attach(original.vehicle, selection); return; }
        changingModel = true;
        delete canvas.dataset.firstVehicleDraw;
        delete canvas.dataset.firstVehicleDrawMs;
        const loadStart = performance.now();
        let downloadEnd: number | undefined;
        firstVehicleDrawPending = true;
        setDownloadPercent(undefined);
        setLoading(true);
        const { signal } = modelDownload = new AbortController();
        const options = { signal, onDownload: () => {
          if (signal.aborted) return;
          downloadEnd = performance.now();
          setDownloadPercent(100);
        } };
        const loadVariant = (url: string) => segmented ? loadRealVehicle(url, options) : loadPreparedVehicle(url, glass, options);
        const load = optimizedSrc ? loadVariant(optimizedSrc).catch(error => {
          if (stopped || request !== revision) throw error;
          downloadEnd = undefined;
          setDownloadPercent(undefined);
          return loadVariant(src);
        }) : loadVariant(src);
        load.then(vehicle => {
          if (stopped || request !== revision) { disposeObjects(vehicle.root); return; }
          const previous = original;
          const attachStart = performance.now();
          attach(vehicle, selection);
          canvas.dataset.modelTiming = JSON.stringify({ loadStart, downloadEnd, attachStart, attachedAt: performance.now() });
          // A hash navigation may reposition the viewer before the intersection
          // observer delivers its next entry. Paint once if it is on screen now.
          if (firstVehicleDrawPending && !document.hidden && intersectsViewport()) {
            cancelAnimationFrame(frame);
            frame = 0;
            drawVehicle();
            if (motion || lighting || pulse.size) render();
          }
          original = { src, vehicle };
          if (previous) disposeObjects(previous.vehicle.root);
        }).catch(() => {
          if (!stopped && request === revision) callbacks.current.onFailure();
        });
      },
      update(windows, active) {
        appearance = { windows, active };
        applyMaterials();
      },
      control(action) {
        cancelMotion();
        if (action === 0) { reset(); return; }
        const offset = camera.position.clone().sub(controls.target);
        if (action <= 2) {
          offset.setLength(T.MathUtils.clamp(offset.length() * (action === 1 ? .82 : 1.20), controls.minDistance, controls.maxDistance));
        } else {
          offset.applyAxisAngle(new T.Vector3(0, 1, 0), action === 3 ? Math.PI / 6 : -Math.PI / 6);
        }
        camera.position.copy(controls.target).add(offset);
        controls.update();
        render();
      },
      focus,
      relight(mode) {
        lightMode = mode;
        canvas.dataset.lightingMode = mode;
        applyLighting(night);
        syncTheme();
      },
    };
    const updateCameraData = () => {
      canvas.dataset.azimuth = controls.getAzimuthalAngle().toFixed(3);
      canvas.dataset.distance = controls.getDistance().toFixed(3);
      canvas.dataset.camera = camera.position.toArray().join(",");
      canvas.dataset.target = controls.target.toArray().join(",");
    };
    controls.addEventListener("change", updateCameraData);
    updateCameraData();
    setReady(true);

    return () => {
      stopped = true;
      modelDownload?.abort();
      reveal?.cancel();
      cancelAnimationFrame(frame);
      runtime.current = null;
      observer.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", render);
      themeObserver.disconnect();
      reducedMotion.removeEventListener("change", syncTheme);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancelled);
      canvas.removeEventListener("wheel", cancelMotion, true);
      canvas.removeEventListener("webglcontextlost", lost);
      controls.dispose();
      if (reflective) {
        scene.remove(reflective);
        reflective.geometry.dispose();
        reflective.dispose();
      }
      if (original && original.vehicle !== car) disposeObjects(original.vehicle.root);
      disposeObjects(scene);
      environment.dispose();
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => { if (ready) runtime.current?.replace(model); }, [ready, model]);
  useEffect(() => { if (ready) runtime.current?.update(windows, active); }, [ready, windows, active]);
  useEffect(() => { if (ready) runtime.current?.focus(focusRequest); }, [ready, focusRequest]);
  useEffect(() => { if (ready) runtime.current?.relight(lightingMode); }, [ready, lightingMode]);

  return (
    <div className="vehicle-scene" data-expanded={expanded} data-painted={painted}>
      <div className="vehicle-canvas" ref={host} role="img" aria-label={label} />
      {loading && <div className="studio-loading">
        <span role="status">{loadingLabel}</span>
        <progress aria-label={loadingLabel} max={100} value={downloadPercent} />
      </div>}
      {ready && <div className="vehicle-controls" role="group" aria-label={cameraLabel}>
        {actions.map((label, i) => <button type="button" key={label} aria-label={label} title={label}
          className={i > 2 ? "vehicle-rotate" : undefined}
          onClick={() => runtime.current?.control(i)}>{["↺", "+", "−", "‹", "›"][i]}</button>)}
        <button type="button" className="vehicle-expand" aria-controls="studio-viewport" aria-expanded={expanded}
          aria-label={expanded ? collapseLabel : expandLabel} title={expanded ? collapseLabel : expandLabel}
          onClick={() => setExpanded(value => !value)}><span aria-hidden="true" /></button>
      </div>}
    </div>
  );
}
