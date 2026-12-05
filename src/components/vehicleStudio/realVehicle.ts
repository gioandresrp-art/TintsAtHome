import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Pane } from "./options";
import { disposeObjects, type Vehicle } from "./vehicleResources";

// The original asset has two indexed Car_Glasses primitives. The first contains
// seven disconnected components (position-welded topology); the second is the
// windshield. Spans below use primitive-local triangle indices, end exclusive.
const partition: Record<string, {
  checksum: number;
  vertices: number;
  triangles: number;
  spans: [Pane, number, number][];
}> = {
  Object_28001: {
    checksum: 0x5401d246, vertices: 508, triangles: 572,
    spans: [
      ["back", 0, 204], ["cargoRight", 204, 274], ["cargoLeft", 274, 344],
      ["rearRight", 344, 407], ["frontRight", 407, 465], ["rearLeft", 465, 518], ["frontLeft", 518, 572],
    ],
  },
  Object_36: { checksum: 0xf6634a83, vertices: 112, triangles: 149, spans: [["windshield", 0, 149]] },
};

function geometryChecksum(position: T.BufferAttribute, index: T.BufferAttribute) {
  if (!(position.array instanceof Float32Array)) return 0;
  const bits = new Uint32Array(position.array.buffer, position.array.byteOffset, position.array.length);
  let hash = 2166136261;
  for (const value of bits) hash = Math.imul(hash ^ value, 16777619);
  for (const value of index.array) hash = Math.imul(hash ^ value, 16777619);
  return hash >>> 0;
}

type LoadOptions = {
  signal: AbortSignal;
  onDownload: () => void;
};

async function fetchScene(src: string, { signal, onDownload }: LoadOptions) {
  const [response, { MeshoptDecoder }] = await Promise.all([
    fetch(src, { signal }),
    import("three/addons/libs/meshopt_decoder.module.js"),
  ]);
  if (!response.ok) throw new Error("Vehicle model request failed");
  const buffer = await response.arrayBuffer();
  onDownload();
  if (signal.aborted) throw new DOMException("Vehicle model request aborted", "AbortError");
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(buffer, new URL(".", response.url).href);
  if (signal.aborted) {
    disposeObjects(scene);
    throw new DOMException("Vehicle model request aborted", "AbortError");
  }
  return scene;
}

export async function loadRealVehicle(src: string, options: LoadOptions): Promise<Vehicle> {
  const scene = await fetchScene(src, options);
  const glass = new Map<Pane, T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>>();
  try {
    const sources: T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>[] = [];
    scene.traverse(item => {
      if (!(item instanceof T.Mesh)) return;
      if (item.material instanceof T.MeshPhysicalMaterial && item.material.name === "Car_Glasses") sources.push(item);
      else item.castShadow = true;
    });
    if (sources.length !== 2) throw new Error("Unexpected GLB glass primitives");

    for (const source of sources) {
      const plan = partition[source.name];
      const index = source.geometry.index;
      const position = source.geometry.getAttribute("position");
      if (!plan || !source.parent || !index || !(position instanceof T.BufferAttribute)
        || position.count !== plan.vertices || index.count !== plan.triangles * 3
        || geometryChecksum(position, index) !== plan.checksum) {
        throw new Error("Unexpected GLB glass geometry");
      }
    }

    for (const source of sources) {
      for (const [name, from, to] of partition[source.name].spans) {
        const geometry = new T.BufferGeometry();
        for (const [attribute, data] of Object.entries(source.geometry.attributes)) {
          geometry.setAttribute(attribute, data);
        }
        geometry.setIndex(new T.BufferAttribute(source.geometry.index!.array.slice(from * 3, to * 3), 1));
        const material = source.material.clone();
        material.name = name;
        const pane = new T.Mesh(geometry, material);
        pane.name = name;
        pane.position.copy(source.position);
        pane.quaternion.copy(source.quaternion);
        pane.scale.copy(source.scale);
        source.parent!.add(pane);
        glass.set(name, pane);
      }
      source.removeFromParent();
      source.geometry.dispose();
    }
    for (const material of new Set(sources.map(source => source.material))) material.dispose();

    const facing = new T.Group();
    facing.rotation.y = Math.PI;
    facing.add(scene);
    facing.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(facing);
    const size = bounds.getSize(new T.Vector3());
    const center = bounds.getCenter(new T.Vector3());
    const scale = 5.03 / Math.max(size.x, size.z);
    facing.scale.setScalar(scale);
    facing.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    const root = new T.Group();
    root.add(facing);
    return { root, glass };
  } catch (error) {
    disposeObjects(scene);
    throw error;
  }
}

export async function loadPreparedVehicle(src: string, expected: readonly Pane[], options: LoadOptions): Promise<Vehicle> {
  const scene = await fetchScene(src, options);
  const glass: Vehicle["glass"] = new Map();
  const replaced = new Set<T.Material>();
  try {
    scene.traverse(item => {
      if (!(item instanceof T.Mesh)) return;
      const tag: unknown = item.userData.tintPane;
      const pane = expected.find(name => name === tag);
      if (tag === undefined) {
        item.castShadow = !item.material.transparent;
        return;
      }
      if (!pane || glass.has(pane) || !item.geometry.index || !(item.material instanceof T.MeshStandardMaterial)) {
        throw new Error("Invalid prepared vehicle glass");
      }
      const source = item.material;
      replaced.add(source);
      item.material = new T.MeshPhysicalMaterial({
        name: pane, color: source.color, roughness: .19, metalness: .15,
        clearcoat: .65, clearcoatRoughness: .13, transparent: true, opacity: .25,
        side: T.DoubleSide, depthWrite: false,
      });
      item.renderOrder = 3;
      glass.set(pane, item);
    });
    if (glass.size !== expected.length) throw new Error("Missing prepared vehicle glass");
    return { root: scene, glass };
  } catch (error) {
    disposeObjects(scene);
    throw error;
  } finally {
    replaced.forEach(material => material.dispose());
  }
}
