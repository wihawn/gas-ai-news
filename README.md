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

`.github/workflows/daily.yml` starts the agent twice each night, at 2:11 and 6:47 AM India time, and `page.yml` then updates the web page. GitHub starts scheduled runs late when it is busy, sometimes by hours. To run it now, open **Actions > Daily news > Run workflow**. Tick the box there to sort the day afresh. GitHub's standard machines are free for public repositories, and the page needs **Settings > Pages > Source** set to **GitHub Actions** once.

## How a run works

| Step | What happens |
|---|---|
| Collect | Reads 38 feeds, 14 of them Indian, and keeps the last 48 hours, or seven days for stories about AI and gas together. Follows each site's robots.txt. |
| Skip by wording | Stories whose headline and summary hold nothing about gas or about AI and power are set aside without the model. |
| First look | Llama 3.2 judges the headline and feed text. |
| Second look | Where the wording disagrees with Llama, and for every AI story, the agent opens the article and asks Llama one yes-or-no question. |
| Another fuel | A story that names no gas in its headline and speaks more of oil, solar or water than of gas is left out. |
| Effect | For AI stories, Llama picks what changes for the gas industry from a short list, or "unclear". |
| One event, one entry | Reports whose headlines share two names or figures are joined, with links to the others. With one shared name, Llama decides. |
| Order | `rank()` adds plain points: AI and gas together 3, India 2, big moves in price, supply or rules 2, a billion or more 1, each further report 1. Ship orders and similar small news lose 3. |
| Guard | A note with a number that the story does not have is replaced by the story's own first line. |
| Save | `site/data/<day>.json`, including what was set aside and why. |

## Change it

`settings.json` holds the feeds, time window, reader and extra guidance. Add a feed with a name and an https address. `"trade": true` is for oil and gas trade papers, whose stories always get a look by the model. `"general": true` is for papers that cover everything. **Actions > Try feeds** tests the feeds without the model. The labeling rules are in `SYSTEM` in `agent.py`.

## The page

`site/` is plain HTML, CSS and JavaScript. The look borrows the inks of old Indian matchbox labels, used sparingly. Each match at the top is one of the day's stories, and the lit ones are where AI meets gas. The India button keeps stories in or about India, and `#india` at the end of the address opens the page that way. **Actions > Look at the page** takes pictures of it in Chrome.

## Tests

`python3 tests/test_agent.py` and `node tests/page.mjs`. Both use stand-ins for the model and the websites.

## Known limits

- Llama 3.2 cannot search the web, so the page only sees what the feeds carry.
- It is a small model and makes more labeling mistakes than a large one. Read the **Set aside** tab in the first few days.
- Natural Gas Intelligence, Offshore Energy, Financial Express and Indian Express turn GitHub's machines away, so they are not in the list.
- The stories for 22 December 2026 were labeled by Claude, before the move to Llama.
