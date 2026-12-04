import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const models = ["mercedes_g_wagon", "honda_civic_2022", "ford_f150_raptor_2021"];
const webp = "EXT_texture_webp";
const aligned = bytes => Math.ceil(bytes / 4) * 4;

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
    if (!normal) input.resize({ width: 768, height: 768, fit: "inside", withoutEnlargement: true });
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

  // Copy geometry bytes verbatim. Meshopt uses a separate compressed range in
  // buffer zero even when the logical accessor references the fallback buffer.
  const chunks = [];
  let offset = 0;
  for (const [index, view] of gltf.bufferViews.entries()) {
    const compressed = view.extensions?.EXT_meshopt_compression;
    const regions = [view, compressed].filter(region => region?.buffer === 0);
    for (const region of regions) {
      const start = region.byteOffset ?? 0;
      const bytes = region === view && replacements.has(index)
        ? replacements.get(index)
        : binary.subarray(start, start + region.byteLength);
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
  console.log(`${model}: ${file.length} → ${result.length} bytes (${replacements.size} textures)`);
}
