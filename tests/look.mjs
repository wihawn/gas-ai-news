// Used by .github/workflows/look.yml. Opens the page in Chrome at several sizes, saves pictures and reports layout faults.
import fs from "node:fs"; import puppeteer from "puppeteer-core";
fs.mkdirSync("shots", { recursive: true });
const b = await puppeteer.launch({ executablePath: process.argv[2], args: ["--no-sandbox"] });
const views = [["desk", 1440, 900, "light"], ["phone", 390, 844, "light"], ["night", 1200, 900, "dark"]];
for (const [name, width, height, scheme] of views) {
  const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERROR", name, e.message)); p.on("requestfailed", (r) => console.log("FAILED", r.url()));
  await p.setViewport({ width, height }); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
  await p.goto("http://localhost:8080/", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 5600));
  const out = await p.evaluate(() => { const w = document.documentElement.clientWidth; return { width: w, scroll: document.documentElement.scrollWidth, height: document.body.scrollHeight, fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family).join(),
    wide: [...document.querySelectorAll("main *,nav *,header h1,header p")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1); }).slice(0, 5).map((e) => e.tagName + "." + e.className),
    cut: [...document.querySelectorAll("button,h1,h2,h3,summary")].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline").slice(0, 5).map((e) => e.textContent.slice(0, 40)) }; });
  console.log("LAYOUT", name, JSON.stringify(out));
  const H = Math.min(out.height, name === "phone" ? 3400 : 3000);
  await p.screenshot({ path: `shots/${name}.webp`, type: "webp", quality: 55, clip: { x: 0, y: 0, width, height: H }, captureBeyondViewport: true });
  if (name === "phone") { await p.click("#aside"); await p.screenshot({ path: `shots/${name}-aside.webp`, type: "webp", quality: 55 }); }
  if (name === "desk") { await p.click("#india"); await p.screenshot({ path: "shots/india.webp", type: "webp", quality: 55 }); }
}
await b.close();
