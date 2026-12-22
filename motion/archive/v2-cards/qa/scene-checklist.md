# Scene checklist (manual + automated)

Automated: `qa/layout-report.md` measures the real boxes of every element on
all 2700 frames and checks:
- overlaps, unless the elements share a morph group;
- the safe area for text, brand and QR;
- frame clipping, unless the element is deliberately marked as bleeding off the frame.

`qa/render-report.md` checks the delivered MP4 itself.

Manual review was done on:
- `qa/contact-sheet/overview.png`: one frame per bar;
- `qa/contact-sheet/transitions.png`: both sides of every transition and morph;
- `qa/contact-sheet/cta.png`: the end card at full size;
- full-resolution frames at 4.65, 21.52, 44.02 and 85.28 s.

| # | Scene | One focal point | No accidental overlap | Text inside the safe area and readable | UI authentic | Transition reviewed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Hook "Uang ke mana, ya?" | ✔ the line | ✔ (the expense pills fly away from the line, below it) | ✔ 128 px | — (illustrative expenses taken from the demo data) | ✔ coin → circular wipe |
| 2 | Meet MAUNG | ✔ MAUNG | ✔ label, wordmark and motto are stacked with gaps (validated) | ✔ | ✔ the app's own 3D model | ✔ coin → mic button match |
| 3 | App reveal | ✔ phone | ✔ | ✔ 88 px headline | ✔ real dashboard capture | ✔ lift |
| 4 | Summary close-up | ✔ card | ✔ (no ghost copy: the phone clears while the card covers its slot) | ✔ | ✔ | ✔ reverse lift |
| 5 | Voice: mic and transcript | ✔ panel card | ✔ the waveform stays inside the card | ✔ | ✔ real listening states; silent waveform | ✔ pill → mic shape morph |
| 6 | Review and save | ✔ card | ✔ the focus ring belongs to the card's group | ✔ | ✔ real review and saved screens | ✔ container morph and shared focus ring |
| 7 | Balance roll | ✔ phone | ✔ | ✔ | ✔ real before/after captures | ✔ |
| 8 | Money in and out | ✔ two cards (one group) | ✔ | ✔ | ✔ real history | ✔ rows → Arus convergence |
| 9 | Arus, categories, chart, insight | ✔ one card | ✔ (the push keeps a 150 px gap) | ✔ | ✔ real cards; bars redrawn exactly and grown from the baseline | ✔ |
| 10 | Break disc → ring | ✔ disc/ring | ✔ | — | ✔ the ring matches the app's `ProgressRing` | ✔ |
| 11 | Goal, deposit, after | ✔ card | ✔ | ✔ | ✔ real 40% → real 45% | ✔ |
| 12 | All goals | ✔ phone | ✔ | ✔ | ✔ | ✔ the phone drops out before the recap rises (validated) |
| 13 | Recap × 3 | ✔ card | ✔ | ✔ | ✔ | ✔ |
| 14 | End card | ✔ QR | ✔ nothing over the QR; MAUNG stays below the URL | ✔ URL 70 px, contrast measured | ✔ | ✔ still for ≥ 9 s, decoded from the final video |

## Final creative test (honest answers)
- **First second:** the hook line lands word by word on a beat that starts on frame 0.
- **Music:** dance-pop at 128 BPM with a hook, a breakdown, drops and a key lift. It was judged by measurement and structure; it cannot be listened to in this environment, so a human should listen once. Momentary loudness per bar, measured on the final MP4:
  - hook and verse: −14.0 to −14.5 LUFS;
  - "listening" breakdown (bars 10–11): −19.3 and −18.2;
  - drop (bars 12–17): −13.2 to −13.8;
  - break (bar 27): −18.7;
  - lift and recap: −13.3 to −14.0;
  - final hit at 88.1 s: −12.7, decaying to −21 at 89.5 s and −56 at 89.8 s (a clean finish, no hard cut).

  Overall: −14 LUFS, true peak −1.2 dBTP.
- **Understandable without speech:** every feature is shown by a real screen plus one short headline.
- **Transitions intentional:** see the table in `PRODUCTION_AUDIT.md` §4. Plain dissolves are used only inside a container morph, as a state change.
- **QR easy to scan:** 481 px, 13 px per module, high contrast, still for more than 9 s. It is decoded from the final MP4 at full and half size.
