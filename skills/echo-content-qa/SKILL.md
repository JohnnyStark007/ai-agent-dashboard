---
name: echo-content-qa
description: Fact-check EchoPulsePrep content (ultrasound physics and echocardiography questions, flashcards, formulas, simulator explanations, video scripts) against real sources before it is published or marked ready. Use whenever EchoPulsePrep content is created, edited, or about to be posted.
---

# EchoPulsePrep Content QA

Same idea as Jarvis's Study QA: nothing reaches students marked ready without a fact-check against a real source. The author is not a credentialed sonographer, so this gate is the product's safety net.

## Scope rules
- **In scope now:** ultrasound physics and instrumentation (SPI-level topics), formulas, artifacts, Doppler principles, bioeffects/ALARA, simulator behavior.
- **Out of scope until a credentialed reviewer signs off:** diagnostic criteria, disease grading, patient management, anything phrased as clinical advice. Mark these `NEEDS CREDENTIALED REVIEW` and do not pass them.
- **Exam integrity:** content must be original. Reject anything presented as a recalled or "real" ARDMS/CCI exam question. Topic scope may follow the public exam content outlines. No ARDMS/CCI logos, and include a "not affiliated with ARDMS or CCI" line wherever the exam names are used.

## Procedure (per item)
1. Split the item into atomic claims (one fact each).
2. For each claim, attach a source: textbook title + edition + page, or an official/peer-reviewed URL. A chatbot answer is not a source.
3. **Recompute every number with code** (Node.js, which you have installed, or the calculator in the app; Python is not installed). Do not check math in your head.
4. Check the distractors too: each wrong answer must be wrong for a reason you can state.
5. Verdict per item: PASS / FIX (say exactly what to change) / REJECT.
6. Write the results table to `EchoPulsePrep QA Log.md` (in `00 - Inbox` until an EchoPulsePrep folder exists; append, don't overwrite) and update the folder index. Only PASS items may be marked ready.

## No source available?
Then the right verdict is FIX (needs source), never PASS, even when the math is correct. Ask the user which physics text they're using and record it at the top of the QA log (title, edition) so later runs can cite pages.

## Reference formulas (still cite a textbook for each when used)
| Concept | Relationship | Units / note |
|---|---|---|
| Nyquist limit | Nyquist = PRF / 2 | Aliasing when the Doppler shift exceeds it |
| Doppler shift | delta f = 2 * f0 * v * cos(theta) / c | At 90 degrees, cos = 0, so no measurable shift |
| Simplified Bernoulli | delta P = 4 * v^2 | v in m/s gives mmHg; assumes proximal velocity is negligible |
| Wavelength in soft tissue | lambda (mm) = 1.54 / f (MHz) | c = 1540 m/s |
| Spatial pulse length | SPL = cycles per pulse * wavelength | |
| Axial resolution | = SPL / 2 | smaller is better |
| Attenuation (soft tissue rule of thumb) | dB = 0.5 * f (MHz) * path (cm) | about 0.5 dB/cm/MHz |
| Pulse repetition period vs depth | PRP (microseconds) = 13 * depth (cm) | deeper means lower max PRF and frame rate |
| Duty factor | = pulse duration / PRP | CW = 100% |
| Continuity (valve area) | AVA = (CSA_LVOT * VTI_LVOT) / VTI_AV ; CSA = 0.785 * d^2 | clinical use: verify against current guideline |

## Known bad patterns to catch
- Invented statistics in hooks ("80% of students mix them up", "you'll miss 5 questions").
- Confusing gain with output power (gain does not change patient exposure; output power does).
- Saying the Doppler velocity "is zero" at 90 degrees without explaining it's the *measured* shift, not the true flow.
- Generative-AI images presented as real ultrasound. Simulator visuals must be labeled as simulations.
