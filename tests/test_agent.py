"""Run with: python3 tests/test_agent.py   (no network and no model: Ollama and the websites are stood in for here)"""
import json, re, sys, tempfile, threading, urllib.error, urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from http.server import BaseHTTPRequestHandler, HTTPServer, ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import agent as A

calls, mode = [], {"model": "llama3.2", "bad": 0}
class Ollama(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers["Content-Length"]))); calls.append(b)
        assert self.path == "/api/chat" and b["model"] == "llama3.2" and b["stream"] is False and b["format"]["type"] == "object"
        t = b["messages"][1]["content"]
        head = t.split("\n")[0]
        out = {"about": "x", "gas": bool(re.search("gas|LNG", head, re.I)), "ai": bool(re.search(r"\bAI\b|chatbot", head)), "useful": "chatbot" not in head, "topic": "LNG", "region": "India",
               "angle": "AI as a gas customer", "importance": 2, "why": "India bought 13% more LNG than a year ago, which helps importers." if "imports" in head else "This plant adds 999 GW of new demand for gas in the region."}
        if "Quiet" in head: out["gas"] = "Article:" in t               # only the article shows the gas angle
        if "Solar" in head: out["gas"] = True                          # a wrong answer that the wording check must catch
        if "second" in b["format"]["properties"]: out = {"first": "x", "second": "y", "answer": "different" if "Marubeni" in t else "same"}
        elif "effect" in b["format"]["properties"]: out = {"quote": "x", "effect": "more gas demand"}
        elif "answer" in b["format"]["properties"]: out = {"quote": "x", "answer": "no" if "scarcely" in t else "yes"}
        text = json.dumps(out)
        if mode["bad"]: mode["bad"] -= 1; text = "not json"
        r = json.dumps({"model": mode["model"], "message": {"role": "assistant", "content": text}, "done": True}).encode()
        self.send_response(200); self.send_header("Content-Length", str(len(r))); self.end_headers(); self.wfile.write(r)
srv = HTTPServer(("127.0.0.1", 0), Ollama); threading.Thread(target=srv.serve_forever, daemon=True).start()
A.OLLAMA = f"http://127.0.0.1:{srv.server_port}"

now = datetime.now(timezone.utc); d = lambda h: format_datetime(now - timedelta(hours=h))
item = lambda t, u, date, note="": f"<item><title>{t}</title><link>{u}</link>{f'<pubDate>{date}</pubDate>' if date else ''}<description>{note}</description></item>"
FEED = '<?xml version="1.0"?><rss version="2.0"><channel><title>Feed</title><link>https://a.com</link>' + "".join([
    item("LNG imports rise in India", "https://a.com/imports?utm_source=rss", d(1), "India&#8217;s LNG imports rose 13% in November from a year before."),
    item("Gas plant approved for AI campus in Texas", "https://a.com/campus", d(2), "Regulators approved a gas-fired plant for an AI data center. It has 500 MW."),
    item("Gas plant approved for AI campus in Texas, regulators say", "https://a.com/campus2", d(2), "Short."),
    item("New chatbot sings songs", "https://a.com/bot", d(1), "An AI chatbot for parties."),
    item("Solar park opens", "https://a.com/solar", d(1), "A solar park opened."),
    item("Quiet deal at Barossa", "https://a.com/quiet", d(1), "A vessel stake was sold."),
    item("Old LNG story", "https://a.com/old", d(200), "LNG"),
    item("Undated LNG terminal news", "https://a.com/undated", "", "An LNG terminal opened."),
    item("Undated old gas field news", "https://a.com/undated-old", "", "A gas field."),
    item("Power firm buys land for AI data center", "https://a.com/land", d(1), "It plans 200 MW."),
    item("Crude exports to Asia climb", "https://a.com/crude", d(1), "Oil and gas producer sold more oil in Saudi Arabia, scarcely any gas."),
    item("Bad link LNG", "javascript:alert(1)", d(1), "LNG"),
    item("Private LNG page", "https://a.com/private/x", "", "LNG"),
]) + "</channel></rss>"
today = datetime.now(A.TZ).date().isoformat()
PAGES = {"https://a.com/feed": FEED, "https://a.com/robots.txt": "User-agent: *\nDisallow: /private/",
         "https://a.com/quiet": "<script>x</script><p>The vessel serves the Barossa natural gas field, which supplies an LNG plant in Darwin.</p>",
         "https://a.com/land": "<p>The site will use natural gas turbines, and its gas connection is due to be ready in 2028.</p>",
         "https://a.com/undated": f'<meta property="article:published_time" content="{today}"><p>{"An LNG terminal opened today in the south. " * 2}</p>',
         "https://a.com/undated-old": '<script type="application/ld+json">{"datePublished": "2025-01-05"}</script><p>Old.</p>', "https://a.com/solar": "<p>A solar park with many panels opened in the desert this week.</p>"}
opened = []
def fake_fetch(url, home, limit=0):
    opened.append(url)
    if url not in PAGES: raise urllib.error.HTTPError(url, 404, "Not Found", None, None)
    return PAGES[url].encode()
real_fetch, A.fetch = A.fetch, fake_fetch

tmp = Path(tempfile.mkdtemp()); A.HERE, A.SITE, A.DATA = tmp, tmp, tmp / "data"
A.CFG["feeds"] = [{"name": "A", "trade": True, "url": "https://a.com/feed"}, {"name": "Broken", "url": "https://a.com/none"}]
A.CFG["model"] = "llama3.2"
print(A.run(lambda **k: None))
day = json.loads((tmp / "data" / f"{today}.json").read_text()); got = {s["title"]: s for s in day["stories"]}; aside = {a["title"]: a["why"] for a in day["runs"][0]["aside"]}
assert set(got) == {"LNG imports rise in India", "Gas plant approved for AI campus in Texas", "Quiet deal at Barossa", "Undated LNG terminal news", "Private LNG page", "Power firm buys land for AI data center"}, set(got)
assert got["LNG imports rise in India"]["url"] == "https://a.com/imports" and "13%" in got["LNG imports rise in India"]["why"]
assert got["Gas plant approved for AI campus in Texas"]["ai"] and "999" not in got["Gas plant approved for AI campus in Texas"]["why"]      # an invented number never reaches the page
assert got["Undated LNG terminal news"]["published"] == today and got["Private LNG page"]["published"] == ""
assert [a["url"] for a in got["Gas plant approved for AI campus in Texas"]["also"]] == ["https://a.com/campus2"]
assert aside["Solar park opens"] and "AI news" in aside["New chatbot sings songs"]
assert got["Power firm buys land for AI data center"]["gas"] and got["Power firm buys land for AI data center"]["topic"] == "Power and data centers" and "Crude exports to Asia climb" in aside
assert A.angle({"ai": True, "gas": True, "angle": "AI as a risk"}, {"title": "DataOne fined for gas generators at data center", "note": ""}) == "AI as a gas customer" and A.GAS_WORDS.search("fine for operating gas generators")
assert got["LNG imports rise in India"]["region"] == "India" and got["Gas plant approved for AI campus in Texas"]["region"] == "Americas" and got["Quiet deal at Barossa"]["region"] == "Asia-Pacific"
assert "Old LNG story" not in {**got, **aside} and "Undated old gas field news" not in {**got, **aside}
assert "https://a.com/private/x" not in opened                                       # the site's own rules are followed
assert day["runs"][0]["failed"] and day["runs"][0]["model"] == "llama3.2"
A.run(lambda **k: None)                                                              # a second run adds nothing twice
assert len(json.loads((tmp / "data" / f"{today}.json").read_text())["stories"]) == 6

def stops(f, text):
    try: f()
    except A.Stop as e: assert text in str(e), e
    else: raise AssertionError("should have stopped: " + text)
A.CFG["model"] = "claude"; stops(A.model_name, "only on Llama 3.2")
A.CFG["model"] = "llama3.3"; stops(A.model_name, "only on Llama 3.2"); A.CFG["model"] = "llama3.2"
ask = lambda: A.llama("s", "Headline: LNG", A.SCHEMA)
mode["model"] = "other"; stops(ask, "not Llama 3.2"); mode["model"] = "llama3.2"
mode["bad"] = 1; assert ask()["gas"]; mode["bad"] = 2; assert ask() is None
good, A.OLLAMA = A.OLLAMA, "http://127.0.0.1:9"; stops(ask, "Ollama is not running"); A.OLLAMA = good
for bad in ("http://a.com/x", "https://evil.com/x", "https://a.com.evil.com/x", "https://127.0.0.1/x"):
    try: real_fetch(bad, "a.com"); raise AssertionError(bad)
    except urllib.error.URLError: pass
titles = [("Woodside ships first LNG cargo from Scarborough", "Woodside ships first Scarborough LNG cargo", True), ("Venture Global, PTT seal 20-year LNG SPA", "Venture Global inks 20-year LNG SPA with Marubeni", False),
          ("Baker Hughes scores Rio Grande LNG work", "NextDecade’s Rio Grande LNG gets first gas", False), ("India’s LNG imports climb in November", "China’s LNG imports down 4.2 percent in November", False)]
for a, b, want in titles: assert A.same_event(a, b) is want, (a, b)

# real headlines that earlier versions sorted wrongly
S = lambda t, n="", text="", **k: {"title": t, "note": n, "text": text, "url": "https://a.com/x", **k}
for t, n in [("Norway’s Oil Production Plunges Nearly 9%", "Oil output fell. Gas production also dropped."), ("Shell to Exit Silicon Ranch, Completes Sprng Energy Sale", "It sold a solar and wind firm. Shell also sells gas."),
             ("China Becomes Even More Dependent on USA Ethane", "Imports of ethane surged. It is made from natural gas."), ("ADNOC, TAQA Achieve First Water at Treatment Plant", "The water plant serves oil and gas fields.")]:
    assert A.mostly_other(S(t, n)), t
assert all(A.SECTOR.search(t) for t in ("India's oil & gas sector in 2027: The big risks", "Oil and Gas in 2026: OGJ editors on markets")) and not A.SECTOR.search("ONGC strikes two oil and gas discoveries")
assert not A.mostly_other(S("BW Offshore agrees to raise stake in BW Opal", "", "The FPSO serves the Barossa gas field. The gas goes to Darwin LNG.")) and not A.mostly_other(S("Two LNG tankers hit", "Oil oil oil"))
assert A.skip(S("Indian banks seek cyber insurance as AI risks mount", general=True)) and A.skip(S("Oil Falls as Trump Eases Iran Strike Fears", trade=True)) and A.skip(S("Rupee rises 8 paise", general=True))
assert not A.skip(S("PJM Watchdog Wants Data Center Hookups Stopped", "The grid is short of capacity.", general=True)) and not A.skip(S("PHMSA extends comment period on pipeline repair criteria rule", trade=True))
assert A.place(S("European Gas Drops as US Rules Out Immediate Strike on Iran"), "") == "Europe" and A.subject(S("European Gas Drops as US Rules Out Strike"), "") == "Prices and storage"
assert A.subject(S("ONGC gas discovery to begin commercial production"), "LNG") == "Production" and A.GAS_WORDS.search("ONGC makes fresh oil, gas discovery in Assam-Arakan Basin")
assert not A.IN_USE.search("Shale deals to exceed $100 billion as AI and LNG drive investment") and A.IN_USE.search("Utility uses AI to find leaks") and A.angle({"ai": True, "gas": False}, S("PJM shortfall")) == ""
pairs = {"pairs": 9}; none = {"pairs": 0}
assert A.twins(S("XRG expands Australian gas portfolio with Browse project acquisition", "The firm bought into the Browse Joint Venture."), S("Woodside to sell Browse LNG stake to XRG"), none) and not A.twins(S("NextDecade deal keeping Baker Hughes busy through 2046", "It hired Baker Hughes."), S("Baker Hughes scores Rio Grande LNG work", "The firm, Baker Hughes, won."), none)
for x, y in [("PHMSA extends comment period on pipeline repair criteria rule", "PHMSA awards $98 MM to replace aging gas distribution pipelines in 21 states"), ("European Gas Set for Longest Run of Weekly Declines Since 2023", "FERC approves natural gas pipeline set to power Oracle's data center"),
             ("European Natural Gas Prices Hold Decline", "European Gas Prices Jump as Two LNG Tankers Are Hit Near Hormuz"), ("Venture Global, PTT seal 20-year LNG SPA", "Venture Global inks 20-year LNG SPA with Marubeni")]:
    assert not A.twins(S(x), S(y), none), x
assert A.twins(S("XRG to Acquire Stake in Browse Gas Project", "XRG will buy 10.67% from Woodside."), S("Woodside to sell Browse LNG stake to XRG", "It sold 10.67 percent."), pairs) and not A.twins(S("GECF: LNG imports down in November", "Asia fell."), S("China’s LNG imports down 4.2 percent in November"), {"pairs": 0})
assert not A.twins(S("Venture Global, PTT seal 20-year LNG SPA"), S("Venture Global inks 20-year LNG SPA with Marubeni"), pairs)
assert A.twins(S("Nigeria Bets $2.5 Billion on Turning Wasted Gas Into Exports", "UTM and NNPC approved the FLNG."), S("UTM FLNG, NNPC take FID on $2.5-billion project", "The Nigeria plant"), pairs) and not A.twins(S("QatarEnergy signs Korea deal"), S("Eni awards France contract"), pairs)
R = lambda t, **k: A.rank({"title": t, "note": "", "gas": True, "ai": False, "region": "Global", "importance": 2, **k})
assert R("European Gas Prices Jump as Two LNG Tankers Are Hit") > R("Cosco to order nine LNG-powered car carriers") and R("Gas plant for data center", ai=True) > R("eBay plans data center", gas=False, ai=True)
assert A.place(S("DataOne fined at Vineland, New Jersey, data center"), "Europe") == "Americas" and A.place(S("Govt eases rules, Rs 742 crore plan"), "Global") == "India"
assert A.clip("One two three. Four five six seven eight nine ten.", 20) == "One two three." and A.clip("aaa bbb ccc ddd", 9).endswith("…")

pg = {"url": "https://p.com/news/2026/december/x", "title": "Pipeline wins approval"}
assert A.day_on_page("<b>5/1/2099 expo</b><h1>Pipeline wins approval</h1><i>12/21/2026</i>", pg) == "2026-12-21" and A.day_on_page("<h1>Pipeline wins approval</h1><i>5/1/2099</i>", pg) == ""
web = ThreadingHTTPServer(("127.0.0.1", 0), A.Page); threading.Thread(target=web.serve_forever, daemon=True).start(); base = f"http://127.0.0.1:{web.server_port}"
def code(path, method="GET", **h):
    try: return urllib.request.urlopen(urllib.request.Request(base + path, method=method, headers=h)).status
    except urllib.error.HTTPError as e: return e.code
assert code("/status") == 200 and code("/run", "POST") == 403 and code("/status", Host="evil.com") == 403 and code("/run", "POST", **{"X-Run": "1"}) == 202
print("All tests passed.")
