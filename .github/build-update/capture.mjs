// Takes pictures of the current build. Runs in GitHub Actions on a fresh copy, so only demo data can appear.
// Usage: node capture.mjs <recipe.json> <output folder>
// Recipe: { build?, start? | static?, url, env?, shots: [{ name, path?, phone?, click?: [selectors], wait? }] }
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".wasm": "application/wasm", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".mp4": "video/mp4", ".mp3": "audio/mpeg" };

export function detect(root) {
  const has = (f) => fs.existsSync(path.join(root, f));
  const shots = [{ name: "desktop" }, { name: "phone", phone: true }];
  if (has("package.json")) {
    const p = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    const install = has("package-lock.json") ? "npm ci --no-audit --no-fund" : "npm install --no-audit --no-fund";
    if ({ ...p.dependencies, ...p.devDependencies }.vite) return { build: `${install} && npx vite build --outDir .capture-site --emptyOutDir`, static: ".capture-site", shots };
  }
  return has("index.html") ? { static: ".", shots } : null;
}

function serve(root) {
  const base = fs.realpathSync(root);
  const server = http.createServer((req, res) => {
    const file = path.join(base, decodeURIComponent(new URL(req.url, "http://x").pathname));
    const pick = [file, path.join(file, "index.html"), `${file}.html`].find((f) => f.startsWith(base) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!pick) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(pick).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(pick).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, stop: () => server.close() })));
}

async function waitFor(url, ms = 90000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 500))) {
    try { if ((await fetch(url)).status < 500) return; } catch { /* still starting */ }
  }
  throw new Error("The app did not start in time.");
}

export async function capture(recipe, out, { root = process.cwd(), chromium } = {}) {
  fs.mkdirSync(out, { recursive: true });
  const env = { ...process.env, ...recipe.env };
  if (recipe.build) execSync(recipe.build, { cwd: root, env, stdio: "inherit", timeout: 10 * 60000 });
  let site, child;
  if (recipe.start) {
    child = spawn("bash", ["-c", recipe.start], { cwd: root, env, stdio: "inherit", detached: true });
    site = { url: recipe.url, stop: () => { try { process.kill(-child.pid, "SIGTERM"); } catch { /* already gone */ } } };
  } else site = await serve(path.join(root, recipe.static));
  const saved = [];
  try {
    await waitFor(site.url);
    const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
    try {
      for (const shot of recipe.shots) {
        const ctx = await browser.newContext(shot.phone
          ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
          : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        try {
          await page.goto(new URL(shot.path || "/", site.url).href, { waitUntil: "load", timeout: 45000 });
          await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
          for (const sel of shot.click || []) { await page.locator(sel).first().click({ timeout: 30000 }); await page.waitForTimeout(1500); }
          await page.waitForTimeout(shot.wait ?? 2000);
          const file = path.join(out, `${shot.name}.jpg`);
          await page.screenshot({ path: file, type: "jpeg", quality: 85 });
          saved.push(file);
        } catch (err) { console.log(`Skipped picture "${shot.name}": ${err.message.split("\n")[0]}`); }
        await ctx.close();
      }
    } finally { await browser.close(); }
  } finally { site.stop(); }
  return saved;
}

if (process.argv[2]) {
  const given = fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : null;
  const recipe = given || detect(process.cwd());
  if (!recipe) { console.log("No web page to picture in this project."); process.exit(0); }
  const { chromium } = createRequire(`${process.env.PLAYWRIGHT_DIR || process.cwd()}/`)("playwright-core");
  console.log("Pictures:", (await capture(recipe, path.resolve(process.argv[3]), { chromium })).map((f) => path.basename(f)).join(", ") || "none");
  process.exit(0);
}
