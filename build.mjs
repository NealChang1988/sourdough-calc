import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { crc32, deflateSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pages, staticRedirects, toolCount } from "./src/catalog.mjs";
import { LANGS } from "./src/i18n.mjs";
import {
  pagePath,
  renderLegal,
  renderNotFound,
  renderPage,
  renderRobots,
  renderRoot,
  renderSitemap,
} from "./src/render.mjs";
import { SITE_URL } from "./site.config.mjs";
import { renderHeadersFile } from "./src/headers.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));

async function writeText(file, contents) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, contents);
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([length, body, crc]);
}

export function renderIcon(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const bg = [141, 59, 29, 255];
  const loaf = [246, 241, 232, 255];
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;
      const inLoaf = ny > 0.34 && ny < 0.72 && ((nx - 0.5) ** 2) / 0.16 + ((ny - 0.62) ** 2) / 0.08 < 1;
      const pixel = inLoaf ? loaf : bg;
      const index = row + 1 + x * 4;
      raw[index] = pixel[0];
      raw[index + 1] = pixel[1];
      raw[index + 2] = pixel[2];
      raw[index + 3] = pixel[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function renderManifest() {
  return `${JSON.stringify({
    name: "DoughCalc",
    short_name: "DoughCalc",
    start_url: "/en/",
    scope: "/",
    display: "standalone",
    background_color: "#f3eee6",
    theme_color: "#8d3b1d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  }, null, 2)}\n`;
}

export function renderRedirects() {
  const lines = staticRedirects().map((rule) => `${rule.from} ${rule.to} ${rule.status}`);
  return `${lines.join("\n")}\n`;
}

export async function writeSite(distDir) {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  const assets = path.join(distDir, "assets");
  await mkdir(assets, { recursive: true });
  await writeFile(path.join(assets, "site.css"), await readFile(path.join(root, "src", "site.css")));
  await writeFile(path.join(assets, "calc.js"), await readFile(path.join(root, "src", "calc.js")));
  await writeFile(path.join(assets, "prefs.js"), await readFile(path.join(root, "src", "prefs.js")));
  await writeFile(path.join(assets, "analytics.js"), await readFile(path.join(root, "src", "analytics.js")));
  await writeFile(path.join(assets, "pdf-boot.js"), await readFile(path.join(root, "src", "pdf-boot.js")));
  await writeFile(path.join(assets, "units.mjs"), await readFile(path.join(root, "src", "units.mjs")));
  await writeFile(path.join(assets, "ball-weight.js"), await readFile(path.join(root, "src", "ball-weight.js")));
  await writeFile(path.join(assets, "ball-weight.mjs"), await readFile(path.join(root, "src", "ball-weight.mjs")));
  for (const name of [
    "country-sourdough.webp",
    "neapolitan-pizza.webp",
    "bagel.webp",
    "pain-de-mie.webp",
    "baguette.webp",
    "focaccia.webp",
    "ciabatta.webp",
    "brioche.webp",
    "rye-loaf.webp",
    "pita.webp",
    "dinner-rolls.webp",
    "whole-wheat-loaf.webp",
    "english-muffins.webp",
    "cinnamon-rolls.webp",
    "hamburger-buns.webp",
    "croissant.webp",
    "no-knead.webp",
    "challah.webp",
    "soft-pretzels.webp",
    "naan.webp",
    "multigrain-loaf.webp",
    "sourdough-bagels.webp",
    "new-york-pizza.webp",
    "skillet-bread.webp",
    "garlic-knots.webp",
    "calzone.webp",
    "kaiser-rolls.webp",
    "breadsticks.webp",
    "roman-pan-pizza.webp",
    "lavash.webp",
    "rye-sourdough.webp",
    "sicilian-pizza.webp",
    "bialy.webp",
    "hoagie-rolls.webp",
    "pane-toscano.webp",
    "spelt-sourdough.webp",
    "sandwich-loaf.webp",
    "hot-dog-buns.webp",
    "pullman-loaf.webp",
    "sourdough-focaccia.webp",
    "whole-wheat-sourdough.webp",
    "overnight-white.webp",
    "soft-rolls.webp",
    "sourdough-sandwich.webp",
    "sourdough-baguette.webp",
    "seeded-sourdough.webp",
    "high-hydration-sourdough.webp",
    "olive-sourdough.webp",
    "miche.webp",
    "sourdough-ciabatta.webp",
    "poolish-baguette.webp",
    "low-hydration-sourdough.webp",
    "pain-de-campagne.webp",
    "sourdough-rolls.webp",
    "sourdough-pizza.webp",
    "hard-rolls.webp",
    "thin-crust-pizza.webp",
    "same-day-pizza.webp",
    "cold-ferment-pizza.webp",
    "sourdough-pita.webp",
    "batard.webp",
    "ficelle.webp",
    "schiacciata.webp",
    "pane-pugliese.webp",
    "filone.webp",
    "spelt-loaf.webp",
    "sourdough-pizza-dough.webp",
  ]) {
    await writeFile(path.join(assets, name), await readFile(path.join(root, "src", name)));
  }
  await writeFile(path.join(assets, "formula.mjs"), await readFile(path.join(root, "src", "formula.mjs")));
  await writeFile(path.join(assets, "cups.mjs"), await readFile(path.join(root, "src", "cups.mjs")));
  await writeFile(path.join(assets, "cups-copy.mjs"), await readFile(path.join(root, "src", "cups-copy.mjs")));
  await writeFile(path.join(assets, "cups.js"), await readFile(path.join(root, "src", "cups.js")));
  await writeFile(path.join(assets, "butter.js"), await readFile(path.join(root, "src", "butter.js")));
  await writeFile(path.join(assets, "butter-copy.mjs"), await readFile(path.join(root, "src", "butter-copy.mjs")));
  await writeFile(path.join(assets, "spoons.js"), await readFile(path.join(root, "src", "spoons.js")));
  await writeFile(path.join(assets, "spoons.mjs"), await readFile(path.join(root, "src", "spoons.mjs")));
  await writeFile(path.join(assets, "spoons-copy.mjs"), await readFile(path.join(root, "src", "spoons-copy.mjs")));
  await writeFile(path.join(assets, "feed.js"), await readFile(path.join(root, "src", "feed.js")));
  await writeFile(path.join(assets, "feed.mjs"), await readFile(path.join(root, "src", "feed.mjs")));
  await writeFile(path.join(assets, "feed-copy.mjs"), await readFile(path.join(root, "src", "feed-copy.mjs")));
  await writeFile(path.join(assets, "sugar.js"), await readFile(path.join(root, "src", "sugar.js")));
  await writeFile(path.join(assets, "sugar.mjs"), await readFile(path.join(root, "src", "sugar.mjs")));
  await writeFile(path.join(assets, "sugar-copy.mjs"), await readFile(path.join(root, "src", "sugar-copy.mjs")));
  await writeFile(path.join(assets, "flour.js"), await readFile(path.join(root, "src", "flour.js")));
  await writeFile(path.join(assets, "flour.mjs"), await readFile(path.join(root, "src", "flour.mjs")));
  await writeFile(path.join(assets, "flour-copy.mjs"), await readFile(path.join(root, "src", "flour-copy.mjs")));
  await writeFile(path.join(assets, "oven.js"), await readFile(path.join(root, "src", "oven.js")));
  await writeFile(path.join(assets, "oven.mjs"), await readFile(path.join(root, "src", "oven.mjs")));
  await writeFile(path.join(assets, "oven-copy.mjs"), await readFile(path.join(root, "src", "oven-copy.mjs")));
  await writeFile(path.join(assets, "scale.js"), await readFile(path.join(root, "src", "scale.js")));
  await writeFile(path.join(assets, "scale.mjs"), await readFile(path.join(root, "src", "scale.mjs")));
  await writeFile(path.join(assets, "scale-copy.mjs"), await readFile(path.join(root, "src", "scale-copy.mjs")));
  await writeFile(path.join(assets, "pdf-doc.js"), await readFile(path.join(root, "src", "pdf-doc.js")));
  await mkdir(path.join(assets, "vendor"), { recursive: true });
  await writeFile(
    path.join(assets, "vendor", "pdf-lib.esm.min.js"),
    await readFile(path.join(root, "src", "vendor", "pdf-lib.esm.min.js")),
  );
  await writeFile(
    path.join(assets, "vendor", "fontkit.esm.min.js"),
    await readFile(path.join(root, "src", "vendor", "fontkit.esm.min.js")),
  );
  await mkdir(path.join(assets, "fonts"), { recursive: true });
  await writeFile(
    path.join(assets, "fonts", "noto-sans-sc-subset.ttf"),
    await readFile(path.join(root, "src", "fonts", "noto-sans-sc-subset.ttf")),
  );
  await writeFile(
    path.join(assets, "fonts", "noto-sans-tc-subset.ttf"),
    await readFile(path.join(root, "src", "fonts", "noto-sans-tc-subset.ttf")),
  );
  await writeFile(path.join(distDir, "favicon.svg"), await readFile(path.join(root, "src", "favicon.svg")));
  await writeFile(path.join(distDir, "og.png"), await readFile(path.join(root, "src", "og.png")));
  await writeFile(path.join(distDir, "favicon.ico"), await readFile(path.join(root, "src", "favicon.ico")));
  await writeText(path.join(distDir, "index.html"), renderRoot());
  await writeText(path.join(distDir, "privacy", "index.html"), renderLegal("privacy"));
  await writeText(path.join(distDir, "about", "index.html"), renderLegal("about"));
  await writeText(path.join(distDir, "manifest.webmanifest"), renderManifest());
  await writeFile(path.join(distDir, "icon-192.png"), renderIcon(192));
  await writeFile(path.join(distDir, "icon-512.png"), renderIcon(512));
  await writeFile(path.join(distDir, "apple-touch-icon.png"), renderIcon(180));
  await writeText(path.join(distDir, "404.html"), renderNotFound());
  await writeText(path.join(distDir, "robots.txt"), renderRobots());
  await writeText(path.join(distDir, "sitemap.xml"), renderSitemap());
  await writeText(path.join(distDir, "_redirects"), renderRedirects());
  await writeText(path.join(distDir, "_headers"), renderHeadersFile());
  for (const page of pages) {
    for (const lang of LANGS) {
      const pathname = pagePath(lang, page.slug[lang]);
      await writeText(path.join(distDir, pathname, "index.html"), renderPage(page, lang));
    }
  }
  return { pages: pages.length, tools: toolCount(), languages: LANGS.length };
}

async function main() {
  const distDir = path.resolve(root, "dist");
  const stats = await writeSite(distDir);
  const robots = await readFile(path.join(distDir, "robots.txt"), "utf8");
  const sample = await readFile(
    path.join(distDir, "en", "70-hydration-sourdough-calculator", "index.html"),
    "utf8",
  );
  const sitemap = await readFile(path.join(distDir, "sitemap.xml"), "utf8");
  if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) {
    throw new Error("robots.txt is missing the sitemap URL");
  }
  if (!sample.includes(`${SITE_URL}/en/70-hydration-sourdough-calculator/`)) {
    throw new Error("sample page is missing its canonical URL");
  }
  const urlCount = sitemap.split("<loc>").length - 1;
  if (urlCount !== stats.pages * stats.languages + 2) {
    throw new Error(`sitemap has ${urlCount} urls, expected ${stats.pages * stats.languages + 2}`);
  }
  console.log(
    `Wrote ${stats.pages} pages x ${stats.languages} languages (${stats.tools} long-tail pages per language) to ${distDir}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
