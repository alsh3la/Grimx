// Rasterises assets/*.svg into the PNG/ICNS/ICO files used by the app and installers.
// Requires ImageMagick (`magick`) and, for .icns, macOS `iconutil`.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const run = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: root });
const png = (src, out, size) =>
  run(`npx electron scripts/rasterize.js ${src} ${out} ${size}`);

png('assets/icon.svg', 'build/icon.png', 1024);
png('assets/icon.svg', 'assets/icon.png', 512);
png('assets/icon-small.svg', 'build/icon-small.png', 64);
png('assets/tray.svg', 'assets/trayTemplate.png', 18);
png('assets/tray.svg', 'assets/trayTemplate@2x.png', 36);
png('assets/icon-small.svg', 'assets/tray-color.png', 64);

// Windows: small sizes come from icon-small.svg (thicker mark, no shadow) so they stay crisp
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'grim-ico-'));
const sized = (src, s) => { const out = path.join(tmp, `${s}.png`); png(src, out, s); return out; };
const ico = [16, 32, 48, 64].map((s) => sized('assets/icon-small.svg', s)).concat([128, 256].map((s) => sized('assets/icon.svg', s)));
run(`magick ${ico.join(' ')} build/icon.ico`);
const tray = [16, 20, 24, 32, 48, 64].map((s) => sized('assets/icon-small.svg', s));
run(`magick ${tray.join(' ')} assets/tray.ico`);
fs.rmSync(tmp, { recursive: true, force: true });

if (process.platform === 'darwin') {
  const set = path.join(root, 'build', 'icon.iconset');
  fs.rmSync(set, { recursive: true, force: true });
  fs.mkdirSync(set, { recursive: true });
  for (const s of [16, 32, 128, 256, 512]) {
    const src = s <= 32 ? 'assets/icon-small.svg' : 'assets/icon.svg';
    const src2x = s * 2 <= 64 ? 'assets/icon-small.svg' : 'assets/icon.svg';
    png(src, `build/icon.iconset/icon_${s}x${s}.png`, s);
    png(src2x, `build/icon.iconset/icon_${s}x${s}@2x.png`, s * 2);
  }
  run('iconutil -c icns build/icon.iconset -o build/icon.icns');
  fs.rmSync(set, { recursive: true, force: true });
}
