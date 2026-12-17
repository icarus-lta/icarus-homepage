import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import feather from '../src/media/feather.json' with { type: 'json' };

export const iconLinks = `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" href="/favicon.png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">`;

// Use the same tilt as the header. A thicker stroke preserves
// the fine outline at tab sizes. iOS applies its own mask to the opaque tile.
function renderIcon(size, stroke, radius = 226) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1130" height="1130" viewBox="0 0 1130 1130">
    <rect width="1130" height="1130" rx="${radius}" fill="#102D46"/>
    <g transform="${feather.transform}"
       fill="white" fill-rule="evenodd" stroke="white" stroke-linejoin="round" stroke-width="${stroke}">
      ${feather.paths.map(d => `<path d="${d}" />`).join('\n      ')}
    </g>
  </svg>`;
  return sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
}

export async function buildIcons(out) {
  const frames = [[16, 44], [32, 32], [48, 24]];
  const images = await Promise.all(frames.map(([size, stroke]) => renderIcon(size, stroke)));

  // PNG-in-ICO: a six-byte ICONDIR, one 16-byte entry per size, then the PNGs.
  const directory = Buffer.alloc(6 + 16 * frames.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(frames.length, 4);
  let offset = directory.length;
  for (const [i, [size]] of frames.entries()) {
    const entry = 6 + i * 16;
    directory[entry] = directory[entry + 1] = size;
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(images[i].length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += images[i].length;
  }
  writeFileSync(join(out, 'favicon.ico'), Buffer.concat([directory, ...images]));
  writeFileSync(join(out, 'favicon.png'), await renderIcon(96, 14));
  writeFileSync(join(out, 'apple-touch-icon.png'), await renderIcon(180, 10, 0));
}
