'use strict';
/**
 * Builds build/icon.ico from PNG parts produced by scripts/make-icon.ps1.
 * ICO container with PNG-compressed entries (supported by Windows Vista+).
 */
const fs = require('node:fs');
const path = require('node:path');

const buildDir = path.join(__dirname, '..', 'build');
const partsDir = path.join(buildDir, 'icon-parts');
const outFile = path.join(buildDir, 'icon.ico');

const sizes = [256, 128, 64, 48, 32, 16];
const images = sizes.map((size) => {
  const file = path.join(partsDir, `icon-${size}.png`);
  const data = fs.readFileSync(file);
  return { size, data };
});

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(images.length, 4);

const entries = [];
let offset = 6 + images.length * 16;
for (const img of images) {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(img.size >= 256 ? 0 : img.size, 0); // width (0 = 256)
  entry.writeUInt8(img.size >= 256 ? 0 : img.size, 1); // height
  entry.writeUInt8(0, 2); // palette colors
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(img.data.length, 8); // bytes in resource
  entry.writeUInt32LE(offset, 12); // image offset
  entries.push(entry);
  offset += img.data.length;
}

const out = Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
fs.writeFileSync(outFile, out);
console.log(`[icon] wrote ${outFile} (${out.length} bytes, ${images.length} images)`);
