import * as T from "three";
import type { Pane } from "./options";

export type Vehicle = {
  root: T.Group;
  glass: Map<Pane, T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>>;
};

export function disposeObjects(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  root.traverse(item => {
    if (!(item instanceof T.Mesh || item instanceof T.LineSegments)) return;
    geometries.add(item.geometry);
    const group = Array.isArray(item.material) ? item.material : [item.material];
    for (const material of group) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof T.Texture) textures.add(value);
    }
  });
  geometries.forEach(value => value.dispose());
  materials.forEach(value => value.dispose());
  textures.forEach(value => value.dispose());
}
