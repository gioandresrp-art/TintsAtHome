import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import sharp from "sharp";

const models = ["mercedes_g_wagon", "honda_civic_2022", "ford_f150_raptor_2021"];
const webp = "EXT_texture_webp";
const aligned = bytes => Math.ceil(bytes / 4) * 4;
const precision = { POSITION: 19, NORMAL: 13, TEXCOORD_0: 20 };
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

function compressGeometry(gltf, binary) {
  const glassMeshes = new Set(gltf.nodes.filter(node => node.extras?.tintPane).map(node => node.mesh));
  const protectedViews = new Set();
  const viewPrecision = new Map();
  gltf.meshes.forEach((mesh, meshIndex) => {
    for (const primitive of mesh.primitives) {
      const glass = glassMeshes.has(meshIndex) || gltf.materials[primitive.material]?.name === "Car_Glasses";
      for (const [semantic, accessorIndex] of Object.entries(primitive.attributes)) {
        const accessor = gltf.accessors[accessorIndex];
        if (glass || !precision[semantic] || accessor.componentType !== 5126 || accessor.sparse) {
          protectedViews.add(accessor.bufferView);
          continue;
        }
        viewPrecision.set(accessor.bufferView, Math.max(viewPrecision.get(accessor.bufferView) ?? 0, precision[semantic]));
      }
    }
  });
  const result = new Map();
  for (const [index, bits] of viewPrecision) {
    if (protectedViews.has(index)) continue;
    const view = gltf.bufferViews[index];
    const compressed = view.extensions?.EXT_meshopt_compression;
    if (!compressed || compressed.mode !== "ATTRIBUTES" || compressed.filter || compressed.buffer !== 0) continue;
    const { count, byteStride: stride, byteOffset = 0, byteLength } = compressed;
    const original = new Uint8Array(count * stride);
    MeshoptDecoder.decodeGltfBuffer(original, count, stride, binary.subarray(byteOffset, byteOffset + byteLength), "ATTRIBUTES");
    const values = new Float32Array(original.buffer);
    const filtered = MeshoptEncoder.encodeFilterExp(values, count, stride, bits);
    const encoded = MeshoptEncoder.encodeGltfBuffer(filtered, count, stride, "ATTRIBUTES");
    if (encoded.length >= byteLength) continue;

    // Recompute accessor bounds from the decoded stream, including when several
    // primitives share one view. The indices and the glass buffers are unchanged.
    const decoded = new Uint8Array(original.length);
    MeshoptDecoder.decodeGltfBuffer(decoded, count, stride, encoded, "ATTRIBUTES", "EXPONENTIAL");
    const floats = new Float32Array(decoded.buffer);
    const components = stride / 4;
    for (const accessor of gltf.accessors) {
      if (accessor.bufferView !== index || !accessor.min || !accessor.max) continue;
      const min = accessor.min.map(() => Infinity);
      const max = accessor.max.map(() => -Infinity);
      const start = (accessor.byteOffset ?? 0) / 4;
      for (let row = 0; row < accessor.count; row++) {
        for (let component = 0; component < min.length; component++) {
          const value = floats[start + row * components + component];
          min[component] = Math.min(min[component], value);
          max[component] = Math.max(max[component], value);
        }
      }
      accessor.min = min;
      accessor.max = max;
    }
    compressed.filter = "EXPONENTIAL";
    result.set(index, encoded);
  }
  return result;
}

for (const model of models) {
  const source = new URL(`../public/models/${model}.glb`, import.meta.url);
  const file = await readFile(source);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString("utf8", 20, 20 + jsonLength));
  const binary = file.subarray(28 + jsonLength);
  const replacements = new Map();
  const normalTextures = new Set(gltf.materials.flatMap(material => [
    material.normalTexture?.index,
    material.extensions?.KHR_materials_clearcoat?.clearcoatNormalTexture?.index,
  ]));

  for (const [index, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView];
    if (view.buffer !== 0 || replacements.has(image.bufferView)) {
      throw new Error(`Unsupported image buffer view in ${model}`);
    }
    const start = view.byteOffset ?? 0;
    const original = binary.subarray(start, start + view.byteLength);
    const users = gltf.textures.filter(texture => texture.source === index);
    if (!users.length || original.length < 10_000) continue;
    const normal = gltf.textures.some((texture, i) => texture.source === index && normalTextures.has(i));
    const input = sharp(original);
    const detail = /turnsignal|buttons|harmankardon|engine|underbody|suspension|interior/i.test(image.name ?? "");
    if (detail || !normal) {
      const size = detail ? (normal ? 256 : 384) : 768;
      input.resize({ width: size, height: size, fit: "inside", withoutEnlargement: true });
    }
    const encoded = await input.webp({ quality: 88, lossless: normal, alphaQuality: 100, effort: 6 }).toBuffer();
    if (encoded.length >= original.length) continue;
    replacements.set(image.bufferView, encoded);
    image.mimeType = "image/webp";
    for (const texture of users) {
      texture.extensions = { ...texture.extensions, [webp]: { source: index } };
      delete texture.source;
    }
  }
  if (!replacements.size) throw new Error(`No texture size savings in ${model}`);
  gltf.extensionsUsed.push(webp);
  gltf.extensionsRequired.push(webp);
  const geometry = compressGeometry(gltf, binary);

  // Meshopt uses a separate compressed range even when the logical accessor
  // references a fallback buffer.
  const chunks = [];
  const textureOffsets = new Map();
  let offset = 0;
  for (const [index, view] of gltf.bufferViews.entries()) {
    const compressed = view.extensions?.EXT_meshopt_compression;
    const regions = [view, compressed].filter(region => region?.buffer === 0);
    for (const region of regions) {
      const start = region.byteOffset ?? 0;
      const replacement = region === view ? replacements.get(index) : geometry.get(index);
      const bytes = replacement ?? binary.subarray(start, start + region.byteLength);
      if (region === view && replacements.has(index)) {
        const digest = createHash("sha256").update(bytes).digest("hex");
        const existing = textureOffsets.get(digest);
        if (existing !== undefined) {
          region.byteOffset = existing;
          region.byteLength = bytes.length;
          continue;
        }
        textureOffsets.set(digest, offset);
      }
      region.byteOffset = offset;
      region.byteLength = bytes.length;
      chunks.push(bytes, Buffer.alloc(aligned(bytes.length) - bytes.length));
      offset += aligned(bytes.length);
    }
  }
  gltf.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(gltf));
  const header = Buffer.alloc(20);
  file.copy(header, 0, 0, 20);
  header.writeUInt32LE(28 + aligned(json.length) + offset, 8);
  header.writeUInt32LE(aligned(json.length), 12);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(offset);
  binHeader.writeUInt32LE(0x004e4942, 4);
  const result = Buffer.concat([header, json, Buffer.alloc(aligned(json.length) - json.length, 32), binHeader, ...chunks]);
  await writeFile(new URL(`../public/models/${model}.web.glb`, import.meta.url), result);
  console.log(`${model}: ${file.length} → ${result.length} bytes (${replacements.size} textures, ${geometry.size} geometry views)`);
}
