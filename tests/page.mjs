// Run with: node tests/page.mjs   Checks the page code on a small stand-in for the browser.
import assert from "node:assert"; import fs from "node:fs"; import "../site/view.js";
const V = NewsView, S = (o) => ({ url: "https://a.com/" + o.title, source: "A", published: "2026-12-24", day: "2026-12-24", gas: true, ai: false, angle: "", topic: "LNG", region: "Europe", importance: 2, why: "Because.", ...o });
const list = [S({ title: "One", rank: 9 }), S({ title: "Two", rank: 8, region: "India" }), S({ title: "Three" }), S({ title: "Four" }), S({ title: "Five" }), S({ title: "Six", region: "India", rank: 0 }), S({ title: "Seven", topic: "Production" }), S({ title: "Chip", gas: false, ai: true }),
  S({ title: "Bad <img src=x onerror=1>", url: "javascript:alert(1)", also: [{ source: "<b>B</b>", url: "https://b.com/1", title: "x" }] })];
const old = S({ title: "Yesterday both", ai: true, day: "2026-12-23" }), all = { kind: "all", region: "", topic: "", q: "" };
const html = V.stories(list, all, [old]);
assert.match(html, /class="lead[^>]*>.*?<h3><a[^>]*>One</); assert.match(html, /Where AI meets gas[\s\S]*Yesterday both/);
assert(!html.includes("<img") && !html.includes("javascript:") && !html.includes("<b>B</b>"), "text from the web stays text");
for (const s of [...list, old]) assert.equal(html.split(`<h3>${s.url.startsWith("https") ? `<a href="${V.esc(s.url)}" target="_blank" rel="noopener noreferrer">` : ""}${V.esc(s.title)}`).length, 2, `${s.title} shows once`);
assert.match(V.stories(list, { ...all, kind: "ai" }), /Chip/); assert.doesNotMatch(V.stories(list, { ...all, region: "India" }), /Seven/); assert.match(V.stories(list, { ...all, q: "zzz" }), /No stories match/);
for (const k of ["both", "gas", "ai"]) for (const s of [...list, old].filter((s) => V.kind(s) === k)) assert(V.stories([...list, old], { ...all, kind: k }).includes(V.esc(s.title)), `${s.title} under ${k}`);
assert.match(html, /<h2>India</);
const ind = V.stories([...list, S({ title: "Shell sells unit to India's Aditya Birla" })], { ...all, india: true });
assert(ind.includes(">Two<") && ind.includes(">Six<") && ind.includes("Aditya Birla") && !ind.includes(">One<"), "the India filter keeps stories in or about India");
assert.match(V.stories([list[0]], { ...all, india: true }), /No stories about India/);

const els = {}, mk = () => ({ innerHTML: "", textContent: "", value: "", hidden: true, disabled: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector() { return (this.b ??= mk()); } });
globalThis.document = { getElementById: (i) => (els[i] ??= mk()), body: { classList: { remove() {} } } };
document.getElementById("kinds").children = ["all", "both", "gas", "ai"].map((k) => ({ ...mk(), dataset: { kind: k } })); document.getElementById("aside").dataset = { kind: "aside" };
let status = null, posted = 0;
globalThis.fetch = async (u, o) => { if (o?.method === "POST") { posted++; assert.equal(o.headers["X-Run"], "1"); return { ok: true }; } if (u === "status") return status ? { ok: true, json: async () => status } : { ok: false, status: 404 }; const p = new URL("../site/" + u, import.meta.url); return fs.existsSync(p) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(p)) } : { ok: false }; };
await import("../site/app.js"); const tick = () => new Promise((r) => setTimeout(r, 60)); await tick();
assert(els.run.hidden, "no run button on a plain web host"); assert.match(els.list.innerHTML, /<section/); console.log(els.status.textContent, "|", els.how.textContent);
els.day.onchange({ target: { value: "week" } }); await tick(); assert.match(els.status.textContent, /stories picked from/); assert.match(els.list.innerHTML, /<section/);
els.home.onclick(); assert.equal(els.home.attrs["aria-pressed"], "true"); assert.match(els.list.innerHTML, /front one/); els.home.onclick();
els.list.onclick({ target: { closest: (q) => q === "[data-topic]" ? { dataset: { topic: "LNG" } } : null } }); assert.equal(els.topic.value, "LNG"); els.topic.onchange({ target: { value: "" } });
els.aside.onclick(); assert.match(els.list.innerHTML, /Left out/); els.kinds.onclick({ target: { closest: () => ({ dataset: { kind: "gas" } }) } }); assert.match(els.list.innerHTML, /<article/);
status = { running: false, text: "Done.", done: 1, total: 1, error: "" }; await els.run.onclick(); await tick(); assert.equal(posted, 1); assert.equal(els.runmsg.textContent, "Done."); assert.equal(els.run.hidden, false);
console.log("Page tests passed."); process.exit(0);
