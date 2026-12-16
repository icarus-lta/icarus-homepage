import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export const iconLinks = `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" href="/favicon.png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">`;

// The SiteHeader feather, tilted to fill a square. A thicker stroke preserves
// the fine outline at tab sizes. iOS applies its own mask to the opaque tile.
function renderIcon(size, stroke, radius = 226) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1130" height="1130" viewBox="0 0 1130 1130">
    <rect width="1130" height="1130" rx="${radius}" fill="#102D46"/>
    <g transform="translate(530 560) rotate(-28) translate(-700 -335)"
       fill="white" fill-rule="evenodd" stroke="white" stroke-linejoin="round" stroke-width="${stroke}">
      <path d="M106 491 C200 431 330 422 507 403 C577 395 627 388 679 378 C877 341 1121 255 1293 252 C1136 261 881 352 682 392 C491 430 267 405 106 491 Z" />
      <path d="M179 458 C284 417 344 397 400 348 C357 404 274 428 179 458 Z" />
      <path d="M335 406 C379 386 437 353 468 323 C441 368 383 393 335 406 Z" />
      <path d="M378 403 C438 383 508 333 551 291 C515 350 451 386 378 403 Z" />
      <path d="M446 393 C536 357 548 292 658 269 C558 303 553 364 446 393 Z" />
      <path d="M566 358 C651 259 869 166 1065 166 C1197 166 1295 206 1295 252 C1295 314 1084 408 874 444 C745 468 652 449 548 421 C654 435 712 466 873 437 C1067 404 1288 312 1288 252 C1288 212 1192 173 1065 173 C876 173 666 260 566 358 Z" />
      <path d="M702 398 C831 416 928 410 1025 348 C939 415 836 438 702 398 Z" />
      <path d="M390 431 C490 438 541 486 666 486 C728 486 799 468 874 440 C807 473 719 493 666 493 C537 493 489 447 390 431 Z" />
      <path d="M249 438 C334 428 381 468 467 487 C536 503 591 504 671 490 C607 507 536 511 465 494 C380 474 326 432 249 438 Z" />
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
