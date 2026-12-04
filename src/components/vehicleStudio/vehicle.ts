import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { BodyType, Pane } from "./options";

const profiles = {
  sedan: { front: 2.52, rear: -2.49, wheelbase: 1.55, wide: .95, deck: 1.02, roof: 1.52, rake: .50, tail: -.98, cabinEnd: -1.63, paint: 0x50748f, radius: .415 },
  suv: { front: 2.48, rear: -2.52, wheelbase: 1.54, wide: 1.00, deck: 1.22, roof: 1.82, rake: .61, tail: -1.65, cabinEnd: -2.18, paint: 0x4f6c76, radius: .455 },
  pickup: { front: 2.65, rear: -2.85, wheelbase: 1.72, wide: 1.02, deck: 1.23, roof: 1.83, rake: .83, tail: -.72, cabinEnd: -.94, paint: 0x4e535c, radius: .47 },
};

type Point = [number, number, number];

export function createVehicle(type: BodyType) {
  const p = profiles[type];
  const root = new T.Group();
  const glass = new Map<Pane, T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>>();
  const paint = new T.MeshPhysicalMaterial({
    name: "Car_Paint", color: p.paint, metalness: .72, roughness: .23, clearcoat: 1, clearcoatRoughness: .14,
  });
  const rubber = new T.MeshStandardMaterial({ color: 0x171a20, roughness: .87 });
  const trim = new T.MeshStandardMaterial({ color: 0x111820, roughness: .39, metalness: .42 });
  const chrome = new T.MeshStandardMaterial({ color: 0xaab6c7, metalness: .78, roughness: .29 });
  const interior = new T.MeshStandardMaterial({ color: 0x232831, roughness: .88 });
  const lamp = (color: number, strength: number) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: .28 });
  const white = lamp(0xd8ecff, 2.0);
  const red = lamp(0xff233b, 1.35);
  const darkLamp = lamp(0x3d1019, .3);

  function mesh(geometry: T.BufferGeometry, material: T.Material, [x, y, z]: Point, cast = true) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = cast;
    item.receiveShadow = cast;
    root.add(item);
    return item;
  }

  function box(w: number, h: number, d: number, at: Point, material: T.Material, cast = true) {
    return mesh(new T.BoxGeometry(w, h, d), material, at, cast);
  }

  function line(points: Point[], radius: number, material: T.Material) {
    const vectors = points.map(point => new T.Vector3(...point));
    const path = vectors.length === 2
      ? new T.LineCurve3(vectors[0], vectors[1])
      : new T.CatmullRomCurve3(vectors);
    return mesh(new T.TubeGeometry(path, Math.max(1, vectors.length * 3), radius, 5, false), material, [0, 0, 0], false);
  }

  function panel(points: Point[], material: T.Material, cast = true) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    return mesh(geometry, material, [0, 0, 0], cast);
  }

  // Cross-sections keep the fenders full and taper both bumpers.
  function shell(sections: [number, number, number, number][], material: T.Material) {
    const positions: number[] = [];
    const indices: number[] = [];
    const resolution = 32;
    const profile = new T.CatmullRomCurve3(sections.map(([z, width, lower]) => new T.Vector3(z, width, lower)));
    const belt = new T.CatmullRomCurve3(sections.map(([z, , , upper]) => new T.Vector3(z, upper, 0)));
    const stations = (sections.length - 1) * 4;
    for (let j = 0; j <= stations; j++) {
      const { x: z, y: width, z: lower } = profile.getPoint(j / stations);
      const upper = belt.getPoint(j / stations).y;
      for (let i = 0; i < resolution; i++) {
        const a = 2 * Math.PI * i / resolution;
        const squircle = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), .58);
        positions.push(width * squircle(Math.cos(a)), (upper + lower) / 2 + (upper - lower) / 2 * squircle(Math.sin(a)), z);
      }
    }
    for (let j = 0; j < stations; j++) {
      for (let i = 0; i < resolution; i++) {
        const a = j * resolution + i, b = j * resolution + (i + 1) % resolution;
        indices.push(a, b, b + resolution, a, b + resolution, a + resolution);
      }
    }
    const end = stations * resolution;
    for (let i = 1; i < resolution - 1; i++) indices.push(0, i + 1, i, end, end + i, end + i + 1);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return mesh(geometry, material, [0, 0, 0]);
  }

  shell([
    [p.rear, p.wide * .87, .47, p.deck - .15],
    [p.rear + .15, p.wide * .97, .42, p.deck - .02],
    [-p.wheelbase, p.wide, .81, p.deck + .045],
    [-p.wheelbase + .53, p.wide * .96, .49, p.deck],
    [0, p.wide * .94, .45, p.deck - .015],
    [p.wheelbase - .54, p.wide * .96, .50, p.deck],
    [p.wheelbase, p.wide, .82, p.deck + .025],
    [p.front - .24, p.wide * .96, .45, p.deck - .09],
    [p.front, p.wide * .86, .44, p.deck - .18],
  ], paint);

  const cabinPaint = paint.clone();
  cabinPaint.side = T.DoubleSide;
  const window = (key: Pane, points: Point[]) => {
    const material = new T.MeshPhysicalMaterial({
      name: "Car_Glasses", color: 0x5c8291, metalness: .10, roughness: .13,
      transparent: true, opacity: .43, depthWrite: false, clearcoat: 1,
      side: T.DoubleSide, envMapIntensity: 1.35,
    });
    const item = panel(points, material, false) as T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>;
    item.name = key;
    glass.set(key, item);
    for (let i = 0; i < 4; i++) line([points[i], points[(i + 1) % 4]], .018, trim);
  };

  const lower = p.deck - .025;
  const upper = p.roof - .067;
  const w = p.wide * .89;
  const top = w * .77;
  const windBase = p.rake + (type === "sedan" ? .67 : .51);
  const rearBase = p.cabinEnd;
  const frontRoof = p.rake, rearRoof = p.tail;
  const splitBottom = (windBase + rearBase) * .5 + .05;
  const splitTop = (frontRoof + rearRoof) * .5 + .04;
  window("windshield", [[-w, lower, windBase], [w, lower, windBase], [top, upper, frontRoof], [-top, upper, frontRoof]]);
  window("back", [[w, lower, rearBase], [-w, lower, rearBase], [-top, upper, rearRoof], [top, upper, rearRoof]]);

  for (const sign of [-1, 1]) {
    const x = w * sign, u = top * sign;
    const side = sign === 1 ? "Left" : "Right";
    window(`front${side}`, [[x, lower, windBase], [x, lower, splitBottom + .04], [u, upper, splitTop + .04], [u, upper, frontRoof]]);
    if (type === "pickup") {
      window(`rear${side}`, [[x, lower, splitBottom - .04], [x, lower, rearBase], [u, upper, rearRoof], [u, upper, splitTop - .04]]);
    } else {
      const lowerQuarter = T.MathUtils.lerp(splitBottom, rearBase, .70);
      const upperQuarter = T.MathUtils.lerp(splitTop, rearRoof, .70);
      window(`rear${side}`, [[x, lower, splitBottom - .04], [x, lower, lowerQuarter + .02], [u, upper, upperQuarter + .02], [u, upper, splitTop - .04]]);
      window(`cargo${side}`, [[x, lower, lowerQuarter - .02], [x, lower, rearBase], [u, upper, rearRoof], [u, upper, upperQuarter - .02]]);
      panel([[x, lower, lowerQuarter + .02], [x, lower, lowerQuarter - .02], [u, upper, upperQuarter - .02], [u, upper, upperQuarter + .02]], cabinPaint);
    }
    panel([[x, lower, splitBottom + .04], [x, lower, splitBottom - .04], [u, upper, splitTop - .04], [u, upper, splitTop + .04]], cabinPaint);
    line([[x, lower, windBase], [u, upper, frontRoof]], .027, cabinPaint);
    line([[x, lower, rearBase], [u, upper, rearRoof]], .03, cabinPaint);
    line([[x, lower, rearBase], [x, lower, windBase]], .024, chrome);
    const sideX = sign * (p.wide * .964);
    for (const z of [splitBottom, rearBase + .28]) {
      line([[sideX, lower - .02, z], [sideX + sign * .009, .67, z - .08]], .009, trim);
      box(.04, .034, .21, [sideX, lower - .12, z + .19], chrome);
    }
    line([[sideX * .99, .59, -p.wheelbase + .48], [sideX, .56, 0], [sideX * .99, .59, p.wheelbase - .48]], .045, trim);
    const mirror = mesh(new T.SphereGeometry(1, 16, 10), paint, [sign * (w + .17), lower + .11, windBase - .16]);
    mirror.scale.set(.19, .073, .109);
    box(.12, .027, .07, [sign * (w + .067), lower + .057, windBase - .17], trim);
    box(.17, .085, .013, [sign * (w + .17), lower + .115, windBase - .256], chrome, false);
  }

  const roofY = p.roof;
  const roofWidth = top + .024;
  const roofCenter = (frontRoof + rearRoof) / 2;
  const glassLength = Math.min(.7, (frontRoof - rearRoof) * .58);
  const glassWidth = roofWidth * .74;
  const left = roofCenter - glassLength / 2, right = roofCenter + glassLength / 2;
  box(roofWidth * 2, .053, frontRoof - right + .06, [0, roofY - .027, (frontRoof + right) / 2], paint);
  box(roofWidth * 2, .053, left - rearRoof + .06, [0, roofY - .027, (left + rearRoof) / 2], paint);
  for (const s of [-1, 1]) {
    box(roofWidth - glassWidth, .047, glassLength + .05, [s * (roofWidth + glassWidth) / 2, roofY - .023, roofCenter], paint);
  }
  window("roof", [[-glassWidth, roofY, left], [-glassWidth, roofY, right], [glassWidth, roofY, right], [glassWidth, roofY, left]]);
  box(1.40, .08, Math.abs(windBase - rearBase) * .91, [0, lower - .055, (windBase + rearBase) / 2], interior);
  for (const x of [-.39, .39]) {
    const seat = mesh(new RoundedBoxGeometry(.46, .35, .16, 2, .06), interior, [x, lower + .12, splitBottom + .18]);
    seat.rotation.x = -.17;
    mesh(new RoundedBoxGeometry(.24, .16, .10, 2, .04), interior, [x, lower + .33, splitBottom + .14]);
  }
  if (type === "pickup") {
    const bedZ = (rearBase + p.rear) / 2;
    box(1.57, .028, Math.abs(p.rear - rearBase) - .19, [0, p.deck + .003, bedZ], trim);
    for (const x of [-.83, .83]) box(.12, .12, Math.abs(p.rear - rearBase), [x, p.deck + .014, bedZ], paint);
    for (let i = -3; i <= 3; i++) box(.035, .012, Math.abs(p.rear - rearBase) - .28, [i * .18, p.deck + .019, bedZ], interior, false);
  }

  // Tire, rim lip, drilled hub, directional spokes and caliper on each visible face.
  for (const axle of [-p.wheelbase, p.wheelbase]) for (const sign of [-1, 1]) {
    const x = sign * (p.wide - .047), r = p.radius, y = r + .013;
    const wheel = mesh(new T.CylinderGeometry(r, r, .30, 40, 1), rubber, [x, y, axle]);
    wheel.rotation.z = Math.PI / 2;
    const face = x + sign * .153;
    const disc = mesh(new T.CylinderGeometry(r * .64, r * .64, .024, 28), trim, [face, y, axle]);
    disc.rotation.z = Math.PI / 2;
    for (const [radius, tube, material] of [[r * .72, .016, chrome], [r * .91, .009, trim]] as const) {
      const ring = mesh(new T.TorusGeometry(radius, tube, 7, 40), material, [face + sign * .015, y, axle], false);
      ring.rotation.y = Math.PI / 2;
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const at = (length: number, angle: number): Point => [face + sign * .023, y + Math.cos(angle) * r * length, axle + Math.sin(angle) * r * length];
      line([at(.11, a), at(.38, a + .13), at(.68, a + .21)], .018, chrome);
    }
    const hub = mesh(new T.CylinderGeometry(r * .15, r * .15, .045, 20), chrome, [face + sign * .035, y, axle], false);
    hub.rotation.z = Math.PI / 2;
    box(.03, .10, .052, [face - sign * .006, y + r * .39, axle + .06], red, false);
    const arch: Point[] = [];
    for (let i = 0; i <= 13; i++) {
      const a = Math.PI * i / 13;
      arch.push([sign * (p.wide + .012), y + Math.sin(a) * (r + .047), axle + Math.cos(a) * (r + .052)]);
    }
    line(arch, .032, type === "sedan" ? paint : trim);
  }

  box(p.wide * 1.27, .20, .015, [0, p.deck - .36, p.front + .006], trim, false);
  for (let i = 0; i < 4; i++) box(p.wide * 1.13, .009, .011, [0, p.deck - .42 + i * .038, p.front + .020], chrome, false);
  box(p.wide * 1.6, .075, .10, [0, .48, p.front - .018], trim);
  box(p.wide * 1.57, .072, .105, [0, .48, p.rear + .018], trim);
  box(.29, .103, .017, [0, p.deck - .31, p.rear - .025], trim, false);
  for (const s of [-1, 1]) {
    const z = p.front + .014, rearZ = p.rear - .016;
    const x = s * p.wide;
    box(.44, .103, .065, [x * .59, p.deck - .222, z - .018], trim, false);
    line([[x * .39, p.deck - .20, z + .02], [x * .67, p.deck - .199, z + .011], [x * .82, p.deck - .174, z - .068]], .019, white);
    box(.40, .112, .06, [x * .65, p.deck - .224, rearZ + .014], darkLamp, false);
    line([[x * .46, p.deck - .208, rearZ - .02], [x * .73, p.deck - .206, rearZ - .018], [x * .83, p.deck - .183, rearZ + .05]], .019, red);
  }
  return { root, glass };
}
