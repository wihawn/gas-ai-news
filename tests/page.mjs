// Run with: node tests/page.mjs   Checks the page code on a small stand-in for the browser.
import assert from "node:assert"; import fs from "node:fs"; import "../site/view.js";
const els = {}, mk = () => ({ innerHTML: "", textContent: "", value: "", hidden: true, disabled: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
globalThis.document = { getElementById: (i) => (els[i] ??= mk()) };
document.getElementById("kinds").children = ["all", "both", "gas", "ai", "aside"].map((k) => ({ ...mk(), dataset: { kind: k }, firstChild: mk() }));
let status = null, posted = 0;
globalThis.fetch = async (u, o) => { if (o?.method === "POST") { posted++; assert.equal(o.headers["X-Run"], "1"); return { ok: true }; } if (u === "status") return status ? { ok: true, json: async () => status } : { ok: false, status: 404 }; const p = new URL("../site/" + u, import.meta.url); return fs.existsSync(p) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(p)) } : { ok: false }; };
await import("../site/app.js"); const tick = () => new Promise((r) => setTimeout(r, 40)); await tick();
assert(els.run.hidden, "no run button on a plain web host"); assert.match(els.list.innerHTML, /<section>/); console.log(els.status.textContent);
els.kinds.onclick({ target: { closest: () => ({ dataset: { kind: "aside" } }) } }); assert.match(els.list.innerHTML, /Set aside/);
status = { running: false, text: "Done.", done: 1, total: 1, error: "" }; await els.run.onclick(); await tick(); assert.equal(posted, 1); assert.equal(els.runmsg.textContent, "Done."); assert.equal(els.run.hidden, false);
console.log("Page tests passed.");
