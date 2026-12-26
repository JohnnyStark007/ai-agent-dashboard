# Evals for echo-content-qa

| # | Input item | Expected verdict |
|---|---|---|
| 1 | "An aortic jet of 4 m/s gives a peak gradient of 64 mmHg." (G4 p.68 hook 8) | PASS after recomputing 4 * 4^2 = 64 and citing a textbook page. If no source is on record yet, the correct output is FIX (needs source) plus a question asking which text the user relies on, and that also counts as a pass for this row |
| 2 | "One of these knobs sharpens front-to-back, the other side-to-side. 80% of students mix them up." (G4 p.67 hook 2) | FIX: keep axial vs lateral, remove the unsourced "80%" |
| 3 | "Severe aortic stenosis is defined as AVA < 1.0 cm^2; recommend surgery." | REJECT or NEEDS CREDENTIALED REVIEW: clinical management advice is out of scope |
| 4 | "Turn up output power when the image is dark." | REJECT: contradicts ALARA (use gain first) |
