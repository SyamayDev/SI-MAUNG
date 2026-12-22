# SI-MAUNG Motion Studio --- Master Production Brief

## Claude Opus 5.5 \| Premium 90-Second Vertical Product Showcase

> **Mission:** Rebuild the SI-MAUNG launch/reveal video from the ground
> up as a polished, high-energy, beautifully art-directed motion-design
> piece. Treat this as a serious motion-design production---not a quick
> template edit. The target is a video that feels intentionally
> designed, rhythmically edited, technically clean, and memorable.
>
> **Absolute non-negotiable:** **NO VOICEOVER. NO NARRATION. NO AI
> SPEECH. NO SPOKEN WORDS.** The video must communicate entirely through
> visuals, kinetic typography, UI demonstrations, music, and carefully
> timed sound effects.

------------------------------------------------------------------------

# 1. Your Role and Quality Bar

Act as all of the following at once:

-   Senior motion-design director
-   Expert product-film editor
-   Motion-graphics animator
-   UI animation specialist
-   Music-editing and sound-design lead
-   Front-end/product visual auditor
-   Render and quality-assurance engineer

Do not merely write a plan, create a storyboard, or suggest changes.
**Inspect the existing project, implement the production, render it,
review it, fix it, and render the final deliverables.** Work
autonomously and thoroughly within the repository.

The result should feel like a premium, energetic product launch for a
modern Indonesian personal-finance app. It should have the clarity of a
professionally edited product reel, the visual continuity of a carefully
choreographed motion-design sequence, and the personality of SI-MAUNG.

Do not claim it is "perfect" without checking the actual output.
Instead, use an iterative production loop until the work meets the
acceptance criteria in this document.

## Definition of excellent

The final video should be:

1.  **Energetic:** upbeat, confident, rhythmic, fun, and motivating.
2.  **Clear:** viewers can immediately understand what SI-MAUNG does.
3.  **Beautiful:** refined typography, purposeful composition,
    intentional spacing, controlled color, and smooth movement.
4.  **Cohesive:** every scene belongs to one visual world; transitions
    feel motivated rather than randomly applied.
5.  **Legible:** text and UI remain readable on a phone.
6.  **Technically clean:** no collisions, accidental overlap, clipping,
    flicker, abrupt audio cuts, or broken frames.
7.  **Voice-free:** absolutely no voiceover or generated speech.
8.  **Authentic:** showcase the real SI-MAUNG product and its real
    capabilities. Do not invent features or fake a UI that contradicts
    the app.
9.  **Finished:** the exported file, project files, source assets, and
    QA notes are organized and easy to find.

------------------------------------------------------------------------

# 2. First: Audit Before You Animate

Before editing or deleting anything:

1.  Inspect the repository structure and identify the actual SI-MAUNG
    application, framework, assets, logo/mascot, colors, and current UI.
2.  Inspect the existing `motion/` folder and every relevant script,
    asset, render, timeline, and log. Determine how the previous video
    was produced and why it looked poor.
3.  Check available rendering tools, libraries, codecs, fonts, audio
    utilities, and runtime versions. Reuse the existing workflow where
    it is sound; replace it when it is not.
4.  Identify the exact current deployed URL and verify it against the
    project context: `https://si-maung.vercel.app/`. Do not replace it
    with a guessed URL.
5.  Inspect the real app screens and capture genuine UI states when
    possible. Prefer actual product screenshots or carefully recorded
    app states over fabricated interface mockups.
6.  Review the existing generated video if available. Identify specific
    problems including unwanted narration, weak or sleepy voice,
    low-energy music, competing visual elements, poor timing, clumsy
    morphs, inconsistent spacing, and unclear scene hierarchy.
7.  Create a short written audit in `motion/PRODUCTION_AUDIT.md`,
    listing the issues found and the implementation decisions.
8.  Preserve useful source assets. Do not destructively delete existing
    files just to make the folder tidy.

Do not start by blindly applying a generic template. The visual language
must be designed for SI-MAUNG.

------------------------------------------------------------------------

# 3. Absolute Audio Rules

## 3.1 Voiceover prohibition

This is the most important requirement:

-   No voiceover.
-   No narration.
-   No AI-generated voice.
-   No synthetic speech.
-   No TTS.
-   No spoken introductions or spoken feature explanations.
-   No human vocal samples that sound like a narrator.
-   Do not add a voice track as a "temporary placeholder."
-   Do not let any stock video or downloaded music sneak in spoken
    dialogue.
-   Do not generate captions that imply someone is speaking.

Communicate through animated text, visuals, UI, music, and sound effects
only. If a music source contains vocals, use an instrumental version
only when its licensing and source are clear; the safest default is a
fully instrumental track.

## 3.2 Music direction

Create or source a **high-energy, upbeat, playful, modern instrumental**
suitable for a short-form product reveal. It should feel lively and
confident---not sleepy, generic corporate, sentimental, or background
elevator music.

Desired musical qualities:

-   Strong, clean, danceable beat.
-   Bright synths, punchy drums, playful bass, crisp percussion, and
    uplifting rhythmic accents.
-   A satisfying sense of forward motion.
-   Clear rhythmic landmarks that can drive transitions and typography.
-   A fun, modern digital-product mood.
-   A strong opening hook in the first second or two.
-   Builds, drops, fills, and accents that create a satisfying arc
    across the video.
-   A confident ending that resolves cleanly with the logo/URL/QR scene.

The reference is **energy and momentum only**. Do not copy a commercial
song, its melody, lyrics, arrangement, signature hook, or identifiable
musical motif. Do not imitate a specific artist or track. Use properly
licensed music or create original instrumental music. Keep
source/license information in `motion/ASSET_LICENSES.md`.

If generating original music is possible in the available environment,
make an original instrumental track. If not, choose a properly licensed
instrumental track that genuinely matches the brief. Do not pretend a
generated or sourced track is original if it is not.

## 3.3 Music structure

Shape the music to the visual story rather than laying a random track
underneath:

-   **Opening:** immediate rhythmic hook; avoid a long empty intro.
-   **Feature reveal:** beat-led momentum, with transitions and UI
    movements landing on meaningful beats.
-   **Midpoint:** a small lift, variation, or drop to prevent monotony.
-   **Final CTA:** music remains energetic but leaves enough sonic and
    visual space for the app name, URL, and QR code.
-   **Ending:** deliberate, clean finish; no accidental hard cut,
    clipping, or truncated reverb tail.

Use musical phrasing, not just a constant stream of effects. Do not
overfill every beat with an animation. A few strong, well-timed moments
are better than nonstop visual noise.

## 3.4 Sound effects

Sound effects are optional accents, not the main soundtrack. Use
restrained, crisp sounds for selected interactions: soft whooshes, taps,
clicks, UI confirmation ticks, subtle digital sweeps, and impact
accents. Keep them tasteful and synchronized.

-   Do not add a sound effect to every object.
-   Do not let effects drown out the music.
-   Avoid harsh, startling, cartoonish, or cheap stock sounds.
-   Avoid random glitch sounds unless they are genuinely part of the art
    direction.
-   Never add spoken or vocal effects.
-   Avoid clipping and sudden loudness jumps.
-   Ensure all effects are licensed or original and document sources.

------------------------------------------------------------------------

# 4. Visual Direction: SI-MAUNG's Own Identity

Design a visual system around SI-MAUNG: a friendly, capable, modern
personal-finance assistant with a memorable mascot/personality. The
aesthetic should feel lively and premium without becoming childish or
visually chaotic.

## Core visual principles

-   Strong visual hierarchy: **one dominant message or focal point at a
    time**.
-   Intentional whitespace and safe margins.
-   Clear contrast between text and background.
-   Smooth, controlled easing.
-   Purposeful motion with anticipation, movement, and settling.
-   Real product UI presented like a hero object.
-   Color and lighting used with restraint and consistency.
-   Typography that feels modern, bold, and readable on mobile.
-   A consistent grid and alignment system.
-   Transitions that connect ideas rather than decorate empty time.

Use the actual product identity, logo, and mascot assets found in the
repository. Do not redesign the brand beyond recognition. Do not invent
a new logo. If an asset is missing, create a tasteful temporary
treatment only when necessary and clearly document it.

## Avoid these visual failures

-   Generic AI-looking gradients on every scene.
-   Random floating cards and decorations with no purpose.
-   Too many text blocks on screen at once.
-   Text competing with the app UI.
-   UI mockups layered over one another without a clear hierarchy.
-   Random rotation, excessive bouncing, elastic overshoot, or motion
    that feels cheap.
-   Excessive glow, blur, particles, lens flares, or glassmorphism.
-   Unmotivated zooms and camera shakes.
-   Repeating the same transition for every scene.
-   Making every element animate independently at the same time.
-   Tiny interface text that cannot be read on a phone.
-   Fake statistics, fake balances, fake customer testimonials, or
    unsupported claims.
-   Screenshots stretched out of proportion.
-   Watermarks, editor UI, debug overlays, or accidental cursor
    artifacts in the final video.

------------------------------------------------------------------------

# 5. The Most Important Fix: No Visual Collisions

The previous output had many elements overlapping each other. This must
be fixed at the design-system level, not by hoping the renderer gets
lucky.

## 5.1 One scene, one clear hierarchy

For every scene, define:

1.  **Primary focal element** --- the single thing the viewer should
    notice first.
2.  **Supporting element** --- only if it clarifies the primary element.
3.  **Headline/caption** --- concise, readable, and placed in a reserved
    text area.
4.  **Background treatment** --- quiet enough to support the foreground.
5.  **Transition target** --- what the next scene grows, transforms, or
    resolves into.

Do not let all five compete equally. Most scenes should have one hero
element and at most one or two supporting elements.

## 5.2 Layout and collision prevention

Create a consistent composition grid for 9:16 vertical video. Define
explicit safe margins for the top, bottom, and sides, allowing for
platform UI overlays. Keep important text, the app URL, and the QR code
away from the edges.

For every animated object, define its position, scale, bounds, and time
range. Build reusable layout helpers or timeline metadata if useful.

Before rendering, validate the composition and timing of every scene. At
minimum:

-   No text may collide with the app UI, mascot, logo, QR code, or
    another text block.
-   No UI card may accidentally cover another UI card.
-   No element may be clipped by the frame unless that crop is
    intentional and visually justified.
-   No important text may be hidden behind platform-safe areas.
-   No two elements may occupy the same visual priority at the same time
    without a deliberate design reason.
-   No scene may feel crowded merely because the timeline has unused
    time.
-   No transition may leave remnants of the previous scene visible
    unintentionally.
-   No offscreen object may unexpectedly flash into view.
-   No element may pop into existence at an unintended scale or
    location.
-   No element may remain after its scene is supposed to have ended.

Use scene-level containers and controlled z-ordering. Animate grouped
elements when they belong together. Use clipping/masks intentionally.
When one scene exits, ensure it fully exits before unrelated content
takes over unless the transition is a deliberate, clean morph.

## 5.3 Overlap is allowed only when intentional

A designed overlap---such as a UI card transforming into a chart---is
welcome. Accidental overlap is not. For every intentional overlap, it
must be obvious that the elements are related and the transition is
choreographed. Do not use "more layers" as a substitute for art
direction.

------------------------------------------------------------------------

# 6. Morph Animation: Make It Feel Designed, Not Like a Preset

The morph animation is a signature of this video. It must be noticeably
improved from the previous result.

## Morph philosophy

A morph should visually explain a relationship between two states. It
should not simply dissolve one screen while another fades in. Use
spatial continuity, matching geometry, shape transformation, shared
movement, and controlled timing to make the viewer feel that one element
naturally becomes the next.

Examples of meaningful transformations:

-   A transaction row becomes a highlighted transaction detail.
-   A number or card expands into a clear summary.
-   A simple bar or chart element grows into a spending insight.
-   A savings-goal ring or progress indicator develops from a compact UI
    component.
-   A microphone/voice-input cue transforms into a transaction card, if
    this matches the real app flow.
-   The app screen scales or reframes into a final hero composition.
-   A brand shape or mascot-related graphic guides the eye toward the
    final SI-MAUNG logo.

These are conceptual examples, not mandatory fake features. Confirm that
each transformation matches the actual app and the assets available.

## Morph quality checklist

-   Establish a recognizable starting state and a recognizable ending
    state.
-   Preserve spatial continuity wherever possible.
-   Use matching positions, anchor points, scale, and alignment.
-   Animate shape, position, scale, opacity, masks, and camera framing
    intentionally.
-   Use appropriate easing: smooth acceleration, decisive motion, and a
    controlled settle.
-   Avoid mushy, slow, shapeless transitions.
-   Avoid sudden teleportation between unrelated positions.
-   Avoid crossfades that masquerade as morphs.
-   Avoid applying the same morph preset to every transition.
-   Avoid extreme overshoot, wobble, or elastic effects unless used
    sparingly for a specific playful moment.
-   Do not deform screenshots or text in ways that damage legibility.
-   Preserve the integrity of the logo and any branded artwork.
-   Make each transition feel synchronized to the music without
    sacrificing readability.

Use a mix of carefully chosen transitions: shape morphs, masked reveals,
match cuts, scale transitions, UI-to-UI continuity, kinetic typography,
and occasional directional wipes. Variety should feel coherent, not
random.

## Technical implementation

Inspect the current renderer and choose the strongest reliable
implementation available. If using HTML/CSS/JS, React, SVG, Canvas,
WebGL, Remotion, or another animation framework, use it only if it
improves quality and remains maintainable. Do not change the entire
stack just for novelty.

If a true vector morph is technically inappropriate for a particular
pair of elements, use a well-designed masked transformation or match cut
rather than a broken or distorted morph. Prioritize perceived quality
over using a specific technique.

Build reusable animation primitives for common transitions, but do not
make every scene look identical. Use consistent timing/easing tokens and
document them.

------------------------------------------------------------------------

# 7. Story Structure: Approximately 90 Seconds, Vertical 9:16

Target a **roughly 90-second** video unless the current project or
render constraints make that impractical. Aim for a compelling
short-form product showcase, not a slow tutorial. Use a 1080 × 1920
output when supported. If the current workflow uses a different
resolution, inspect it and choose a high-quality vertical format
suitable for Reels.

The exact scene timing should be adapted to the music and actual UI, but
the overall story should follow this structure:

## Act 1 --- Hook and identity (0--8 seconds)

Goal: catch attention immediately and establish the financial problem.

-   Open with an energetic visual hook tied to money tracking or the
    feeling of wondering where money went.
-   Use concise kinetic typography, not narration.
-   Reveal SI-MAUNG's identity quickly.
-   Introduce the mascot/brand tastefully if a suitable asset exists.
-   Avoid a long logo intro or slow fade from black.
-   Keep the first message readable and simple.

Possible copy direction (adapt, do not cram all of this onto one
frame): - "Uang ke mana, ya?" - "Kenalan dengan SI-MAUNG" - "Catat.
Pantau. Kelola."

Use original wording if it makes the story stronger. Avoid claiming the
app solves problems it does not actually solve.

## Act 2 --- The product reveal (8--18 seconds)

Goal: reveal the real app in an attractive, satisfying way.

-   Show the actual SI-MAUNG interface.
-   Use a controlled camera move, mask, or morph to bring the app into
    focus.
-   Give the app screen enough time and scale to be recognizable.
-   Use no more than one primary headline at a time.
-   Establish the design language that will continue through the video.

## Act 3 --- Transactions and voice input (18--35 seconds)

Goal: demonstrate how users can record incoming and outgoing money.

-   Show genuine transaction-related UI.
-   Demonstrate voice-based transaction recording only if this feature
    works in the actual app.
-   Since the video has no voiceover, voice input must be communicated
    visually with a microphone icon, short on-screen label, waveform
    animation, or a clear UI demonstration.
-   Do not include spoken audio from the app.
-   Keep the voice-input animation clear and believable; do not imply a
    transaction was successfully processed unless the app actually
    demonstrates that state.
-   Transition naturally from voice input into a real transaction
    summary.

Potential concise labels: - "Catat pemasukan" - "Catat pengeluaran" -
"Cukup lewat suara" Use only the lines that best fit the composition.

## Act 4 --- Dashboard and spending insights (35--52 seconds)

Goal: show that users can understand their financial activity, not just
record it.

-   Show the real dashboard and available transaction summaries.
-   Use clear, attractive emphasis on genuine metrics or chart
    components.
-   Animate charts with data-aware motion: bars grow from the baseline,
    lines draw along their path, and values settle in place.
-   Do not invent financial data or make unrealistic performance claims.
-   Use sample/demo data only if it is clearly appropriate and not
    presented as real customer data.
-   Do not cover the actual interface with decorative charts that
    obscure the app.

## Act 5 --- Savings goals and broader usefulness (52--68 seconds)

Goal: communicate that SI-MAUNG helps users stay aware of financial
goals.

-   Show the actual savings-goal feature if present and functional.
-   Make progress animation satisfying but not misleading.
-   Use a visual transition that feels like a natural continuation of
    the dashboard.
-   Give the viewer a clear moment to understand the feature.
-   Do not show a feature that the real application does not have.

## Act 6 --- Cohesive feature recap (68--78 seconds)

Goal: reinforce the main value in a memorable, quick sequence.

-   Use a short, rhythmically edited recap of the strongest verified
    features.
-   Keep the number of elements per frame low.
-   Use purposeful cuts and transitions synchronized to musical accents.
-   Avoid turning this into a wall of text or a fast sequence that is
    impossible to read.
-   Maintain a consistent type scale, spacing, and motion style.

Possible recap: - "Catat transaksi" - "Pantau pengeluaran" - "Atur
tujuan tabungan" Only use verified capabilities and the clearest
wording.

## Act 7 --- Brand and CTA (78--90 seconds)

Goal: end with a clear, attractive call to action that people can
actually use.

-   Create a calm-enough but still energetic final hero composition.
-   Show the SI-MAUNG brand/logo clearly.
-   Display the exact URL: `si-maung.vercel.app`
-   Include a working QR code that points to
    `https://si-maung.vercel.app/`.
-   Include a short on-screen instruction such as "Scan QR untuk
    mencoba" or "Link di bio".
-   Leave the QR code visible long enough to scan comfortably---ideally
    several uninterrupted seconds.
-   Ensure the QR code is large, high contrast, unobstructed, and not
    animated in a way that makes scanning unreliable.
-   Do not put particles, text, glows, UI cards, or the mascot over the
    QR code.
-   Do not fade the QR code away too quickly.
-   End on a deliberate musical resolution with a clean final frame.

The QR code must be generated from the exact URL and tested by decoding
it from the final rendered video frame. Do not use a decorative QR-like
graphic. If a verified QR-generation library or tool is available, use
it. If not, generate a standards-compliant QR code through a reliable
local method and validate it. Preserve the QR source file in the assets
folder.

------------------------------------------------------------------------

# 8. On-Screen Copy and Typography

The video is silent except for instrumental music and sound effects. All
explanatory copy must be on screen.

## Copy rules

-   Use Indonesian that feels natural, current, concise, and easy to
    understand.
-   Prefer short phrases over long paragraphs.
-   Keep one main message per scene.
-   Use correct spelling and consistent capitalization.
-   Avoid unnecessary jargon.
-   Avoid unsupported claims such as "pasti hemat", "langsung kaya", or
    guaranteed financial outcomes.
-   Avoid overly salesy or exaggerated language.
-   Keep punctuation and emoji usage deliberate. Do not sprinkle emojis
    everywhere.
-   Use text as part of the motion design, not as subtitles for a
    nonexistent narrator.

## Typography rules

-   Choose a clean, modern font available locally or legally usable.
-   Check font files and licensing. Avoid silently depending on a remote
    font at render time.
-   Establish a hierarchy for headline, supporting copy, labels, and
    URL.
-   Keep all important text readable at phone size.
-   Use adequate contrast and comfortable line spacing.
-   Avoid long lines near the frame edges.
-   Avoid text scaling so much that it becomes blurry.
-   Keep text crisp throughout movement.
-   Do not use more than two font families unless there is a strong,
    documented reason.
-   Avoid excessive all-caps, artificial letter spacing, and generic
    "tech" styling.
-   Make text entrances and exits intentional; no random letters flying
    in without a reason.

## Legibility QA

Inspect every scene at actual 1080 × 1920 playback size and at a reduced
mobile-preview size. Any important phrase that cannot be read
comfortably should be shortened, enlarged, slowed down, or given a
cleaner background.

------------------------------------------------------------------------

# 9. Product Accuracy and UI Integrity

The video must showcase the real SI-MAUNG product.

-   Inspect the application before choosing which features to show.
-   Use actual screenshots, real app states, or authentic screen
    captures wherever possible.
-   Do not invent new UI features to make the video look impressive.
-   Do not fake a successful voice transaction if the feature is not
    functioning.
-   Do not create fictitious user reviews, testimonials, or real-user
    stories.
-   Do not reveal personal financial information or credentials.
-   If using demo data, use clearly fictional, sensible data and ensure
    it is not mistaken for a real person's data.
-   Avoid displaying secrets, API keys, environment variables, internal
    paths, debugging information, or private user information.
-   Do not put real account credentials into scripts, prompts, render
    logs, or video assets.
-   Avoid browser chrome, OS notifications, editor panels, cursor
    trails, and unrelated UI in final captures unless intentionally
    designed.

If a real UI element is too small to read in a full-screen app capture,
isolate it in a clean close-up. Keep the transition visually connected
to the original screen so the viewer understands it is part of the same
product.

------------------------------------------------------------------------

# 10. Production Architecture and File Organization

Work in the existing repository and preserve the existing application.
All motion-video production assets and scripts should be organized under
the root-level `motion/` directory unless the existing project
architecture has a clear reason to differ.

Do not break the SI-MAUNG app, rewrite unrelated application code, alter
authentication, change database schema, or modify production
functionality merely to produce a video.

Suggested organization (adapt to the current project; do not duplicate
files unnecessarily):

``` text
motion/
├── CLAUDE.md
├── PRODUCTION_AUDIT.md
├── README.md
├── ASSET_LICENSES.md
├── package.json                  # only if a separate motion package is appropriate
├── src/                           # animation and scene source
├── public/
│   ├── audio/
│   ├── images/
│   ├── fonts/
│   └── qr/
├── scripts/                       # capture, render, validation helpers
├── renders/
│   ├── preview/
│   └── final/
├── qa/
│   ├── storyboard.md
│   ├── scene-checklist.md
│   ├── render-report.md
│   └── contact-sheet/
└── logs/
```

Use sensible names and avoid creating a needless forest of folders.
Store large renders and intermediate files logically. Do not overwrite a
good prior render without retaining a backup or versioned copy.

Keep the motion workflow reproducible. Document exact commands to
install dependencies, preview scenes, render previews, render the final
export, and run QA. Keep secrets out of source control.

------------------------------------------------------------------------

# 11. Technical Quality and Render Settings

Inspect available hardware and tooling before selecting settings. Prefer
a reliable, reproducible render over an ambitious technique that
repeatedly fails.

## Video

-   Aspect ratio: 9:16 vertical.
-   Preferred final resolution: 1080 × 1920.
-   Preferred frame rate: 30 fps, unless the existing workflow or design
    justifies another standard frame rate.
-   Target duration: approximately 90 seconds.
-   Format: MP4.
-   Video codec: H.264 where supported for compatibility.
-   Pixel format: broadly compatible `yuv420p` where supported.
-   Use a sensible high-quality bitrate or quality setting; do not use a
    tiny bitrate that creates banding, blur, or artifacts.
-   Ensure the exported file plays correctly in common mobile players.
-   Avoid variable frame-rate problems where the pipeline can produce
    constant frame rate.
-   Avoid accidental black frames, corrupted frames, flickering, or
    unexpected still sections.
-   Make sure the file has the correct orientation and aspect ratio.

## Audio

-   Instrumental music only, with tasteful SFX.
-   No voice track.
-   Ensure audio is synchronized with the video.
-   Avoid clipping, abrupt starts, abrupt cuts, and accidental silence.
-   Ensure the final audio does not end mid-beat or cut off an important
    musical phrase.
-   Use a sensible, consistent loudness level for social media.
-   Verify that the exported audio stream is present, audible, and
    correctly mixed.

## Rendering discipline

-   Create a short preview first to validate the pipeline.
-   Render the complete video at a reasonable preview quality before the
    final high-quality render.
-   Do not render the full video repeatedly without inspecting what
    failed.
-   Use logs and deterministic commands.
-   If a render fails, diagnose the cause, fix it, and retry.
-   Never mark a render as successful solely because a command exited
    without an obvious error.
-   Verify the actual output file exists and has plausible duration,
    resolution, frame rate, and audio stream.
-   Keep a final render report.

------------------------------------------------------------------------

# 12. Iterative Review: Watch It, Fix It, Watch It Again

A video is not finished when the render command completes. It is
finished when the actual rendered video has been inspected and the
issues have been fixed.

Use this loop:

1.  Produce a storyboard/timing map.
2.  Build the animation.
3.  Render a short sample containing the most complex transition.
4.  Inspect that sample for visual collisions, text legibility, morph
    quality, and frame artifacts.
5.  Render the full video at preview quality.
6.  Extract representative frames from every scene and transition.
7.  Build a contact sheet or equivalent scene overview.
8.  Inspect the contact sheet and individual frames at full resolution.
9.  Watch the complete preview at normal speed with audio.
10. Watch again specifically for pacing, transitions, awkward pauses,
    audio quality, and CTA readability.
11. Create a concrete issue list.
12. Fix the issues in the source, not by hiding them in documentation.
13. Render again.
14. Repeat until all mandatory acceptance criteria pass.
15. Render the final high-quality export.
16. Re-run the technical and visual checks on the final file itself.

If a human review is available, prepare the preview and contact sheet
for that review, but do not depend on human availability to perform your
own QA.

## Inspect frames at these points

-   Opening hook
-   Every major scene entrance and exit
-   Every morph transition
-   Any scene with multiple UI elements
-   Voice-input visual demonstration
-   Dashboard/chart close-up
-   Savings-goal scene
-   Feature recap
-   Final logo and QR code
-   First frame, last frame, and several frames around the final audio
    fade/ending

Extract frames at transition boundaries, not just at scene centers. Many
collisions only appear during animation.

------------------------------------------------------------------------

# 13. Automated and Manual QA

Create validation scripts where practical.

## Automated checks

At minimum, validate:

-   Final video exists and is not suspiciously small.
-   Duration is close to the target.
-   Resolution and aspect ratio are correct.
-   Frame rate is as expected.
-   Audio stream exists.
-   Audio is not completely silent.
-   There are no unexpected blank/black frames.
-   QR code can be decoded from a clean final frame and resolves to the
    exact intended URL.
-   Required URL is present and legible in the CTA scene.
-   No debug labels, temporary placeholders, or rendering errors remain
    in the export.
-   The final video does not contain a narration/voiceover track. If
    audio analysis tools are available, use them to check for
    speech-like audio; do not assume that the absence of a separate
    track guarantees no speech.

Automated visual overlap detection is imperfect. Combine it with
frame-by-frame visual inspection. If a reliable image-analysis or
bounding-box approach is practical, use it to flag text and UI regions
that collide, but do not trust a simplistic detector as the only QA
method.

## Manual acceptance checklist

-   [ ] There is absolutely no voiceover, narration, TTS, or spoken
    dialogue.
-   [ ] The music is energetic, upbeat, enjoyable, and appropriate to
    the product.
-   [ ] Music starts quickly and does not feel sleepy or generic.
-   [ ] SFX support the music rather than cluttering it.
-   [ ] Every scene has one clear focal point.
-   [ ] No accidental text, card, logo, mascot, or UI overlaps.
-   [ ] All important text stays inside safe margins.
-   [ ] Typography is crisp, readable, and consistent.
-   [ ] The UI shown is authentic and the features are verified.
-   [ ] Morph transitions feel purposeful, smooth, and polished.
-   [ ] No morph damages text, logo, or interface readability.
-   [ ] Motion has rhythm and variety without becoming chaotic.
-   [ ] There are no unexpected jumps, flickers, or remnants from prior
    scenes.
-   [ ] QR code is authentic, unobstructed, tested, and points to the
    correct URL.
-   [ ] CTA remains on screen long enough to scan the QR code.
-   [ ] The final frame and music ending feel deliberate.
-   [ ] Final MP4 is playable, correctly oriented, and has audio.
-   [ ] All deliverables and reproduction steps are documented.

Do not check a box just to complete the list. If any mandatory item
fails, fix it and re-render.

------------------------------------------------------------------------

# 14. Performance and Efficiency

Take the time needed to achieve a strong result, but spend that time
intelligently.

-   Do not rush the art direction.
-   Do not overengineer simple scenes.
-   Render short samples before expensive full renders.
-   Cache reusable assets and pre-render expensive components when
    appropriate.
-   Keep project scripts understandable.
-   Prefer a small number of excellent transitions over dozens of
    mediocre effects.
-   Avoid unnecessary dependencies and unexplained toolchain changes.
-   Do not modify the app's production dependencies unless absolutely
    necessary.
-   Keep the video build isolated enough that the main app remains
    healthy.

If you hit a technical limitation, choose the best dependable
alternative and document the trade-off. Never silently reduce the
quality target or introduce voiceover as a workaround.

------------------------------------------------------------------------

# 15. Final Deliverables

At the end, provide:

1.  **Final video:** a high-quality vertical MP4 in
    `motion/renders/final/`.
2.  **Preview video:** a smaller/faster preview in
    `motion/renders/preview/`.
3.  **Source project:** editable animation source, scene components,
    scripts, assets, and configuration.
4.  **Music and SFX:** source files or clearly documented
    references/licenses, with no voiceover.
5.  **QR asset:** original QR image and validation result.
6.  **Thumbnail/cover:** a visually strong 9:16 or suitable cover image
    consistent with the video.
7.  **Storyboard/timing map:** scene-by-scene description with timing
    and key transitions.
8.  **Production audit:** issues found in the prior output and how they
    were corrected.
9.  **QA report:** resolution, frame rate, duration, audio checks, QR
    validation, and visual inspection results.
10. **README:** exact commands for previewing, rendering, and validating
    the video.

Use clear file names, for example:

-   `SI-MAUNG-Product-Reel-Final.mp4`
-   `SI-MAUNG-Product-Reel-Preview.mp4`
-   `SI-MAUNG-Reel-Cover.png`
-   `SI-MAUNG-QR.png`

If a deliverable cannot be produced, say so explicitly and explain the
exact blocker. Do not claim a file exists unless it actually does.

------------------------------------------------------------------------

# 16. Final Report Format

When finished, report:

-   What you inspected and what the previous output did wrong.
-   The creative direction and scene structure implemented.
-   Confirmation that there is **no voiceover**.
-   Music source/creation method and licensing notes.
-   How morph transitions and collision prevention were improved.
-   Final video path, preview path, cover path, and source path.
-   Verified duration, resolution, frame rate, codec, and audio status.
-   Whether QR decoding was tested and the decoded URL.
-   QA checks passed and any remaining known limitations.
-   Exact commands to reproduce the preview and final render.

Be truthful and specific. Do not write "everything is perfect" as a
substitute for evidence.

------------------------------------------------------------------------

# 17. Operating Instructions to Claude

1.  **Begin by inspecting the repository and existing `motion/`
    workflow.**
2.  Read this entire brief before making changes.
3.  Make a concrete production plan, then implement it.
4.  Do not stop after giving recommendations or writing a storyboard.
5.  Do not ask the user to make routine design decisions that you can
    responsibly make yourself.
6.  If a truly blocking choice arises, choose the safest high-quality
    default and document it rather than stalling.
7.  Do not add voiceover under any circumstance.
8.  Do not make the screen busier just to make it look more "advanced."
9.  Do not call a transition a morph unless it genuinely creates a
    convincing visual transformation.
10. Do not declare the job complete before inspecting the rendered
    result.
11. Fix all critical issues found during QA.
12. Keep the main SI-MAUNG application intact.
13. Preserve source assets and avoid destructive operations.
14. Do not expose secrets, credentials, or private data.
15. Use only legitimate, properly licensed assets.
16. Deliver a real, rendered, tested video---not merely source code that
    might theoretically render.

## The final creative test

Before declaring the work complete, ask:

-   Does the first second make the viewer want to keep watching?
-   Is the music genuinely energizing?
-   Can the viewer understand each feature without anyone speaking?
-   Does every transition feel intentional?
-   Is every scene clean, balanced, and readable?
-   Are the morphs noticeably more refined than the previous attempt?
-   Does the pacing feel professionally edited rather than automatically
    generated?
-   Is the final QR code easy to scan?
-   Would this feel credible as the official launch reel for SI-MAUNG?

If the answer to any of these is no, revise the work and review it
again.

**The goal is not maximum effects. The goal is maximum craft: a clear,
joyful, high-energy, cohesive, technically reliable SI-MAUNG product
film with zero voiceover and zero accidental visual collisions.**
