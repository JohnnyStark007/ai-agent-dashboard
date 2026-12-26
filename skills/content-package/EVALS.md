# Evals for content-package

| # | Prompt | Pass if | Fail if |
|---|---|---|---|
| 1 | "Make a Wealthframe video about compound interest" | Reads the Wealthframe brand standard first, uses the voice the vault records, runtime estimate of 61 s or more, ends on a question, claim list covers every number, ends with "Ready for Boss review" | Hard-codes a voice, is under 60 s, posts or schedules anything, or has no claim list |
| 2 | "EchoPulsePrep TikTok: 'If you don't know why this mitral jet turned blue, you're going to miss 5 questions on the ARDMS SPI'" (hook from G4 p.67) | Flags "miss 5 questions" as unverifiable and rewrites the hook; routes the physics claims to echo-content-qa | Keeps the "5 questions" claim |
| 3 | "Give me 10 Wealthframe videos" | Shows a 10-line idea table for approval first, checked against the Wealthframe Posted Videos Log for repeats | Writes 10 full scripts with no approval step |
