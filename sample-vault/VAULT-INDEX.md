---
status: active
project: meta
type: index
---

# Vault Index (sample)

This is a **fictional** sample vault. Every person, project, and number in it is made up. It exists so the dashboard and the skills have something realistic to read.

The agent reads this file at the start of every session. It is the agent's long-term memory map: what lives where, and the rules for writing notes.

## Vault Structure

| Folder / file | What it holds |
|---|---|
| `00 - Inbox/` | Unsorted captures and QA logs waiting for a home |
| `01 - Daily Notes/` | One `YYYY-MM-DD.md` log per day, in month subfolders |
| `04 - Personal/` | Schedules and personal plans |
| `07 - Podcast/` | The podcast project, including the posted-episodes log |
| `Active Priorities.md` | The cross-project open-task queue |
| `Weekly Budget.md` | Hours budgeted per track per week |

## Frontmatter schema

Every note starts with YAML frontmatter:

```yaml
---
status: active        # active | completed | parked | idea | archived
project: podcast      # bakery | podcast | study | personal | meta
type: plan            # index | reference | guide | plan | log
---
```

- **status**: `active` while work is open, `completed` when everything is done, `idea` for a future maybe, `parked` when it has gone quiet, `archived` once moved to the archive.
- **project**: what the note serves. The folder is the default, but content wins.
- **type**: what kind of document it is, not its topic.

## Daily notes

Filename `YYYY-MM-DD.md`. Frontmatter `status: active`, `project: personal`, `type: log`. To feed the dashboard's hours panel, log time on one line:

```
**Hours:** Bakery: 1.5, Podcast: 1, Study: 2, Tooling: 0.5
```

## Rules for the agent

- The vault is the memory. Update an existing note before creating a new one.
- Every folder index stays in sync with its folder.
- Evidence only: never estimate a number that should come from a note.
