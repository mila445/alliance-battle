// Текстура потрескавшейся земли: рисуется кодом при запуске.
// Швов нет: точки трещин лежат на замкнутой сетке, края продолжают друг друга.
import { THREE, renderer } from './core.js';

export function crackedSoilTexture(size = 512, cells = 14) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const cs = size / cells;

  const px = new Float32Array(cells * cells);
  const py = new Float32Array(cells * cells);
  const tint = new Float32Array(cells * cells);
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const k = j * cells + i;
      px[k] = (i + 0.15 + Math.random() * 0.7) * cs;
      py[k] = (j + 0.15 + Math.random() * 0.7) * cs;
      tint[k] = Math.random();
    }
  }

  const w = cs * 0.14;            // толщина трещины
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gi = Math.floor(x / cs), gj = Math.floor(y / cs);
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const gx = gi + di, gy = gj + dj;
          const k = ((gy + cells) % cells) * cells + ((gx + cells) % cells);
          const ox = px[k] + (gx < 0 ? -size : gx >= cells ? size : 0);
          const oy = py[k] + (gy < 0 ? -size : gy >= cells ? size : 0);
          const ddx = ox - x, ddy = oy - y;
          const dd = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dd < d1) { d2 = d1; d1 = dd; best = k; } else if (dd < d2) { d2 = dd; }
        }
      }
      let crack = d2 - d1 < w ? 1 - (d2 - d1) / w : 0;
      crack = crack * crack * crack * (0.6 + tint[best] * 0.6);
      if (crack > 1) crack = 1;

      const t = (tint[best] - 0.5) * 12;        // плитки слегка разного оттенка
      const g = (Math.random() - 0.5) * 14;     // зерно грунта
      const o = (y * size + x) * 4;
      d[o]     = (176 + t + g) * (1 - crack) + 54 * crack;
      d[o + 1] = (117 + t * 0.8 + g) * (1 - crack) + 34 * crack;
      d[o + 2] = (77 + t * 0.6 + g) * (1 - crack) + 24 * crack;
      d[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
