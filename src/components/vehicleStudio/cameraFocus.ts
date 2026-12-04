import * as T from "three";
import type { Pane } from "./options";

export type FocusRequest = Readonly<{ pane?: Pane }>;

export function paneCenter(mesh: T.Mesh<T.BufferGeometry, T.Material>) {
  const { geometry } = mesh;
  const position = geometry.getAttribute("position");
  const index = geometry.index;
  const bounds = new T.Box3();
  const point = new T.Vector3();
  const count = index?.count ?? position.count;
  for (let i = 0; i < count; i++) {
    point.fromBufferAttribute(position, index?.getX(i) ?? i).applyMatrix4(mesh.matrixWorld);
    bounds.expandByPoint(point);
  }
  return bounds.getCenter(point);
}

export function focusedView(pane: Pane, center: T.Vector3, narrow: boolean) {
  const side = center.x < 0 ? -1 : 1;
  const distance = narrow ? 1.18 : 1;
  const target = new T.Vector3(center.x * .39, center.y * .77, center.z * .43);
  const offsets = {
    front: new T.Vector3(side * 5.8, 2.55, 3.6),
    rear: new T.Vector3(side * 5.9, 2.55, -3.45),
    windshield: new T.Vector3(1.65, 3.2, 6.45),
    back: new T.Vector3(-1.6, 2.75, -6.65),
    roof: new T.Vector3(2.9, 4.65, 4.75),
  };
  const offset = pane === "roof" || pane === "back" || pane === "windshield" ? offsets[pane]
    : pane.startsWith("front") ? offsets.front : offsets.rear;
  offset.x *= distance;
  offset.z *= distance;
  return { target, offset };
}

export function cameraTransition(
  start: T.Vector3, target: T.Vector3, endTarget: T.Vector3, endOffset: T.Vector3,
) {
  const from = new T.Spherical().setFromVector3(start.clone().sub(target));
  const to = new T.Spherical().setFromVector3(endOffset);
  const angle = Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta));
  return (elapsed: number, nextTarget: T.Vector3, nextPosition: T.Vector3) => {
    const progress = Math.min(1, elapsed / 780);
    const smooth = progress * progress * (3 - 2 * progress);
    nextTarget.lerpVectors(target, endTarget, smooth);
    nextPosition.setFromSphericalCoords(
      T.MathUtils.lerp(from.radius, to.radius, smooth),
      T.MathUtils.lerp(from.phi, to.phi, smooth),
      from.theta + smooth * angle,
    ).add(nextTarget);
    return progress < 1;
  };
}
