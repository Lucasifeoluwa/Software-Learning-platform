# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One primary user: the owner, working through the curriculum for their own mastery of TypeScript, then Next.js, then NestJS. They study in focused sessions, return often, and care a great deal about how the product looks and feels; design quality matters to them at least as much as content.

## Product Purpose

An interactive learning platform that takes a learner from TypeScript fundamentals into real Next.js application patterns and then backend architecture with NestJS. It teaches through short lessons, visual explanations, runnable examples, real-compiler type challenges, quizzes, and visible progress, rather than documentation-style reading. Success means the owner reaches genuine mastery and wants to come back to it.

## Positioning

- Mastery, not coverage: every module is built out (no "coming soon"), each track ends in a final, missed quiz questions return in review until they are answered correctly twice in a row, and lessons complete only when the quiz is passed and every type challenge compiles.
- One guided path: TypeScript → Next.js → NestJS as a single sequence with visible progress, XP, streaks, and achievements.

## Operating Context

- Learning unit: Track → Module → Lesson. A lesson is concept/code/visual blocks, a "make it compile" type challenge (real strict TypeScript in a browser worker), and a quiz. Next.js and NestJS challenges declare trimmed framework APIs in a prelude.
- Tutor (`/tutor`): placement, one question at a time, levels 0-5 per chapter, spaced review, final assessment. Fixed questions decide every level. Optional AI feedback on the learner's own explanations (Groq's free plan) never does. Its levels are separate from XP and completion.
- Routes: home, tutor, learn (tracks), track, module, lesson, dashboard, progress, review, achievements, projects, notes, sign-in.
- Per-module notes in a right-hand side panel on module and lesson pages, downloadable as .txt / Word, with all notes exportable as one PDF.
- Works signed out (browser storage) and signed in (NestJS API + Postgres); sign-in merges browser progress into the account.

## Capabilities and Constraints

- Next.js 16 App Router in `apps/web`, plain CSS with custom properties in `src/app/globals.css` (no Tailwind or component library); content in `packages/learning-content`.
- Curriculum: 3 tracks, 30 modules, 43 lessons, all available.
- XP: a lesson's quiz XP plus 30% of lesson XP for its challenges; completion and XP rules live in `packages/shared` and must not be changed by design work.
- UI verification happens through build, typecheck, tests, and the Impeccable detector; the owner asked not to drive a browser for checks.

## Brand Commitments

- Name: Software Learning Platform (mark "SL").
- Binding: light background with dark text (the owner explicitly asked to replace the dark theme with white backgrounds and black text).
- Binding: pages use the full available width, with no centered max-width container.

## Evidence on Hand

- Real curriculum content (43 lessons with quizzes and verified challenges) and real progress data from the learner's own use.
- No testimonials, user counts, or external proof exist; do not fabricate any.

## Product Principles

1. Mastery over coverage: every element should help the learner prove understanding, not just consume content.
2. The path is the product: always make it obvious where the learner is and what comes next.
3. Doing beats reading: challenges, quizzes, and runnable examples are the center of a lesson, not decorations on it.
4. Built for return visits: progress, review, and notes should reward coming back.
