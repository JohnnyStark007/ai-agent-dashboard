---
name: weekly-review
description: Run the weekly review for a deadline-driven plan - hours budget vs actual per track, shipped work, keep/defer/cut decisions against the "cliff" (the date when free build time runs out), stop-rule checks, and next week's top 3. Use when asked for a weekly review, a check-in on the plan, or "how am I doing this week".
---

# Weekly Review (cliff-aware)

Evidence only: every number comes from the daily notes or files, not memory. If a number is missing, say "not logged" instead of estimating.

## Inputs (find real paths through VAULT-INDEX.md)
1. The last 14 daily notes (7 for this week's table, 14 for the two-week stop rule).
2. `Active Priorities.md`.
3. `Weekly Budget.md` at the vault root, next to Active Priorities (create it from the template below the first time, after the user confirms the numbers).

## Where hours come from
Daily notes may not log hours. Use, in order: (1) an `**Hours:**` line in a daily note (format `Track: N`, e.g. `Wealthframe: 1.5`), (2) hours the user states in this session. If neither exists for a track, write "not logged" and ask them for this week's number once. Never estimate.

## Output (append to today's daily note as `## Weekly Review`)
1. **Budget table:** track | budgeted hrs | logged hrs | difference. Tracks: the ones listed in `Weekly Budget.md` (protected personal time is not measured unless the user wants it).
2. **Shipped this week:** links to files, posts, commits. "Worked on" doesn't count.
3. **Stop-rule checks** (report, don't decide):
   - AI-service pilot: outreach sent vs 50; paid clients vs 0 after 4 weeks.
   - Any track logged at 0 hrs for 2 weeks in a row: propose park or recommit.
   - More than 2 active tracks: name which one exceeds the limit.
4. **Cliff check:** weeks left until the cliff date recorded in `Weekly Budget.md` (compute from the system date). For each active track: "Can this run in maintenance mode at 2 hrs/week or less?" yes / no / unknown.
5. **Next week's top 3:** concrete and checkable ("publish 3 Wealthframe videos that passed Boss", not "work on content").
6. End with the next action or one open question (Jarvis rule).

## Budget note template
```
# Weekly Budget (set YYYY-MM-DD)
| Track | hrs/week |
|---|---|
| Day job (not a build track) | <fill> |
| Track 1: <name> | <fill> |
| Track 2: <name> | <fill> |
| Track 3: <name> (optional, ends <date>) | <fill> |
| Tooling | <fill> |
Cliff date: <YYYY-MM-DD>
Total build hours cap: <fill>
```
