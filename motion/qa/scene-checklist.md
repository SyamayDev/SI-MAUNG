# Scene checklist (v3)

**Automated checks:**
- `qa/layout-report.md` checks all 2700 frames. DOM boxes are measured; 3D objects are projected to screen.
  - Overlaps are allowed only inside a morph group.
  - Text, brand and QR must stay inside the safe area.
  - Frame clipping is allowed only for deliberate bleeds.
- `qa/render-report.md` checks the MP4.

**Manual review:**
- `qa/contact-sheet/overview.png` (one frame per bar);
- `qa/contact-sheet/transitions.png`;
- `qa/contact-sheet/cta.png`;
- full-resolution frames at every problem found during editing (listed in `PRODUCTION_AUDIT.md`).

| # | Scene | One focal point | No accidental overlap | Text safe & readable | Real UI / real data | Motion |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | "Gajian masuk!" → drain → "Uang ke mana, ya?" | ✔ coin + counter | ✔ expense cards fly below the title zone | ✔ 112 px slam | illustrative expenses, consistent sums | ✔ 3D flight, motion blur |
| 2 | Logo + MAUNG + motto | ✔ lockup | ✔ | ✔ | ✔ official logo, app mascot | ✔ flash, rays, sheen, hop |
| 3 | Phone reveal + exploded layers | ✔ phone | ✔ layers belong to the phone's group | ✔ | ✔ dashboard capture | ✔ coin→button match, orbit, parallax |
| 4 | MAUNG + "Catat uang, cukup ngomong" + tap | ✔ | ✔ phone and MAUNG apart | ✔ | ✔ | ✔ dive into the screen |
| 5 | Voice card, listening | ✔ card | ✔ MAUNG below the card | ✔ | ✔ real states; rings are silent | ✔ rings on the speech rhythm |
| 6 | Tokens → flip → review | ✔ | ✔ | ✔ | ✔ real review screen | ✔ 3D flip on the drop |
| 7 | "Tercatat!" | ✔ | ✔ | — | ✔ | ✔ flip, coin burst, MAUNG cheer |
| 8 | Balance roll, history fan | ✔ | ✔ | ✔ | ✔ before/after captures | ✔ layer lift + roll, fan |
| 9 | Arus 3D bars | ✔ | ✔ | ✔ | ✔ 4.750.000 / 1.898.000 | ✔ grow + orbit |
| 10 | Category + 3D donut | ✔ | ✔ carousel push | ✔ | ✔ real shares (59 %, 13 %, 9 %, …) | ✔ extrusion, pop |
| 11 | 24-bar city → real chart | ✔ | ✔ | ✔ | ✔ 12-month series | ✔ fly-through, landing morph |
| 12 | Insight | ✔ | ✔ | ✔ | ✔ | ✔ |
| 13 | Gold ring → goal → deposit → 45 % | ✔ | ✔ no duplicate ring | ✔ | ✔ 40 % → real 45 % | ✔ ring landing, coin toss, pour, pulse |
| 14 | All goals | ✔ phone | ✔ | ✔ | ✔ | ✔ layers lift |
| 15 | Recap × 4 | ✔ one object per cut | ✔ | ✔ | — | ✔ whip cuts, orbit |
| 16 | CTA | ✔ QR | ✔ nothing over the QR; MAUNG below the URL | ✔ URL 70 px | ✔ decoded from the MP4 | ✔ QR still ≥ 9 s |
