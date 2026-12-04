// Builds the logo / favicon proposals from the extracted badge pixels (no redrawing).
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
const [inDir, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const INK = "#050507";
const sq = (s, bg) => sharp({ create: { width: s, height: s, channels: 4, background: bg } });
const fit = (buf, s) => sharp(buf).resize(s, s, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" }).png().toBuffer();
// PNG-in-ICO writer (16/32/48)
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let off = head.length; pngs.forEach(({ size, buf }, i) => { const e = 6 + 16 * i; head[e] = size % 256; head[e + 1] = size % 256; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12); off += buf.length; });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}
(async () => {
  const disc = fs.readFileSync(path.join(inDir, "badge-disc.png"));
  const keyedFull = fs.readFileSync(path.join(inDir, "wordmark-keyed-full.png"));
  const word = fs.readFileSync(path.join(inDir, "wordmark-transparent.png"));
  // master squares (native resolution, then each size is resampled from the master)
  const masters = {
    A: disc, // original navy badge, transparent outside the circle
    B: await sq(260, INK).composite([{ input: await sharp(word).resize(224).png().toBuffer(), gravity: "center" }]).png().toBuffer(),
    C: await sq(146, INK).composite([{ input: await sharp(keyedFull).extract({ left: 78, top: 54, width: 146, height: 146 }).png().toBuffer(), left: 0, top: 0 }]).png().toBuffer(),
  };
  for (const [k, m] of Object.entries(masters)) {
    const d = path.join(outDir, k); fs.mkdirSync(d, { recursive: true });
    const sizes = {};
    for (const s of [16, 32, 48, 180, 192, 512]) sizes[s] = await fit(m, s);
    fs.writeFileSync(path.join(d, "favicon.ico"), ico([16, 32, 48].map((s) => ({ size: s, buf: sizes[s] }))));
    fs.writeFileSync(path.join(d, "icon-192.png"), sizes[192]);
    fs.writeFileSync(path.join(d, "icon-512.png"), sizes[512]);
    // apple-touch-icon must be opaque: transparent corners become black on iOS, so flatten on ink
    const apple = k === "A" ? await sq(180, INK).composite([{ input: await fit(m, 160), gravity: "center" }]).png().toBuffer() : sizes[180];
    fs.writeFileSync(path.join(d, "apple-icon.png"), await sharp(apple).flatten({ background: INK }).png().toBuffer());
    for (const s of [16, 32, 48]) fs.writeFileSync(path.join(d, `favicon-${s}.png`), sizes[s]);
  }
  fs.copyFileSync(path.join(inDir, "wordmark-transparent.png"), path.join(outDir, "logo-wordmark-transparent.png"));
  fs.copyFileSync(path.join(inDir, "badge-disc.png"), path.join(outDir, "logo-badge.png"));

  // ---- comparison sheet ----
  const W = 1500, rowH = 270, H = 150 + rowH * 3 + 400;
  const label = (txt, size = 22, color = "#fff", weight = 600) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${size * 1.6}"><text x="0" y="${size * 1.2}" font-family="Segoe UI, Arial" font-size="${size}" font-weight="${weight}" fill="${color}">${txt}</text></svg>`);
  const comps = [{ input: label("NitricX — propuestas de favicon / icono (fuente: insignia de las etiquetas de sabor)", 26), left: 40, top: 30 },
    { input: label("Tamaño real: 16 · 32 · 48 · 180 px   |   Pestaña simulada (oscura / clara)   |   512 px (reescalado ×2,1 desde 239 px)", 17, "#aaa", 400), left: 40, top: 78 }];
  const names = { A: "A · Insignia original (azul, tal como en la etiqueta)", B: "B · Wordmark sobre negro de la web (#050507)", C: "C · Recorte centrado en la X roja" };
  let y = 150;
  for (const k of ["A", "B", "C"]) {
    const d = path.join(outDir, k);
    comps.push({ input: label(names[k], 20), left: 40, top: y });
    let x = 40; const top = y + 50;
    for (const s of [16, 32, 48, 180]) { comps.push({ input: await sharp(path.join(d, s === 180 ? "apple-icon.png" : `favicon-${s}.png`)).png().toBuffer(), left: x, top: top + (180 - s) / 2 }); x += s + 30; }
    // tab mocks
    for (const [bg, fg, tx] of [["#35363a", "#202124", "#e8eaed"], ["#dee1e6", "#ffffff", "#202124"]]) {
      const tab = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="44"><rect width="260" height="44" fill="${bg}"/><path d="M8 44 Q14 44 14 36 L14 12 Q14 6 22 6 L238 6 Q246 6 246 12 L246 36 Q246 44 252 44 Z" fill="${fg}"/><text x="50" y="31" font-family="Segoe UI, Arial" font-size="14" fill="${tx}">NitricX | Natural Performa…</text></svg>`);
      comps.push({ input: await sharp(tab).composite([{ input: await sharp(path.join(d, "favicon-16.png")).png().toBuffer(), left: 26, top: 18 }]).png().toBuffer(), left: x + 10, top: top + 40 });
      x += 280;
    }
    comps.push({ input: await sharp(path.join(d, "icon-512.png")).resize(200).png().toBuffer(), left: W - 240, top: y + 30 });
    y += rowH;
  }
  comps.push({ input: label("Logo completo (wordmark con fondo transparente, 205×145 px nativos) sobre negro y sobre gris", 20), left: 40, top: y + 10 });
  const wbig = await sharp(word).resize(380).png().toBuffer();
  comps.push({ input: await sharp({ create: { width: 460, height: 320, channels: 4, background: INK } }).composite([{ input: wbig, gravity: "center" }]).png().toBuffer(), left: 40, top: y + 55 });
  comps.push({ input: await sharp({ create: { width: 460, height: 320, channels: 4, background: "#9a9a9a" } }).composite([{ input: wbig, gravity: "center" }]).png().toBuffer(), left: 530, top: y + 55 });
  comps.push({ input: await sharp(disc).resize(240).png().toBuffer(), left: 1060, top: y + 65 });
  await sharp({ create: { width: W, height: H, channels: 4, background: "#16171a" } }).composite(comps).jpeg({ quality: 90 }).toFile(path.join(outDir, "favicon-proposals.jpg"));
  console.log("ok");
})();
