---
name: experience-review
description: Review a rendered website or interface against its product and identity brief, with evidence-based usability, visual hierarchy, and customer-journey findings. Use for experience audits or persona-based product testing across apps and games, not authorship detection or automatic redesign.
---

# Experience review

Inspect the actual experience before judging it. Establish the audience, intended action, approved identity, release status, requested scope, and source revision. Record the skill revision and brief revision, using unknown when unavailable. A screenshot supports visual observations; it does not prove links, keyboard behavior, delivery, or responsiveness.

## Route material site updates automatically

When reviewing or preparing a local release candidate for a new niche site or
a material change to its theme, palette, illustrations, or layout, run the
[offline visual router](scripts/route_visual_review.py) from the existing local
check or handoff. It uses the exact baseline and candidate revisions; it never
renders, calls a model, spends, or deploys. For example:

```sh
python /path/to/experience-review/scripts/route_visual_review.py \
  --repo . --base BASE_SHA --head CANDIDATE_SHA --route / --route /compare/
```

Use the changed customer-facing paths, without credentials or tokens. The
router lists planned route/width pairs (default 390px and 1280px). Add
in-page anchors, dialogs, and other states as capture steps in the same
review record; URL fragments are deliberately not router inputs. Use `--new-site` when there is no comparable baseline;
a missing prior render is not a failed or fictitious comparison.
Use `--material-visual-change` when a confirmed change is hidden in a component,
data, or design input. A `triage` result means inspect uncertain impact and
record the disposition; `not_triggered` means no signal found, not visual
acceptance. A consumer opts in by adding this call to its existing local
checks; the toolkit does not change its CI, pins, or release authority.

For `compare`, use the existing render path to capture the paired exact builds
at the same routes, widths, states, and renderer settings. Record any unavailable
comparison explicitly. Submit paired captures to the existing
[Vision Second Opinion](../vision-second-opinion/SKILL.md) lane with its fixed
rubric and an authorized independent vision reviewer. Measure contrast
separately. Exercise the relevant traveler or shopper path separately, such as
direct entry → compare → offer/disclosure or book/action, without purchasing or
sending a live form. Record which checks ran and which remain unverified in the
current acceptance record. This routing does not invent a new manual approval
or waive an existing one.

## Inspect the relevant journey

Use the available browser or rendering tools and follow navigation and direct-entry paths. Select only relevant references:

- [Publisher sites](references/publisher-sites.md): a portfolio with products at different release stages.
- [Product pages](references/product-pages.md): audience, value, availability, and conversion paths.
- [Interactive experiences](references/interactive-experiences.md): state, feedback, help, input, and return paths.
- [Product-testing personas](references/product-testing-personas.md): reusable behavior lenses, accessibility/context overlays and app/game scenarios. Use when persona-based coverage is requested or would address a specific audience risk, not for every small correction.
- [Operational status](references/operational-status.md): public health claims, incident states, and private measurement views.
- [Production acceptance](references/production-acceptance.md): a requested production-quality decision, material visual/game-art change, or owning-project acceptance gate. It is not required for every small edit.

Compare with approved identity decisions and the project's voice brief. Review hierarchy, product differentiation, availability labels, action semantics, responsive layouts, and applicable accessibility behavior. Inspect desktop and narrow renders when available. Test focus, keyboard paths, labels, contrast, reduced motion, and error states only where tools and authorization permit; describe exactly what was measured or exercised. If rendering is unavailable, provide a source-only review and leave visual conclusions unverified.

For a stateful experience, inspect starting, active, paused or overview, and recovery states separately. Compare the controls shown with actions that actually work in each state, including keyboard focus and touch affordances. When a released experience, canonical source, and candidate build differ, identify each exact revision or artifact and test the relevant journey in each; a source diff does not establish what visitors receive. Follow the [interactive experience reference](references/interactive-experiences.md) for the bounded state and artifact comparison.

For persona-based testing, select lenses from the product's actual audience and requirements; record simulated analysis, scripted execution, agent-operated UI and human sessions separately. Use the owning test/finding record rather than creating a parallel gate. Personas never supply missing human evidence or authorize real-world actions.

Do not submit live forms, make purchases, alter settings, or publish content without task authorization. Use local fixtures for destructive or externally visible states. Never infer delivery from a submit button, a public release from a marketing page, or privacy compliance from the absence of an obvious analytics script.

## Check the intended feeling and the text load

If the brief names the feeling a key moment should leave (fear, relief, delight, calm), check whether the rendered moment delivers it and record what carries it: pacing, sound, light, wording or a reveal. A moment that is clear but flat is a finding when the brief asks for a feeling; classify it as a hypothesis unless a human session or a stated test supports it. If the brief names no feeling, ask for one rather than invent it.

Count the on-screen words on each screen or state you inspect. Flag paragraphs of instructions where an icon, a visual cue or learning by doing would carry the same meaning, and prefer cutting words to patching long copy for wrapping and scaling. Keep accessibility labels, captions and legally required text.

## Use evidence suited to each medium

For each relevant journey, identify the visual, audio and synchronized feedback
that carry the product's meaning. Before accepting a lane, inspect the final
artifact with an available, authorized capability that can actually perceive that
medium: a vision-capable reviewer for captured renders, and an audio-capable
reviewer or human listener for recorded sound. Do not infer perceptual quality
from source, transcripts, event logs, waveforms or file presence alone.

Check that the capture path retains the relevant output, using an authorized
known-good fixture or a direct comparison where available. A silent audio track,
black frame or dropped cue may be a recording or routing problem. Record that
sanity check before attributing missing or distorted media to the product; if
capture integrity is unresolved, keep the product finding inconclusive.

For visuals, inspect the intended sizes, meaningful states and transitions. For
audio that exists or is promised, sample representative ambience, music, speech
and action/error cues as applicable; assess intelligibility, balance, abrupt or
missing cues, repetition and timing against the brief. Check supported mute,
volume and interruption behavior and necessary non-audio alternatives. Inspect
synchronized audiovisual evidence when judging cue timing or cause and effect;
a detached sound asset does not establish runtime playback. Do not add sound to
an intentionally silent product or require irrelevant sensory checks.

Record the artifact, capture provenance, device/output context, clip timestamps
or frames inspected, actual tools/capabilities, reviewer type and model/version
only when verifiable. Distinguish measured signal checks from perceptual findings
and source predictions. Mark unavailable media, capture or review capabilities
unverified, with the smallest next check. Do not install tools, use paid services,
upload media or expand data sharing without authorization. Multiple persona
prompts do not imply multiple models or independent listeners. Reuse the owning
acceptance record; this adds evidence coverage, not another release gate or a
guarantee of quality, enjoyment or accessibility.

## Report useful findings

For each actionable finding, provide the URL or component, source file when verified, observed evidence, consequence for the visitor, classification, proposed correction, and testable acceptance criterion. Classify findings as defect, strategic tradeoff, aesthetic preference, or hypothesis; do not disguise preference as a failure. Use the owning project's severity scale. If it has none, prioritize critical broken journeys or exposure as P0, important usability/clarity problems as P1, and optional refinements as P2. Do not manufacture findings or numerical quality scores.

State what works and should remain. Separate observed facts from inferred causes and proposed changes. Include coverage and untested states. A passing automated check is not accessibility certification; clicks are not demand or purchases; a polished forecast interface is not accuracy evidence. Do not invent uplift, customers, measurements, or test results.

When an acceptance decision is required, make it explicit and bounded to the
artifact, brief and inspected scope. A technically correct export can still need
visual rework; a restrained design can meet its brief without more decoration.
Do not turn "no findings" in one review lane into whole-product approval.

Recommend the smallest correction supported by the findings. Prose revisions can use an available editorial skill and the project voice brief, but this review remains independently usable. Record affected revisions so later changes can invalidate the relevant findings without pretending that an old report covers new work.
