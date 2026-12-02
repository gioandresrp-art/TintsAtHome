"use client";

import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { createVehicle } from "./vehicle";
import { opacityFor, type BodyType, type Pane, type ShadeChoice } from "./options";
import { disposeObjects, type Vehicle } from "./vehicleResources";
import { buildShowroom } from "./showroom";
import { cameraTransition, focusedView, paneCenter, type FocusRequest } from "./cameraFocus";

type Props = {
  body: BodyType;
  windows: Partial<Record<Pane, ShadeChoice>>;
  active: readonly Pane[];
  showResult: boolean;
  onPick: (pane: Pane) => void;
  onFailure: () => void;
  label: string;
  focusRequest: FocusRequest;
  actions: [string, string, string, string, string];
};

function glassHighlight(material: T.MeshPhysicalMaterial) {
  const strength = { value: 0 };
  const color = new T.Color("#ED1C24");
  material.onBeforeCompile = shader => {
    shader.uniforms.selectionStrength = strength;
    shader.uniforms.selectionColor = { value: color };
    shader.fragmentShader = `uniform float selectionStrength;
      uniform vec3 selectionColor;
      ${shader.fragmentShader}`.replace("#include <tonemapping_fragment>", `
      #include <tonemapping_fragment>
      if (selectionStrength > 0.0) {
        float glassWeight = gl_FragColor.a * (1.0 - selectionStrength);
        float combinedAlpha = glassWeight + selectionStrength;
        gl_FragColor = vec4(
          (gl_FragColor.rgb * glassWeight + selectionColor * selectionStrength) / combinedAlpha,
          combinedAlpha
        );
      }
    `);
  };
  material.needsUpdate = true;
  return strength;
}

export default function VehicleScene({ body, windows, active, showResult, onPick, onFailure, label, focusRequest, actions }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onPick, onFailure });
  const runtime = useRef<{
    replace: (type: BodyType) => void;
    update: (windows: Props["windows"], active: Props["active"], showResult: boolean) => void;
    control: (action: number) => void;
    focus: (request: FocusRequest) => void;
  } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { callbacks.current = { onPick, onFailure }; }, [onPick, onFailure]);
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const mobile = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power", alpha: false });
    } catch {
      callbacks.current.onFailure();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.7));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.transmissionResolutionScale = mobile ? .5 : .8;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    container.appendChild(renderer.domElement);

    const scene = new T.Scene();
    scene.background = new T.Color(0x9aaab6);
    scene.fog = new T.FogExp2(0x9aaab6, .035);
    const camera = new T.PerspectiveCamera(35, 1, .15, 70);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = false;
    controls.minDistance = 4.7;
    controls.maxDistance = 13.5;
    controls.minPolarAngle = .23;
    controls.maxPolarAngle = Math.PI / 2 - .04;
    controls.rotateSpeed = .65;
    controls.zoomSpeed = .8;
    controls.touches.ONE = T.TOUCH.ROTATE;
    controls.touches.TWO = T.TOUCH.DOLLY_PAN;

    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, .045);
    room.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1;

    scene.add(new T.HemisphereLight(0xdde7ff, 0x4d4857, 1.25));
    const key = new T.DirectionalLight(0xfff3ea, 2.6);
    key.position.set(-4, 7, -6);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(mobile ? 512 : 1024);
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

    buildShowroom(scene);

    let car: Vehicle | null = null;
    let reveal: Animation | undefined;
    let appearance: Pick<Props, "windows" | "active" | "showResult"> = { windows: {}, active: [], showResult: false };
    let frame = 0;
    let stopped = false;
    let motion: { start: number; advance: ReturnType<typeof cameraTransition> } | null = null;
    let requestedFocus: FocusRequest = {};
    const highlights = new WeakMap<T.MeshPhysicalMaterial, ReturnType<typeof glassHighlight>>();
    const canvas = renderer.domElement;
    const render = () => {
      if (stopped || frame) return;
      frame = requestAnimationFrame(time => {
        frame = 0;
        if (motion) {
          const moving = motion.advance(time - motion.start, controls.target, camera.position);
          controls.update();
          if (!moving) cancelMotion();
        }
        renderer.render(scene, camera);
        if (motion) render();
      });
    };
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
      if (!start || start.moved || !car || start.id !== e.pointerId || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) return;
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

    const applyMaterials = () => {
      if (!car) return;
      const { windows, active, showResult } = appearance;
      for (const [pane, item] of car.glass) {
        const opacity = opacityFor(windows[pane]);
        const selected = active.includes(pane);
        const material = item.material;
        material.color.setHex(0x86a9b7).lerp(new T.Color(0x111c26), opacity ?? .18);
        material.opacity = opacity ?? .18;
        let highlight = highlights.get(material);
        if (!highlight) {
          highlight = glassHighlight(material);
          highlights.set(material, highlight);
        }
        highlight.value = showResult || windows[pane] === undefined ? 0 : selected ? .57 : .48;
      }
      canvas.dataset.activeWindow = active.join(",");
      canvas.dataset.tint = active.map(pane => windows[pane] ?? "").join(",");
      canvas.dataset.glass = JSON.stringify(Object.fromEntries([...car.glass].map(([pane, item]) => [pane, {
        opacity: item.material.opacity, material: item.material.uuid, highlight: highlights.get(item.material)?.value,
      }])));
      render();
    };
    const attach = (vehicle: Vehicle, type: BodyType) => {
      const previous = car;
      if (previous === vehicle) {
        return;
      }
      previous?.root.removeFromParent();
      if (previous) disposeObjects(previous.root);
      car = vehicle;
      scene.add(car.root);
      renderer.shadowMap.needsUpdate = true;
      canvas.dataset.body = type;
      canvas.dataset.model = "procedural";
      applyMaterials();
      if (requestedFocus.pane) focus(requestedFocus);
      reveal?.cancel();
      if (previous && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        reveal = canvas.animate([{ opacity: .72 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
      }
    };
    runtime.current = {
      replace(type) {
        cancelMotion();
        attach(createVehicle(type), type);
      },
      update(windows, active, showResult) {
        appearance = { windows, active, showResult };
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
      reveal?.cancel();
      cancelAnimationFrame(frame);
      runtime.current = null;
      observer.disconnect();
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
      disposeObjects(scene);
      environment.dispose();
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => { if (ready) runtime.current?.replace(body); }, [ready, body]);
  useEffect(() => { if (ready) runtime.current?.update(windows, active, showResult); }, [ready, windows, active, showResult]);
  useEffect(() => { if (ready) runtime.current?.focus(focusRequest); }, [ready, focusRequest]);

  return (
    <div className="vehicle-scene">
      <div className="vehicle-canvas" ref={host} role="img" aria-label={label} />
      {ready && <div className="vehicle-controls" role="group" aria-label={label}>
        {actions.map((label, i) => <button type="button" key={label} aria-label={label} title={label}
          onClick={() => runtime.current?.control(i)}>{["↺", "+", "−", "‹", "›"][i]}</button>)}
      </div>}
    </div>
  );
}
