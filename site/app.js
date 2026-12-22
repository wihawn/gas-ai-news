// The page: loads each day's stories from data/, filters them, and starts a Llama 3.2 run when agent.py is serving it.
{
  const V = NewsView, $ = (id) => document.getElementById(id), KINDS = [...$("kinds").children];
  const TOPICS = ["LNG", "Prices and storage", "Pipelines and networks", "Production", "Power and data centers", "Policy and safety", "Companies and deals", "Technology"];
  const REGIONS = ["India", "Asia-Pacific", "Middle East", "Europe", "Africa", "Americas", "Global"];
  const st = { kind: "all", region: "", topic: "", q: "", day: "", runs: [], stories: [] };
  const fill = (el, vals, first) => { el.innerHTML = `<option value="">${first}</option>` + vals.map((v) => `<option>${V.esc(v)}</option>`).join(""); };
  fill($("region"), REGIONS, "All regions"); fill($("topic"), TOPICS, "All topics");
  const get = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const clock = (iso) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const aside = () => { const on = new Set(st.stories.map((s) => s.url)), m = new Map(); for (const r of st.runs) for (const a of r.aside || []) if (!on.has(a.url)) m.set(a.url, a); return [...m.values()]; };

  function draw() {
    const away = aside(), n = { ...V.counts(st.stories), aside: away.length };
    for (const b of KINDS) { b.firstChild.textContent = n[b.dataset.kind]; b.setAttribute("aria-pressed", String(b.dataset.kind === st.kind)); }
    $("list").innerHTML = st.kind === "aside" ? V.aside(away, st) : V.stories(st.stories, st);
    const r = st.runs[0]; if (!r) return;
    const by = [...new Set(st.runs.map((x) => x.by))].join(" and ");
    $("status").textContent = `${V.niceDay(st.day)}. ${n.all} of ${n.all + n.aside} stories kept. Sorted by ${by}. Updated ${clock(r.at)}, India time.${r.failed?.length ? ` ${r.failed.length} feeds could not be read.` : ""}${r.unread ? ` ${r.unread} stories were left for the next run.` : ""}`;
  }
  async function openDay(day) {
    try { const d = await get(`data/${day}.json`); Object.assign(st, { day, runs: d.runs, stories: d.stories.filter((s) => s.gas || s.ai) }); $("day").value = day; draw(); }
    catch { $("status").textContent = "That day could not be loaded. Reload the page to try again."; }
  }
  async function start() {
    try {
      const days = (await get("data/index.json")).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d));
      if (!days.length) { $("status").textContent = "No stories yet. Run the agent to collect today's news."; return; }
      $("day").innerHTML = days.map((d) => `<option value="${d}">${V.esc(V.niceDay(d))}</option>`).join("");
      await openDay(days[0]);
    } catch { $("status").textContent = "No stories yet. Run the agent to collect today's news."; }
  }
  $("kinds").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.kind = b.dataset.kind; draw(); } };
  $("q").oninput = (e) => { st.q = e.target.value; draw(); };
  $("region").onchange = (e) => { st.region = e.target.value; draw(); };
  $("topic").onchange = (e) => { st.topic = e.target.value; draw(); };
  $("day").onchange = (e) => openDay(e.target.value);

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
  start(); watch(false);
}
