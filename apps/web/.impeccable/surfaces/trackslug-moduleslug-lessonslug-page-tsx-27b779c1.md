---
version: 1
slug: "trackslug-moduleslug-lessonslug-page-tsx-27b779c1"
primary_target: "src/app/learn/[trackSlug]/[moduleSlug]/[lessonSlug]/page.tsx"
related_targets: ["src/app/page.tsx","src/app/globals.css"]
---

## Scope

Whole web app (apps/web): home, learn, track, module, lesson, dashboard, progress, review, achievements, projects, notes, sign-in. Primary surface: the lesson page. Visitor mode: Read (lessons, curriculum) with Operate pockets (challenge editor, quiz, notes panel).

## Audience and job

The owner, studying alone in focused sessions on a laptop or desktop, by day and in the evening. Job: work through the next section, prove it (challenge + quiz), and see exactly where they stand in one guided path.

## Constraints

White ground, dark text, full width (binding). Plain CSS tokens in globals.css, no new dependencies, system font stacks (offline builds). XP/completion logic untouched.

## Direction contract

THESIS: The curriculum is a living specification the learner conforms to. Every lesson is a numbered section, every challenge a conformance test the real compiler signs off. Refuses the dark IDE course site with neon accents and card grids, and the bare docs page.

OWN-WORLD: White page, near-black ink, hairline rules, one ultramarine "normative" ink for section numbers, links and the primary action, vermilion only for non-conformance (errors, misses). Grotesk bold titles at a steep scale, serif reading column (Sitka/Charter), mono only for § numbers, code and labels. Spec furniture: status rail, clause numbers with ¶ anchors, Note / Example / Conformance-test blocks, dotted leaders in contents.

STORY: The learner sees where they stand (Part, Chapter, Section, status), reads a calm column, runs the conformance test until tsc reports 0 diagnostics, answers review questions, and follows "Next section".

FIRST VIEWPORT: Left edge: a vertical status rail with the section's state in rotated caps. Left column: sticky contents for the chapter with conformance marks (✓ ◐ —, ⚑ where you stopped). Main: running head "Part I TypeScript › 3 Control flow", a huge "§3.2" in ultramarine mono over the title in heavy grotesk, an Abstract paragraph, a meta line (minutes · XP · status), then clause 3.2.1. Notes tab at the right edge.

FORM: Language-specification document (W3C/ECMA tradition), candidate 1 of 7 on the ordered list (Impeccable's pick, chosen by the user); seed key 380a3727. Raises: marks-not-chips states (cutting bench), strict numbered margin with deep-linkable clauses (orizuru), solid vs hairline for verified vs attempted (provenance ribbon), shouting opener scale (broadside).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

A passed challenge stamps a conformance line under the editor: "Conforms · tsc --strict · 0 diagnostics", and the section's mark in the contents turns to ✓.

## Unresolved

No screenshots: the owner asked that no browser be run, so the finish review works from code and detector output.
