// The page: loads each day's stories from data/, filters them, and starts a Llama 3.2 run when agent.py is serving it.
{
  const V = NewsView, $ = (id) => document.getElementById(id), KINDS = [...$("kinds").children, $("aside")], WEEK = "week";
  const TOPICS = ["LNG", "Prices and storage", "Pipelines and networks", "Production", "Power and data centers", "Policy and safety", "Companies and deals", "Technology"];
  const REGIONS = ["India", "Asia-Pacific", "Middle East", "Europe", "Africa", "Americas", "Global"];
  const st = { kind: "all", region: "", topic: "", q: "", india: globalThis.location?.hash === "#india", day: "", days: [], runs: [], stories: [], week: [], recent: [] };
  const fill = (el, vals, first) => { el.innerHTML = `<option value="">${first}</option>` + vals.map((v) => `<option>${V.esc(v)}</option>`).join(""); };
  fill($("region"), REGIONS, "All regions"); fill($("topic"), TOPICS, "All topics");
  const get = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const clock = (iso) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  const cache = new Map(), load = (d) => { if (!cache.has(d)) cache.set(d, get(`data/${d}.json`).then((x) => ({ runs: x.runs, stories: x.stories.filter((s) => s.gas || s.ai) })).catch((e) => { cache.delete(d); throw e; })); return cache.get(d); };
  const before = (day, n) => new Date(Date.parse(day + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
  const span = (day) => st.days.filter((d) => d <= day && d > before(day, 7));
  const once = (list) => [...new Map(list.map((s) => [s.url, s])).values()];
  const aside = () => { const on = new Set(st.stories.map((s) => s.url)); return once(st.runs.flatMap((r) => r.aside || [])).filter((a) => !on.has(a.url)); };

  function draw() {
    const away = aside(), home = st.india ? V.india : () => true, n = { ...V.counts(st.stories.filter(home)), both: st.week.filter(home).length, aside: away.length };
    for (const b of KINDS) { b.querySelector("b").textContent = n[b.dataset.kind]; b.setAttribute("aria-pressed", String(b.dataset.kind === st.kind)); }
    $("home").setAttribute("aria-pressed", String(st.india)); $("home").querySelector("b").textContent = (st.kind === "both" ? st.week : V.filter(st.stories, { kind: st.kind === "aside" ? "all" : st.kind })).filter(V.india).length;
    for (const k of ["region", "topic"]) $(k).className = st[k] ? "set" : "";
    $("list").innerHTML = st.kind === "aside" ? V.aside(away, st) : V.stories(st.kind === "both" ? st.week : st.stories, st, st.week, st.recent);
  }
  function head() {
    const out = aside().length, n = V.counts(st.stories), r = st.runs[0]; if (!r) return;
    $("status").textContent = `${n.all} ${n.all === 1 ? "story" : "stories"} picked from ${n.all + out}`;
    const lost = (r.failed || []).map((x) => x.split(":")[0]);
    $("how").textContent = `Last sorted ${V.niceDay(r.day, { day: "numeric", month: "long" })} at ${clock(r.at)}, India time${r.feeds ? `, from ${r.feeds - lost.length} news feeds` : ""}.${lost.length ? ` Could not read ${lost.join(", ")}.` : ""}${r.unread ? ` ${r.unread} stories were left for the next run.` : ""}`;
  }
  async function openDay(day) {
    try {
      const last = day === WEEK ? st.days[0] : day, week = await Promise.all(span(last).map((d) => load(d).catch(() => ({ runs: [], stories: [] })))), d = day === WEEK ? { runs: week.flatMap((x) => x.runs), stories: once(week.flatMap((x) => x.stories)) } : await load(day);
      Object.assign(st, { day, runs: d.runs, stories: d.stories, week: once(week.flatMap((x) => x.stories)).filter((s) => s.gas && s.ai),
        recent: day === WEEK ? [] : once(week.flatMap((x) => x.stories)).filter((s) => s.day < day && s.day >= before(day, 3)) });
      $("day").value = day; draw(); head();
    } catch { $("status").textContent = "That day could not be loaded. Reload the page to try again."; }
  }
  async function start() {
    try {
      st.days = (await get("data/index.json")).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)); cache.clear();
      if (!st.days.length) { $("status").textContent = "No stories yet. Run the agent to collect today's news."; return; }
      $("day").innerHTML = st.days.map((d) => `<option value="${d}">${V.esc(V.niceDay(d, { weekday: "long", day: "numeric", month: "long" }))}</option>`).join("") + `<option value="${WEEK}">Last 7 days</option>`;
      await openDay(st.days[0]);
      setTimeout(() => document.body.classList.remove("first"), 5000);          // the opening animation plays once
    } catch { $("status").textContent = "No stories yet. Run the agent to collect today's news."; }
  }
  const again = () => { document.body.classList.remove("first"); draw(); };
  $("kinds").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.kind = b.dataset.kind; again(); } };
  $("aside").onclick = () => { st.kind = st.kind === "aside" ? "all" : "aside"; again(); globalThis.scrollTo?.(0, 0); };
  $("home").onclick = () => { st.india = !st.india; if (st.kind === "aside") st.kind = "all"; globalThis.history?.replaceState(null, "", st.india ? "#india" : "./"); again(); };
  $("list").onclick = (e) => { const b = e.target.closest("[data-all]"); if (b) { st.kind = b.dataset.all; again(); globalThis.scrollTo?.(0, 0); }
    const t = e.target.closest("[data-topic]"); if (t) { st.topic = $("topic").value = t.dataset.topic; again(); globalThis.scrollTo?.(0, 0); } };
  $("q").oninput = (e) => { st.q = e.target.value; again(); };
  $("region").onchange = (e) => { st.region = e.target.value; again(); };
  $("topic").onchange = (e) => { st.topic = e.target.value; again(); };
  $("day").onchange = (e) => { document.body.classList.remove("first"); openDay(e.target.value); };

  // The run button shows only when agent.py serves the page, because a plain web host cannot run the model.
  async function watch(started) {
    let s; try { s = await get("status"); } catch { if (started) $("runmsg").textContent = "The agent stopped answering. Check the window it runs in."; return; }
    if (typeof s.running !== "boolean") return;
    $("run").hidden = false; $("run").disabled = s.running;
    if (s.running || started) { $("runbox").hidden = false; $("runmsg").textContent = s.error || s.text; $("bar").max = s.total || 1; $("bar").value = s.running ? s.done : s.total || 1; }
    if (s.running) setTimeout(() => watch(true), 1500); else if (started && !s.error) start();
  }
  $("run").onclick = async () => {
    $("run").disabled = true; $("runbox").hidden = false; $("runmsg").textContent = "Starting";
    try { await fetch("run", { method: "POST", headers: { "X-Run": "1" } }); watch(true); } catch { $("run").disabled = false; $("runmsg").textContent = "The agent did not start. Check that agent.py is still running."; }
  };
  start(); if (/^(localhost|127\.|10\.|192\.168\.|172\.)|\.local$/.test(globalThis.location?.hostname ?? "localhost")) watch(false);
}
