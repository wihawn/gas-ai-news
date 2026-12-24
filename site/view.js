// Turns stories into HTML. Every value from the web goes through esc() before it is shown.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safe = (u) => (/^https:\/\//.test(u || "") ? esc(u) : "");
  const niceDay = (d, o = { weekday: "long", day: "numeric", month: "long" }) => d ? new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : "";
  const kind = (s) => (s.gas && s.ai ? "both" : s.gas ? "gas" : "ai");
  const NAMES = { both: "AI meets gas", gas: "Gas", ai: "AI and power" };
  const rank = (s) => s.rank ?? s.importance * 2 + (s.gas && s.ai ? 3 : 0) - (s.gas ? 0 : 2);
  const order = (a, b) => rank(b) - rank(a) || (b.published || "").localeCompare(a.published || "") || a.title.localeCompare(b.title);
  const same = (a, b) => (a || "").toLowerCase().replace(/[^a-z0-9]/g, "") === (b || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  let n = 0;                                                       // the place of each block in the opening animation

  function filter(list, f) {
    const q = (f.q || "").trim().toLowerCase();
    return list.filter((s) => (f.kind === "all" || kind(s) === f.kind) && (!f.region || s.region === f.region) && (!f.topic || s.topic === f.topic) &&
      (!q || [s.title, s.source, s.why, s.topic, s.region].join(" ").toLowerCase().includes(q)));
  }
  const link = (s, text = s.title) => safe(s.url) ? `<a href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text);
  const short = (d) => niceDay(d, { day: "numeric", month: "short" });

  function meta(s, o = {}) {
    const parts = [`<span><b>${esc(s.source)}</b></span>`, s.published ? `<span>${short(s.published)}</span>` : "", o.place === false ? "" : `<span>${esc(s.region)}</span>`,
      s.angle ? `<span>${esc(s.angle)}</span>` : "", s.effect ? `<span class="fx">Effect: ${esc(s.effect)}</span>` : ""];
    const also = (s.also || []).slice(0, 4).map((a) => link(a, a.source)).join(", ");
    return `<p class="meta"><i class="dot" title="${NAMES[kind(s)]}"></i>${parts.join("")}</p>${also ? `<p class="meta">More on this: ${also}</p>` : ""}`;
  }
  const inside = (s, o) => `<h3>${link(s)}</h3>${s.why && !same(s.why, s.title) ? `<p class="why">${esc(s.why)}</p>` : ""}${meta(s, o)}`;
  const item = (s, o) => `<li class="${kind(s)}">${inside(s, o)}</li>`;
  function box(title, list, cls = "", o = {}) {
    if (!list.length) return "";
    const cut = list.length > (o.max ?? 5) + 1 ? o.max ?? 5 : list.length, li = (l) => `<ul>${l.map((s) => item(s, o)).join("")}</ul>`;
    return `<section class="box rise ${cls}" style="--n:${n++}"><h2>${esc(title)} <small>${list.length}</small></h2>${li(list.slice(0, cut))}${cut < list.length ? `<details class="more"><summary>${list.length - cut} more</summary>${li(list.slice(cut))}</details>` : ""}</section>`;
  }

  // week: the AI and gas stories of the last seven days, because most days have only one or two
  function stories(list, f, week = []) {
    const l = filter(list, f).sort(order); n = 0;
    if (!l.length) return `<p class="empty">No stories match. Clear the search or pick another label.</p>`;
    const plain = f.kind === "all" && !f.region && !f.topic && !f.q, both = l.filter((s) => kind(s) === "both");
    let html = "", rest = l;
    if (plain) {
      const top = l.filter((s) => s.gas).slice(0, 7), used = new Set(top.map((s) => s.url)), old = week.filter((s) => !used.has(s.url)).sort((a, b) => b.day.localeCompare(a.day) || order(a, b)), few = old.slice(0, 5);
      for (const s of old) used.add(s.url);
      const india = l.filter((s) => s.gas && s.region === "India" && !used.has(s.url));
      for (const s of india) used.add(s.url);
      if (top.length) html += `<div class="front${old.length ? "" : " one"}"><div><article class="lead rise ${kind(top[0])}" style="--n:${n++}">${inside(top[0])}</article>${top.length > 1 ? `<ul class="next rise" style="--n:${n++}">${top.slice(1).map((s) => item(s)).join("")}</ul>` : ""}${box("India", india, "india", { place: false, max: 8 })}</div>${old.length ? `<aside class="week rise" style="--n:${n++}"><h2>Where AI meets gas</h2><p>What AI is doing to the industry, from the last seven days.</p><ul>${few.map((s) => item(s)).join("")}</ul>${old.length > few.length ? `<button class="all" data-all="both">See all ${old.length}</button>` : ""}</aside>` : ""}</div>`;
      rest = l.filter((s) => !used.has(s.url));
    }
    const india = rest.filter((s) => s.gas && s.region === "India"), gas = rest.filter((s) => s.gas && !india.includes(s) && (plain || kind(s) === "gas"));
    const topics = [...new Set(gas.map((s) => s.topic))].map((t) => [t, gas.filter((s) => s.topic === t)]).sort((a, b) => b[1].length - a[1].length);
    html += `<div class="boxes">${plain ? "" : box("Where AI meets gas", both.filter((s) => !india.includes(s)), "", { max: 99 })}${box("India", india, "india", { place: false })}${topics.map(([t, x]) => box(t, x)).join("")}${box("AI and power", rest.filter((s) => kind(s) === "ai"), "dim")}</div>`;
    return html;
  }
  function aside(list, f) {
    const q = (f.q || "").trim().toLowerCase(), l = (list || []).filter((s) => !q || [s.title, s.source, s.why].join(" ").toLowerCase().includes(q)), groups = new Map();
    for (const s of l) { const g = /^(Already|Same)/.test(s.why) ? "Repeats of a story already shown" : s.why; groups.set(g, [...(groups.get(g) || []), s]); }
    return `<section class="asides"><h2>Set aside</h2><p>${l.length} stories were read and left out. If a good one is in here, the instructions need a change.</p>${[...groups].sort((a, b) => b[1].length - a[1].length).map(([g, x]) =>
      `<details${q || x.length < 9 ? " open" : ""}><summary>${esc(g)} (${x.length})</summary><ul>${x.map((s) => `<li>${link(s)}<p class="meta"><span>${esc(s.source)}</span>${s.published ? `<span>${short(s.published)}</span>` : ""}</p></li>`).join("")}</ul></details>`).join("")}</section>`;
  }
  const counts = (list) => ({ all: list.length, both: list.filter((s) => kind(s) === "both").length, gas: list.filter((s) => kind(s) === "gas").length, ai: list.filter((s) => kind(s) === "ai").length });
  // one match for every story read: lit ones were kept
  const sticks = (list, out) => [...["both", "gas", "ai"].flatMap((k) => list.filter((s) => kind(s) === k).map(() => k)), ...Array(out).fill("out")].slice(0, 420).map((k, i) => `<i class="${k}" style="--i:${Math.min(i, 160)}"></i>`).join("");

  globalThis.NewsView = { esc, niceDay, kind, filter, stories, aside, counts, sticks };
})();
