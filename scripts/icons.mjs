// One-off: renders the favicon and touch icon into public/. Re-run only to change the design.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const font = path.join(os.homedir(), 'Library/Fonts/NotoSerifCJKsc-Bold.otf');
const svg = (size, radius) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="#1F3A5F"/>
  <text x="32" y="46" text-anchor="middle" font-family="Noto Serif CJK SC" font-weight="700" font-size="42" fill="#FBFBF9">P</text>
</svg>`;

for (const [file, size, radius] of [['favicon-32.png', 32, 14], ['favicon-192.png', 192, 14], ['apple-touch-icon.png', 180, 0]]) {
  const png = new Resvg(svg(size, radius), { fitTo: { mode: 'width', value: size }, font: { fontFiles: [font], loadSystemFonts: false } }).render().asPng();
  fs.writeFileSync(path.join(import.meta.dirname, '../public', file), png);
  console.log(file);
}
