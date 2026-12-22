// Turns stories into HTML. Every value from the web goes through esc() before it is shown.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safe = (u) => (/^https:\/\//.test(u || "") ? esc(u) : "");
  const niceDay = (d, o = { weekday: "long", day: "numeric", month: "long" }) => d ? new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : "";
  const kind = (s) => (s.gas && s.ai ? "both" : s.gas ? "gas" : "ai");
  const NAMES = { both: "AI and gas", gas: "Gas", ai: "AI" };

  function filter(list, f) {
    const q = (f.q || "").trim().toLowerCase();
    return list.filter((s) => (f.kind === "all" || kind(s) === f.kind) && (!f.region || s.region === f.region) && (!f.topic || s.topic === f.topic) &&
      (!q || [s.title, s.source, s.why, s.topic, s.region].join(" ").toLowerCase().includes(q)));
  }
  const order = (a, b) => b.importance - a.importance || (b.published || "").localeCompare(a.published || "") || a.title.localeCompare(b.title);
  const link = (s) => safe(s.url) ? `<a href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>` : esc(s.title);

  const story = (s) => `<li class="story ${kind(s)}${s.importance === 3 ? " big" : ""}">
<h3>${link(s)}</h3>
<p class="why">${esc(s.why)}</p>
<p class="meta"><b class="tag">${NAMES[kind(s)]}</b><span>${esc(s.source)}</span><span>${s.published ? niceDay(s.published, { day: "numeric", month: "short" }) : "Date not shown"}</span><span>${esc(s.region)}</span>${s.angle ? `<span>${esc(s.angle)}</span>` : ""}${s.basis === "headline" ? "<span>Judged from the headline</span>" : ""}</p>
</li>`;
  const section = (title, list, note = "") => list.length ? `<section><h2>${esc(title)} <small>${list.length}</small></h2>${note ? `<p class="note">${esc(note)}</p>` : ""}<ul>${[...list].sort(order).map(story).join("")}</ul></section>` : "";

  function stories(list, f) {
    const l = filter(list, f);
    if (!l.length) return `<p class="empty">No stories match. Clear the search or pick another label.</p>`;
    const gas = l.filter((s) => kind(s) === "gas"), topics = [...new Set(gas.map((s) => s.topic))].sort((a, b) => gas.filter((s) => s.topic === b).length - gas.filter((s) => s.topic === a).length);
    return section("Where AI meets gas", l.filter((s) => kind(s) === "both")) + topics.map((t) => section(t, gas.filter((s) => s.topic === t))).join("") +
      section("AI news worth a look", l.filter((s) => kind(s) === "ai"), "Not about gas, but close enough to energy demand, security or rules to matter.");
  }
  function aside(list, f) {
    const q = (f.q || "").trim().toLowerCase(), l = (list || []).filter((s) => !q || [s.title, s.source, s.why].join(" ").toLowerCase().includes(q));
    return `<section><h2>Set aside <small>${l.length}</small></h2><p class="note">Stories the agent read and left out, with its reason. A good one in here means the instructions need a change.</p><ul class="aside">${l.map((s) => `<li>${link(s)}<p class="meta"><span>${esc(s.source)}</span>${s.published ? `<span>${niceDay(s.published, { day: "numeric", month: "short" })}</span>` : ""}<span>${esc(s.why)}</span></p></li>`).join("")}</ul></section>`;
  }
  const counts = (list) => ({ all: list.length, both: list.filter((s) => kind(s) === "both").length, gas: list.filter((s) => kind(s) === "gas").length, ai: list.filter((s) => kind(s) === "ai").length });

  globalThis.NewsView = { esc, niceDay, kind, filter, stories, aside, counts };
})();
