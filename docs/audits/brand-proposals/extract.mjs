// Extracts the official NitricX mark from the round badge printed on the flavor labels.
// No redrawing: pixels are only cropped, background-keyed and resampled.
import sharp from "sharp";
const out = process.argv[2];
const SRC = "public/images/products/nitricx-black-cherry-12-oz-can-flavor-label.png";
const CX = 831, CY = 188.5, R = 119; // navy disc (inside the silver ring)
(async () => {
  const L = Math.floor(CX - R), T = Math.floor(CY - R), D = 2 * R + 1;
  const { data, info } = await sharp(SRC).extract({ left: L, top: T, width: D, height: D }).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  // 1) disc with transparent outside (anti-aliased edge)
  const disc = Buffer.from(data);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x + 0.5 - (CX - L), y + 0.5 - (CY - T));
    const a = Math.max(0, Math.min(1, R - d + 0.5));
    disc[(y * W + x) * 4 + 3] = Math.round(a * 255);
  }
  await sharp(disc, { raw: { width: W, height: H, channels: 4 } }).png().toFile(`${out}/badge-disc.png`);
  // 2) 2-D background estimate: blue-dominant pixels (navy + gloss) are background;
  //    letter / X pixels are filled from their background neighbours (iterative inpaint).
  const bgMask = new Uint8Array(W * H), bg = new Float32Array(W * H * 3);
  for (let j = 0; j < W * H; j++) {
    const i = j * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    if (disc[i + 3] === 255 && b >= r + 12 && b >= g + 4) { bgMask[j] = 1; bg[j * 3] = r; bg[j * 3 + 1] = g; bg[j * 3 + 2] = b; }
  }
  // The wordmark band (letters + ®) has thin anti-aliased strokes that look blue-dominant;
  // take no background samples there: it is inpainted from the plain navy around it.
  for (let y = 66; y <= 152; y++) for (let x = 8; x <= 230; x++) bgMask[y * W + x] = 0;
  // erode the mask by 2px so anti-aliased letter edges are not taken as background
  for (let pass = 0; pass < 2; pass++) { const m = bgMask.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const j = y * W + x; if (m[j] && (!m[j - 1] || !m[j + 1] || !m[j - W] || !m[j + W])) bgMask[j] = 0; } }
  let known = bgMask.slice();
  for (let it = 0; it < 200; it++) {
    let changed = 0; const nk = known.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = y * W + x; if (known[j]) continue;
      let n = 0, a = [0, 0, 0];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (known[k]) { n++; for (let c = 0; c < 3; c++) a[c] += bg[k * 3 + c]; } }
      if (n) { for (let c = 0; c < 3; c++) bg[j * 3 + c] = a[c] / n; nk[j] = 1; changed++; }
    }
    known = nk; if (!changed) break;
  }
  const bgAt = (j) => [bg[j * 3], bg[j * 3 + 1], bg[j * 3 + 2]];
  // 3) un-mix foreground (white or red) from the navy background
  const WHITE = [255, 255, 255], RED = [235, 10, 20];
  const key = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x, i = j * 4, p = [data[i], data[i + 1], data[i + 2]], N = bgAt(j);
    if (disc[i + 3] < 255) continue; // outside disc / ring edge
    let best = null;
    for (const F of [WHITE, RED]) {
      // least-squares alpha for p = a*F + (1-a)*N
      const dF = F.map((v, k) => v - N[k]), dp = p.map((v, k) => v - N[k]);
      const a = Math.max(0, Math.min(1, dF.reduce((s, v, k) => s + v * dp[k], 0) / dF.reduce((s, v) => s + v * v, 0)));
      const err = p.reduce((s, v, k) => s + (v - (a * F[k] + (1 - a) * N[k])) ** 2, 0);
      if (!best || err < best.err) best = { a, err };
    }
    let a = bgMask[j] ? 0 : best.a; if (a < 0.08) a = 0;
    if ((y < 64 && x < 190) || x < 15) a = 0; // gloss highlight edge only, no logo there
    if (a > 0) for (let k = 0; k < 3; k++) key[i + k] = Math.max(0, Math.min(255, Math.round((p[k] - (1 - a) * N[k]) / a)));
    key[i + 3] = Math.round(a * 255);
  }
  const keyed = sharp(key, { raw: { width: W, height: H, channels: 4 } }).png();
  await keyed.clone().toFile(`${out}/wordmark-keyed-full.png`);
  const trimmed = await sharp(await keyed.toBuffer()).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  await sharp(trimmed.data).toFile(`${out}/wordmark-transparent.png`);
  console.log("disc", W, H, "wordmark", trimmed.info.width, trimmed.info.height, "offset", trimmed.info.trimOffsetLeft, trimmed.info.trimOffsetTop);
})();
