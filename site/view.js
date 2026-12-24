// Turns stories into HTML. Every value from the web goes through esc() before it is shown.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safe = (u) => (/^https:\/\//.test(u || "") ? esc(u) : "");
  const niceDay = (d, o = { weekday: "long", day: "numeric", month: "long" }) => d ? new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : "";
  const kind = (s) => (s.gas && s.ai ? "both" : s.gas ? "gas" : "ai");
  const rank = (s) => s.rank ?? s.importance * 2 + (s.gas && s.ai ? 3 : 0) - (s.gas ? 0 : 2);
  const order = (a, b) => rank(b) - rank(a) || (b.published || "").localeCompare(a.published || "") || a.title.localeCompare(b.title);
  const same = (a, b) => (a || "").toLowerCase().replace(/[^a-z0-9]/g, "") === (b || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const paper = (x) => String(x ?? "").split(",")[0];              // "BusinessLine, companies" is one paper's section
  let n = 0;                                                       // the place of each block in the opening animation

  const india = (s) => s.region === "India" || /\b(India|Indian|India’s|India's)\b/.test(s.title);
  function filter(list, f) {
    const q = (f.q || "").trim().toLowerCase();
    return list.filter((s) => (f.kind === "all" || kind(s) === f.kind) && (!f.india || india(s)) && (!f.region || s.region === f.region) && (!f.topic || s.topic === f.topic) &&
      (!q || [s.title, s.source, s.why, s.topic, s.region].join(" ").toLowerCase().includes(q)));
  }
  const link = (s, text = s.title) => safe(s.url) ? `<a href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text);
  const short = (d) => niceDay(d, { day: "numeric", month: "short" });

  // Source and date, then what AI changes where the story is about both. Notes show only on the stories at the top.
  function meta(s, o = {}) {
    const also = o.note === false ? "" : (s.also || []).slice(0, 3).map((a) => link(a, paper(a.source))).join(", ");
    return `<p class="meta">${esc(paper(s.source))}${s.published ? `, ${short(s.published)}` : ""}${s.effect ? ` <span class="fx">${esc(s.effect[0].toUpperCase() + s.effect.slice(1))}</span>` : ""}${also ? `<br>More on this: ${also}` : ""}</p>`;
  }
  const inside = (s, o = {}) => `<h3>${link(s)}</h3>${o.note !== false && s.why && !same(s.why, s.title) ? `<p class="why">${esc(s.why)}</p>` : ""}${meta(s, o)}`;
  const item = (s, o) => `<li class="${kind(s)}">${inside(s, o)}</li>`;
  function box(title, list, o = {}) {
    if (!list.length) return "";
    const max = o.max ?? 5, cut = list.length > max + 1 ? max : list.length, li = (l) => `<ul>${l.map((s) => item(s, o)).join("")}</ul>`;
    return `<section class="box rise" style="--n:${n++}"><h2>${esc(title)}<small>${list.length}</small></h2>${li(list.slice(0, cut))}${cut < list.length ? `<details><summary>${list.length - cut} more</summary>${li(list.slice(cut))}</details>` : ""}</section>`;
  }
  const byTopic = (list, o) => [...new Set(list.map((s) => s.topic))].map((t) => [t, list.filter((s) => s.topic === t)]).sort((a, b) => b[1].length - a[1].length).map(([t, x]) => box(t, x, o)).join("");

  // week: the AI and gas stories of the last seven days, because most days have only one or two
  function stories(list, f, week = []) {
    const l = filter(list, f).sort(order); n = 0;
    if (!l.length) return `<p class="empty">${f.india && !f.q ? "No stories about India here. Try All, or another day." : "No stories match. Clear the search or pick another label."}</p>`;
    const plain = f.kind === "all" && !f.india && !f.region && !f.topic && !f.q;
    if (!plain) {                                                  // a filtered view: the best few with notes, then the rest as a list
      const top = l.slice(0, 7), rest = l.slice(7);
      return `<div class="front one"><div><article class="lead rise ${kind(top[0])}" style="--n:${n++}">${inside(top[0])}</article>${top.length > 1 ? `<ul class="next rise" style="--n:${n++}">${top.slice(1).map((s) => item(s)).join("")}</ul>` : ""}</div></div>${rest.length ? `<div class="boxes">${byTopic(rest, { note: false, max: 20 })}</div>` : ""}`;
    }
    const gas = l.filter((s) => s.gas), top = (gas.length ? gas : l).slice(0, 7), used = new Set(top.map((s) => s.url));
    const both = week.filter((s) => !used.has(s.url)).sort((a, b) => b.day.localeCompare(a.day) || order(a, b)), few = both.slice(0, 4);
    for (const s of both) used.add(s.url);
    const rest = l.filter((s) => !used.has(s.url)), home = rest.filter((s) => s.gas && india(s));
    return `<div class="front${few.length ? "" : " one"}"><div><article class="lead rise ${kind(top[0])}" style="--n:${n++}">${inside(top[0])}</article>${top.length > 1 ? `<ul class="next rise" style="--n:${n++}">${top.slice(1).map((s) => item(s)).join("")}</ul>` : ""}</div>${few.length ? `<aside class="week rise" style="--n:${n++}"><h2>Where AI meets gas</h2><ul>${few.map((s) => item(s)).join("")}</ul>${both.length > few.length ? `<button class="all" data-all="both">All ${week.length} from the last seven days</button>` : ""}</aside>` : ""}</div>
<div class="boxes">${box("India", home, { note: false })}${byTopic(rest.filter((s) => s.gas && !home.includes(s)), { note: false })}${box("AI and power", rest.filter((s) => !s.gas), { note: false })}</div>`;
  }
  function aside(list, f) {
    const q = (f.q || "").trim().toLowerCase(), l = (list || []).filter((s) => !q || [s.title, s.source, s.why].join(" ").toLowerCase().includes(q)), groups = new Map();
    for (const s of l) { const g = /^(Already|Same)/.test(s.why) ? "Repeats of a story already shown" : s.why; groups.set(g, [...(groups.get(g) || []), s]); }
    return `<section class="asides"><h2>Left out</h2><p>${l.length} stories that the agent read and set aside, by reason.</p>${[...groups].sort((a, b) => b[1].length - a[1].length).map(([g, x]) =>
      `<details${q || x.length < 9 ? " open" : ""}><summary>${esc(g)} (${x.length})</summary><ul>${x.map((s) => `<li>${link(s)}<p class="meta"><span>${esc(paper(s.source))} </span>${s.published ? `<span>${short(s.published)}</span>` : ""}</p></li>`).join("")}</ul></details>`).join("")}</section>`;
  }
  const counts = (list) => ({ all: list.length, both: list.filter((s) => kind(s) === "both").length, gas: list.filter((s) => kind(s) === "gas").length, ai: list.filter((s) => kind(s) === "ai").length });
  // one match for each story of the day, best first: the lit ones are where AI meets gas
  const matches = (list, max = 60) => [...list].sort(order).slice(0, max).map((s, i) => `<i class="${kind(s)}" style="--i:${i}"></i>`).join("");

  globalThis.NewsView = { esc, niceDay, kind, india, filter, stories, aside, counts, matches };
})();
