import { mkdir, writeFile } from "node:fs/promises";
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { createVehicle } from "../src/components/vehicleStudio/vehicle.ts";

// GLTFExporter reads its generated binary blob through the browser FileReader API.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    void blob.arrayBuffer().then(result => {
      this.result = result;
      this.onloadend();
    });
  }
};

const directory = new URL("../public/models/", import.meta.url);
const box = new BoxGeometry(1, 1, 1);
const finish = (name, color, options = {}) => new MeshStandardMaterial({ name, color, ...options });
const stone = finish("Limestone", 0xe2dbcd, { roughness: .88 });
const metal = finish("Charcoal frame", 0x242a2f, { metalness: .57, roughness: .35 });
const wood = finish("Wood slats", 0x755542, { roughness: .83 });
const paving = finish("Paving", 0x64696c, { roughness: .86 });
const vegetation = finish("Planting", 0x344a3a, { roughness: 1 });
const houseGlass = finish("House_Glasses", 0x7fa3b3, { transparent: true, opacity: .28, roughness: .2 });
const officeGlass = finish("commercial_glass", 0x7196ad, { transparent: true, opacity: .28, roughness: .18 });

function piece(group, material, size, xyz) {
  const mesh = new Mesh(box, material);
  mesh.scale.set(...size);
  mesh.position.set(...xyz);
  group.add(mesh);
}

function storefront(group, material, { x = 0, y, z, width, height, bays }) {
  const opening = width / bays;
  for (let i = 0; i < bays; i++) {
    const center = x - width / 2 + opening * (i + .5);
    piece(group, material, [opening - .07, height, .035], [center, y, z]);
    piece(group, metal, [.064, height + .08, .08], [center - opening / 2, y, z]);
  }
  piece(group, metal, [.064, height + .08, .08], [x + width / 2, y, z]);
  for (const side of [-1, 1]) {
    piece(group, metal, [width, .065, .08], [x, y + side * height / 2, z]);
  }
}

function residence() {
  const group = new Group();
  group.name = "Contemporary residence";
  piece(group, paving, [9.3, .14, 6.5], [0, .07, 0]);
  piece(group, stone, [7.3, .25, 4.6], [0, .26, -.25]);
  piece(group, stone, [7.3, .28, 4.6], [0, 2.42, -.25]);
  piece(group, stone, [5.4, .30, 4.25], [.75, 4.3, -.35]);
  piece(group, stone, [.25, 2.05, 4.2], [-3.45, 1.34, -.14]);
  piece(group, stone, [.42, 2, 4.25], [3.38, 1.34, -.2]);
  piece(group, stone, [7, 2.02, .24], [0, 1.34, -2.43]);
  piece(group, stone, [5.3, 1.6, .30], [.75, 3.37, -2.4]);
  piece(group, stone, [.30, 1.6, 4.13], [3.35, 3.37, -.34]);
  piece(group, stone, [.30, 1.6, 4.13], [-1.80, 3.37, -.34]);
  storefront(group, houseGlass, { x: .54, y: 1.4, z: 1.94, width: 5.25, height: 1.75, bays: 4 });
  storefront(group, houseGlass, { x: .75, y: 3.37, z: 1.75, width: 4.88, height: 1.42, bays: 4 });
  for (let i = 0; i < 8; i++) {
    piece(group, wood, [.12, 1.93, .13], [-3.22 + i * .16, 1.37, 1.92]);
  }
  piece(group, wood, [4.7, .035, 1.05], [.55, .185, 2.44]);
  piece(group, vegetation, [1.3, .20, .57], [-3.42, .22, 2.57]);
  return group;
}

function office() {
  const group = new Group();
  group.name = "Commercial window wall";
  piece(group, paving, [9.1, .18, 7.7], [0, .09, 0]);
  const sideWalls = new Group();
  sideWalls.rotation.y = Math.PI / 2;
  group.add(sideWalls);
  for (let level = 0; level < 4; level++) {
    const floor = .24 + level * 1.15;
    piece(group, stone, [7.25, .15, 5.9], [0, floor, 0]);
    for (const z of [-2.86, 2.86]) {
      storefront(group, officeGlass, { y: floor + .57, z, width: 7, height: .98, bays: 8 });
    }
    for (const z of [-3.5, 3.5]) {
      storefront(sideWalls, officeGlass, { y: floor + .57, z, width: 5.72, height: .98, bays: 6 });
    }
    piece(group, metal, [2.2, .98, 1.9], [0, floor + .57, -.28]);
  }
  piece(group, stone, [7.35, .24, 6], [0, 4.84, 0]);
  piece(group, metal, [6.95, .13, .9], [0, 1.20, 3.18]);
  piece(group, vegetation, [1.58, .22, .45], [-2.88, .25, 3.36]);
  piece(group, vegetation, [1.58, .22, .45], [2.88, .25, 3.36]);
  return group;
}

await mkdir(directory, { recursive: true });
for (const [name, model] of [["residential-preview", residence()], ["commercial-preview", office()], ["ppf-preview", createVehicle("suv").root]]) {
  model.userData = { author: "Tints At Home Web", source: "scripts/generate-building-previews.mjs" };
  const data = await new GLTFExporter().parseAsync(model, { binary: true });
  await writeFile(new URL(`${name}.glb`, directory), new Uint8Array(data));
}
