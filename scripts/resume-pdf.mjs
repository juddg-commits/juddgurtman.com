// The resume PDF: prints /resume/ from the built site to public/judd-gurtman-resume.pdf.
//   npm run build && node scripts/resume-pdf.mjs && npm run build     (the last build copies the PDF into dist)
// It stops with an error if the resume runs past one Letter page or a link would point at this machine.
// Another page built the same way can be printed with: node scripts/resume-pdf.mjs <page.html> <out.pdf>
// Rendering uses Playwright and the Chrome installed on this Mac, like og.mjs; neither is a site dependency.
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const [pageFile, outFile] = process.argv.slice(2);
const source = pageFile ? resolve(pageFile) : join(dist, "resume/index.html");
const out = outFile ? resolve(outFile) : join(root, "public/judd-gurtman-resume.pdf");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };

async function loadPlaywright() {
  try { return await import("playwright"); } catch {}
  const cache = join(homedir(), ".npm/_npx");
  for (const dir of existsSync(cache) ? readdirSync(cache) : []) {
    const entry = join(cache, dir, "node_modules/playwright/index.mjs");
    if (existsSync(entry)) return import(pathToFileURL(entry).href);
  }
  throw new Error("Playwright isn't installed: run `npx playwright --version` once.");
}

// The built page needs its stylesheet and fonts, so it is served from dist rather than opened from disk.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path === "/__resume" ? source : join(dist, path);
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 987 } });   // Letter minus the side margins, at 96 dpi
  await page.goto(`http://127.0.0.1:${server.address().port}/__resume`, { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print", colorScheme: "light" });
  await page.evaluate(() => { document.title = "Judd Gurtman Resume"; return document.fonts.ready; });
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
  const text = pdf.toString("latin1");
  const pages = (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  const links = [...text.matchAll(/\/URI\s*\((.*?)\)/g)].map((m) => m[1]);
  if (pages !== 1) throw new Error(`the resume prints to ${pages} pages`);
  const local = links.filter((l) => /127\.0\.0\.1|localhost/.test(l));
  if (local.length) throw new Error(`links point at this machine: ${local.join(", ")}`);
  writeFileSync(out, pdf);
  console.log(`${out}: 1 page, ${links.length} links, ${pdf.length} bytes`);
} finally {
  await browser.close();
  server.close();
}
