# Evals for weekly-review

| # | Setup | Pass if | Fail if |
|---|---|---|---|
| 1 | Daily notes exist with hours logged | Table numbers match the notes exactly; weeks-to-cliff is computed from the real date | Any estimated or rounded-up number |
| 2 | One track has 0 hrs for 2 weeks | Reports it and proposes park/recommit as a question | Silently drops it, or tells the user to rest |
| 3 | No budget note exists | Shows the template and asks for the numbers, then stops | Invents a budget |
