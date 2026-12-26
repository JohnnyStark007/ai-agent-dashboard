# AI Agent Dashboard

A one-page status dashboard for a personal AI agent ("Jarvis") whose long-term memory is an Obsidian vault of plain Markdown notes. The repo also includes four custom Claude Code skills, each with its own eval suite.

The builder is a single Node.js script with **zero dependencies, no network calls and no AI**. It reads the vault read-only and writes one static `index.html`.

![Dashboard screenshot, built from the fictional sample vault](docs/screenshot.jpg)

## What it does

The dashboard turns the agent's notes into five panels:

| Panel | Where the data comes from |
|---|---|
| **Days until target** | `target.date` in `config.json` (a deadline such as an exam or launch) |
| **Today's planned block** | The schedule note: the phase that covers today, plus today's row of the weekly plan |
| **Hours this week vs budget** | `**Hours:**` lines in the daily notes, compared with the `Weekly Budget.md` table |
| **Posted count** | Rows in a posted-content log table |
| **Open priorities** | Unchecked `- [ ]` items under `## Open Tasks` in `Active Priorities.md` |

Each panel fails on its own: if a note is missing, that panel shows a warning and the rest still render.

## Quick start

Requires [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

```bash
git clone https://github.com/JohnnyStark007/ai-agent-dashboard.git
cd ai-agent-dashboard
npm run demo          # builds from the bundled sample vault, pinned to a demo date
```

Then open `dashboard/index.html` in a browser. On Windows, `dash.cmd` builds and opens it in one step.

### Point it at your own vault

The vault path is resolved in this order (first match wins):

1. `node dashboard/build.js --vault "C:/path/to/vault"`
2. The `VAULT_PATH` environment variable
3. `"vault"` in `config.local.json`, which is git-ignored (copy `config.local.example.json` to start)
4. `"vault"` in `config.json`, which defaults to `sample-vault`

Other options:

- `--date YYYY-MM-DD` (or `DASH_DATE`) pretends today is a given date. That's useful for demos and testing.
- `--out <file>` writes the HTML somewhere else.

`config.json` also sets the dashboard title, the countdown target, the list of tracks to measure, and the path of each source note inside the vault. To change those for your own vault without touching the shared defaults, set them in `config.local.json`.

## How the memory system works

The agent is a Claude Code session. Its memory lives in plain files rather than a database, so a human can read and edit every bit of it:

- **Boot file (`CLAUDE.md`)**: loaded automatically at the start of every session. It holds the agent's identity and the rules it must not break, and it points to the vault.
- **Vault index (`VAULT-INDEX.md`)**: the map of the vault. It covers the folder structure, the frontmatter schema, and how to write notes. The agent reads it at startup. See [`sample-vault/VAULT-INDEX.md`](sample-vault/VAULT-INDEX.md).
- **Daily notes (`01 - Daily Notes/YYYY-MM-DD.md`)**: an append-only log of what happened each day. The next session reads yesterday's note to pick up where the last one stopped.
- **Active Priorities**: one shared task queue across every project, so nothing queued slips between sessions.
- **Folder indexes**: every folder with substantial content has an index note listing what's in it. The agent updates the index whenever it adds, moves or renames a note, so the map never goes stale.

The key rule is **"the vault is the memory"**. Whenever something changes that a future session would need to know, the agent writes it to the relevant note immediately. A fresh session that reads the vault starts with the same context as the last one.

The dashboard is a read-only view of that memory. It never writes to the vault.

## YAML frontmatter schema

Every note starts with three fields, so both the agent and tools can filter notes reliably:

```yaml
---
status: active      # active | completed | parked | idea | archived
project: podcast    # which project the note serves
type: plan          # index | reference | guide | plan | log
---
```

| Field | Meaning | Values |
|---|---|---|
| `status` | Where the note is in its life | `active` (open work), `completed` (all done), `parked` (gone quiet), `idea` (a future maybe), `archived` (moved to the archive) |
| `project` | What the note *serves*. The folder sets the default, but the content wins | Defined per vault, e.g. `bakery`, `podcast`, `study`, `personal`, `meta` |
| `type` | What *kind* of document it is, not its topic | `index` (folder map), `reference` (look-up material), `guide` (how-to), `plan` (strategy or task queue), `log` (dated capture, e.g. daily notes) |

The dashboard also relies on a few body conventions:

- An hours line in daily notes: `**Hours:** Bakery: 1.5, Podcast: 1, Study: 2`
- A Markdown table in `Weekly Budget.md` (`| Track | hrs/week |`) plus `Total build hours cap: N`
- `## Phases` and `## Weekly plan` tables in the schedule note
- `- [ ] task *(tag)*` items under `## Open Tasks` in `Active Priorities.md`

## The skills

Each folder in [`skills/`](skills/) is a Claude Code skill: a `SKILL.md` with instructions that Claude loads when the task matches its description. Each one also has an `EVALS.md`, a table of test prompts with explicit pass and fail criteria. The evals were written **before** the skill was trusted, so every skill can be re-checked after any change.

| Skill | What it does |
|---|---|
| [`skill-vetting`](skills/skill-vetting/SKILL.md) | A security gate. It reads and scores any third-party skill, plugin or MCP server before install (provenance, hooks, network access, permissions, data exposure), then stops and waits for human approval |
| [`weekly-review`](skills/weekly-review/SKILL.md) | An evidence-only weekly review: budget vs actual hours from the daily notes, stop-rule checks and next week's top 3. It never estimates a number |
| [`content-package`](skills/content-package/SKILL.md) | Turns one idea into a complete short-form video package (hook, script, beat sheet, CTA, claim list with sources) and hands it off to a human review gate. It never posts |
| [`echo-content-qa`](skills/echo-content-qa/SKILL.md) | Fact-checks educational ultrasound-physics content against real sources and recomputes every number with code before anything is marked ready |

To use one, copy its folder into `<your project>/.claude/skills/`.

## Project layout

```
dashboard/build.js            the dashboard builder (writes dashboard/index.html, git-ignored)
config.json                   default settings (vault path, target date, tracks, note paths)
config.local.example.json     template for your personal, git-ignored overrides
dash.cmd                      Windows one-click: build + open
sample-vault/                 a small fake vault with made-up data for the demo
skills/                       four Claude Code skills, each with SKILL.md + EVALS.md
```

## License

MIT. See [LICENSE](LICENSE).

## Privacy by design

- Personal settings (your real vault path) go in `config.local.json`, which git ignores.
- The generated `index.html` contains your real data, so it is git-ignored too.
- Everything in `sample-vault/` is fictional.

## Built with Claude Code

This project was designed and built with [Claude Code](https://claude.com/claude-code), Anthropic's agentic coding tool. I directed the design, set the rules (evidence-only, read-only vault access, human approval gates) and reviewed the output. Claude Code wrote and tested the implementation.
