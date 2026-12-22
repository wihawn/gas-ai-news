# Gas and AI news

A daily news page for someone at a gas company. An agent reads the day's news feeds, **Llama 3.2** labels each story gas, AI or both and writes a one-line reason, and the page collects the links. Stories where AI meets gas come first.

There is no API key and no bill for the model. Llama 3.2 is a free download that runs through [Ollama](https://ollama.com). The agent stops with a message if settings.json, or Ollama's own answer, names any other model.

## Run it on a computer

1. Install Ollama and open it.
2. `ollama pull llama3.2` (a one-time download of about 2 GB)
3. `python3 agent.py check` tests the model and every feed.
4. `python3 agent.py serve`, then open http://localhost:8765 and press **Run the agent now**. Add `--lan` to open it from a phone on the same Wi-Fi.

`python3 agent.py run` does one run without the page. Python 3.10 or later, no other packages.

## Run it every day for free on GitHub

`.github/workflows/daily.yml` runs the agent at 7 AM India time and updates the web page. To run it now, open **Actions > Daily news > Run workflow**. GitHub's standard machines are free for public repositories, and the page needs **Settings > Pages > Source** set to **GitHub Actions** once.

## How a run works

| Step | What happens |
|---|---|
| Collect | Reads 11 feeds, keeps the last 48 hours, drops repeats. Follows each site's robots.txt. |
| First look | Llama 3.2 judges the headline and feed text |
| Second look | If the wording disagrees with Llama, or a trade paper's story looks unrelated, the agent opens the article and asks again |
| Guard | A reason that contains a number the story does not have is replaced by the story's own first line |
| Save | `site/data/<day>.json`, including what was set aside and why |

## Change it

`settings.json` holds the feeds, time window, reader and extra guidance. Add a feed with a name and an https address. `"trade": true` gives its stories the second look. The labeling rules are in `SYSTEM` in `agent.py`.

## Tests

`python3 tests/test_agent.py` and `node tests/page.mjs`. Both use stand-ins for the model and the websites.

## Known limits

- Llama 3.2 cannot search the web, so the page only sees what the feeds carry.
- It is a small model and makes more labeling mistakes than a large one. Read the **Set aside** tab in the first few days.
- India is thin: many Indian news sites block automated reading. Business Standard's industry feed is included.
- The stories for 22 December 2026 were labeled by Claude, before the move to Llama.
