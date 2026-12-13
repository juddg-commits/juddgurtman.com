// Link-preview images: one 1200x630 PNG per page in public/og/<slug>.png.
// Each card shows the page's <Base title> and the first sentence of its <Base description>,
// so a new page only needs a rerun: `node scripts/og.mjs` (see README).
// Rendering uses Playwright and the Chrome installed on this Mac; neither is a site dependency.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = join(root, "src/pages");
const outDir = join(root, "public/og");

// Case studies listed in src/data/projects.ts whose page isn't in this checkout yet.
// The card's title and summary stand in until the page exists; then its <Base> wins.
const PENDING = [{ path: "/work/code-fixer/", card: "Code fixer" }];

// "/" -> "home", "/work/coach/" -> "work-coach". Base.astro uses the same rule.
export const slugFor = (path) => path.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";

const firstSentence = (s) => s.split(/(?<=[.!?])\s+(?=[A-Z])/)[0].trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".astro") ? [p] : [];
  });
}

function pages() {
  const found = [];
  for (const file of walk(pagesDir)) {
    const rel = relative(pagesDir, file).replace(/\.astro$/, "");
    if (rel.includes("[") || rel === "404") continue;
    const src = readFileSync(file, "utf8");
    const tag = src.match(/<Base\s((?:[^>"]|"[^"]*")*)>/);
    const attr = (name) => tag?.[1].match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const title = attr("title"), description = attr("description");
    if (!title || !description) { console.warn(`skip ${rel}: no literal <Base title/description>`); continue; }
    const path = "/" + rel.replace(/(^|\/)index$/, "").replace(/(.)$/, "$1/");
    found.push({ path, title, subtitle: firstSentence(description) });
  }
  const projects = readFileSync(join(root, "src/data/projects.ts"), "utf8");
  for (const { path, card } of PENDING) {
    if (found.some((p) => p.path === path)) continue;
    const m = projects.match(new RegExp(`title: "${card}",[\\s\\S]*?summary:\\s*"([^"]*)"`));
    if (!m) { console.warn(`skip ${path}: no "${card}" card in projects.ts`); continue; }
    found.push({ path, title: card, subtitle: firstSentence(m[1]) });
  }
  return found.sort((a, b) => a.path.localeCompare(b.path));
}

async function loadPlaywright() {
  try { return await import("playwright"); } catch {}
  const cache = join(homedir(), ".npm/_npx");
  for (const dir of existsSync(cache) ? readdirSync(cache) : []) {
    const entry = join(cache, dir, "node_modules/playwright/index.mjs");
    if (existsSync(entry)) return import(pathToFileURL(entry).href);
  }
  throw new Error("Playwright not found. Run `npx playwright --version` once, then rerun this script.");
}

const dataUrl = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const font = (pkg, weight) =>
  dataUrl(join(root, `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`), "font/woff2");

const css = `
@font-face { font-family: Plex; font-weight: 400; src: url(${font("ibm-plex-sans", 400)}); }
@font-face { font-family: Plex; font-weight: 600; src: url(${font("ibm-plex-sans", 600)}); }
@font-face { font-family: PlexMono; font-weight: 500; src: url(${font("ibm-plex-mono", 500)}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #0e1113; color: #c5ccd3; font-family: Plex; -webkit-font-smoothing: antialiased; }
.card { position: relative; height: 100%; padding: 72px 80px 64px; display: flex; flex-direction: column; border-top: 8px solid #4cc79a; }
.eyebrow { font-family: PlexMono; font-weight: 500; font-size: 24px; letter-spacing: 0.06em; text-transform: uppercase; color: #8d96a0; }
.main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 24px; max-width: 1040px; }
.with-photo .main { max-width: 720px; }
h1 { color: #eef1f3; font-weight: 600; font-size: 80px; line-height: 1.05; letter-spacing: -0.025em; text-wrap: balance; }
h1.long { font-size: 64px; }
p { font-size: 32px; line-height: 1.35; text-wrap: pretty; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.foot { display: flex; justify-content: space-between; align-items: center; border-top: 2px solid #262c31; padding-top: 24px;
        font-family: PlexMono; font-weight: 500; font-size: 26px; color: #4cc79a; }
.photo { position: absolute; right: 80px; top: 150px; width: 260px; height: 260px; border-radius: 50%; object-fit: cover; border: 2px solid #262c31; }
`;

function html({ path, title, subtitle }) {
  const home = path === "/";
  const eyebrow = home ? "Information Analysis · University of Michigan" : path.startsWith("/work/") && path !== "/work/" ? "Judd Gurtman · Case study" : "Judd Gurtman";
  const photo = home ? `<img class="photo" src="${dataUrl(join(root, "public/images/judd.jpg"), "image/jpeg")}" alt="">` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="card${home ? " with-photo" : ""}">
  <div class="eyebrow">${esc(eyebrow)}</div>
  <div class="main"><h1${title.length > 24 ? ' class="long"' : ""}>${esc(title)}</h1><p>${esc(subtitle)}</p></div>
  ${photo}
  <div class="foot"><span>juddgurtman.com</span><span>${esc(path === "/" ? "" : path)}</span></div>
</div></body></html>`;
}

// Shrink each PNG with sharp when it's installed (Astro brings it in); otherwise keep Chrome's PNG.
const sharp = await import("sharp").then((m) => m.default, () => null);
const shrink = async (png) => {
  if (!sharp) return png;
  const small = await sharp(png).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toBuffer();
  return small.length < png.length ? small : png;
};

const list = pages();
const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
mkdirSync(outDir, { recursive: true });
for (const p of list) {
  await page.setContent(html(p), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const png = await shrink(await page.screenshot({ type: "png" }));
  const file = join(outDir, `${slugFor(p.path)}.png`);
  writeFileSync(file, png);
  console.log(`${relative(root, file)}  ${(png.length / 1024).toFixed(0)} KB  ${p.title} | ${p.subtitle}`);
}
await browser.close();
