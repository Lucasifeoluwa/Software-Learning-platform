---
name: Software Learning Platform
description: A TypeScript, Next.js and NestJS curriculum set like a living language specification.
colors:
  paper: "#ffffff"
  wash: "#f5f6f9"
  wash-strong: "#eceef3"
  ink: "#15171c"
  ink-2: "#3c414b"
  ink-3: "#5c6370"
  rule: "#e1e4ea"
  rule-strong: "#c3c8d1"
  normative: "#1d3fae"
  normative-deep: "#142e85"
  normative-wash: "#eef2fc"
  normative-line: "#b9c7f0"
  nonconform: "#b8321b"
  nonconform-wash: "#fcf0ed"
  nonconform-line: "#efc3b9"
typography:
  cover:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3.2rem, 8.4vw, 6rem)"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "-0.04em"
    fontVariation: "'wdth' 78"
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.6rem, 5.6vw, 5.6rem)"
    fontWeight: 800
    lineHeight: 0.94
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 82"
  part:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 3.4vw, 3rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.45rem, 2vw, 1.85rem)"
    fontWeight: 780
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 90"
  lede:
    fontFamily: "Source Serif 4, Charter, Sitka Text, Georgia, serif"
    fontSize: "clamp(1.15rem, 1.5vw, 1.35rem)"
    fontWeight: 400
    lineHeight: 1.55
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 750
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Source Serif 4, Charter, Sitka Text, Georgia, serif"
    fontSize: "1.15rem"
    fontWeight: 400
    lineHeight: 1.68
  secondary:
    fontFamily: "Source Serif 4, Charter, Sitka Text, Georgia, serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.55
  ui:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  ui-small:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.45
  meta:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 550
    lineHeight: 1.4
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "12.5px"
    fontWeight: 650
    lineHeight: 1.4
  number:
    fontFamily: "JetBrains Mono, Cascadia Code, Consolas, monospace"
    fontSize: "0.62em"
    fontWeight: 600
    lineHeight: 1
  code:
    fontFamily: "JetBrains Mono, Cascadia Code, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  none: "0px"
  inline-code: "3px"
  full: "50%"
spacing:
  gutter: "clamp(20px, 3.4vw, 56px)"
  measure: "46rem"
  rail: "30px"
  clause-margin: "5.5rem"
components:
  action-primary:
    backgroundColor: "{colors.normative}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "44px"
  action-primary-hover:
    backgroundColor: "{colors.normative-deep}"
    textColor: "{colors.paper}"
  action-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 18px"
    height: "44px"
  choice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 14px"
  choice-chosen:
    backgroundColor: "{colors.normative-wash}"
    textColor: "{colors.ink}"
  conformance-stamp:
    backgroundColor: "{colors.normative}"
    textColor: "{colors.paper}"
    padding: "12px 16px"
  code-pane:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "46px"
---

# Design System: Software Learning Platform

## Overview

**Creative North Star: "The Living Specification"**

The curriculum is set like a language standard in the W3C and ECMA tradition. Tracks are Parts (I, II, III), modules are numbered chapters, lessons are sections (§3.2), and a lesson's blocks are numbered clauses (3.2.1) with a deep link on each number. A section's compiler test is its conformance test: when the real compiler accepts the learner's code, the page stamps it. The frame carries the world (masthead, status rail, section numbers, contents with dotted leaders, clause margin). The reading column stays calm: a serif at a real measure on white.

Density is that of a reference document rather than a marketing page: hairline rules instead of cards, tables and contents instead of tiles, prose sentences instead of metric blocks. Pages use the full width; the measure limits the reading column, not the page.

**Key Characteristics:**
- White ground, near-black ink, hairline rules, square corners.
- One normative ultramarine for numbers, links, marks and the primary action; vermilion only for errors and misses.
- Steep type scale: condensed heavy Archivo titles over a Source Serif reading column, JetBrains Mono for numbers and code.
- Every section, clause and question is numbered, and the number is a link.
- Progress is shown as marks (open, half, complete, flag), not colored chips.

## Colors

A restrained palette: cool neutrals plus one committed ink, with a second ink reserved for non-conformance.

### Primary
- **Normative Ultramarine** (`normative`): section and clause numbers, links, conformance marks, the primary action, the active nav underline, the status rail at complete, and the passed stamp. `normative-deep` is its hover; `normative-wash` and `normative-line` tint chosen answers, passed results and in-progress states.

### Secondary
- **Correction Vermilion** (`nonconform`): compiler errors, missed answers, failed results, and form errors only. Always paired with its wash and line tints, never used decoratively.

### Neutral
- **Paper** (`paper`): every page ground. Binding: the product owner requires a white background with dark text.
- **Wash / Wash Strong** (`wash`, `wash-strong`): code figures, the rail before a section is started, inline code, meter tracks, row hover.
- **Ink / Ink 2 / Ink 3** (`ink`, `ink-2`, `ink-3`): body and titles, secondary prose, meta and labels. All three pass 4.5:1 on paper.
- **Rule / Rule Strong** (`rule`, `rule-strong`): hairlines between rows and clauses; control borders and dotted leaders.

### Named Rules
**The One Ink Rule.** Ultramarine is the only accent; anything that is not a number, a link, a mark, a state or the primary action stays neutral.

**The Vermilion Means Wrong Rule.** Vermilion appears only where something failed. A page with nothing wrong on it has no vermilion.

## Typography

**Display Font:** Archivo (variable weight and width, self-hosted), with Helvetica Neue and Arial fallbacks
**Body Font:** Source Serif 4 (variable, roman and italic, self-hosted), with Charter, Sitka Text and Georgia fallbacks
**Label/Mono Font:** JetBrains Mono (variable, self-hosted) for section numbers, code and data

**Character:** A condensed, heavy grotesk gives the spec its authority at title scale; a sturdy text serif makes long reading comfortable; the mono marks everything that is a number or literal code.

### Hierarchy
Every font size is one of twelve steps, exposed as `--text-*` custom properties in `globals.css` (label 12.5px, meta 13.5px, ui-small 14px, ui 15px, secondary 1.05rem, body 1.15rem, title 1.35rem, lede, headline, part, display, cover). Use a step; never set a one-off size.

- **Display** (800, clamp(2.6rem, 5.6vw, 5.6rem), 0.94, width 82%): page and section titles; the cover title reaches 6rem at 78% width.
- **Headline** (780, clamp(1.45rem, 2vw, 1.85rem), 1.15, width 90%): clause headings, with the clause number set in mono beside them in the margin.
- **Title** (750, 1.35rem, 1.2): section entries, pager targets, note and achievement titles.
- **Body** (400, 1.15rem, 1.68, max 46rem): the reading column, ledes (1.15–1.35rem, ink-2), question prompts and explanations.
- **UI** (600, 15px): navigation, buttons, tables, meta lines.
- **Label** (650, 13px): table headers, figure captions, status text. Never uppercase-tracked, except the rotated status rail.

### Named Rules
**The Serif Reads, the Grotesk Speaks Rule.** Running text is always Source Serif; titles, controls and data are always Archivo; mono is only for numbers and code.

**The Numbers Carry Meaning Rule.** A number appears only when its sequence tells the reader something (§3.2, Part I, Q2, Step 3), and every section number is set in mono ultramarine.

## Layout

Full width with a fluid gutter (`gutter`), no centered page container. The lesson page is a four-column grid: the status rail (`rail`), the chapter contents (240–300px, sticky), the main column, and the standing panel (220–270px, sticky). Inside the main column each clause is a sub-grid: a 5.5rem number margin, the 46rem reading measure, and a remaining column that figures and the compiler test may extend into (max 62rem).

Below 1440px the standing panel moves above the main column as a horizontal strip. Below 1080px everything stacks: the rail hides, the chapter contents become a collapsed disclosure, and clause numbers move above their headings. The open notes panel reserves 444px on the right from 1180px up and hides the standing panel.

Rhythm: more space above a heading than below it; clauses are separated by a hairline and 44px; document openings end 40–64px above the content.

## Elevation & Depth

Flat. Depth comes from rules, tonal wash and the ink border of the active or passed element. The only shadows are functional: a 3px normative-wash focus halo on the editor, inputs and notes field, and the notes panel's soft offset shadow (`-18px 0 40px -24px`) that separates it from the page.

### Named Rules
**The Hairline Rule.** Structure is drawn with 1px rules. A full-ink rule (1px `ink`) marks the start of a list, table or section; `rule` separates its rows.

## Shapes

Square corners everywhere (0px), including focus rings and scrollbar thumbs. The only radii are inline code and keycaps (3px) and full circles (50%) for the radio dot and the achievement seal. Containers are 1px-bordered boxes; there are no cards with shadows, no pills, and no colored side stripes.

## Components

### Buttons
- **Shape:** square (0px), 44px tall, 18px side padding.
- **Primary:** ultramarine fill, white text; hover deepens to `normative-deep` and nudges a trailing arrow 3px right.
- **Secondary:** white with a `rule-strong` border; hover darkens the border to ink.
- **Quiet:** underlined text action for resets and secondary choices.
- **Disabled:** wash fill, `rule` border, ink-3 text.

### Inputs / Fields
- **Style:** square, `rule-strong` border, white ground, 46px tall.
- **Focus:** border turns ultramarine with a 3px normative-wash halo.
- **Error:** vermilion text on vermilion wash with its line border.

### Navigation
- **Masthead:** a 4px ultramarine top bar, the square SL mark, the publication name with its edition line, section links (14px, 600), and the account control. The current page is ultramarine with a 2px underline on the masthead rule. Below 1080px the links become a horizontally scrolling row.

### Section marks (signature)
Open dashed ring (not started), half-filled ring (in progress), ring with check (complete), pennant (you are here). Authored 16px SVG at a 1.5px stroke, colored by state.

### Status rail (signature)
A sticky vertical band at the lesson page's left edge naming the section and its state in rotated mono caps: wash and ink-3 when not started, normative wash and ultramarine in progress, solid ultramarine with white text when complete.

### Compiler test (signature)
A bordered box headed "Compiler test 3.2.4" with its XP reward and state, the goal in serif, read-only and editable code panes with a line gutter, and actions. Problems list as vermilion rows; passing replaces them with the conformance stamp: a solid ultramarine bar ("Passed. tsc --strict reports 0 errors.") that wipes in from the left (clip-path, 620ms, ease-out-expo) while its check mark settles. This is the system's one authored motion moment.

### Review questions
Numbered fieldsets (Q1, Q2) with custom radio choices: chosen rows tint normative-wash; after submit the correct choice is marked with a check and a miss is struck through in vermilion. Results sit in a tinted box with the verdict, score, XP and save state.

### Contents
Parts, numbered chapters and numbered sections with dotted leaders to a right-aligned aside (minutes, count complete), in two balanced columns on wide screens.

## Do's and Don'ts

### Do:
- **Do** number sections, clauses and questions from curriculum order, and make every number a link.
- **Do** keep running text in Source Serif at the 46rem measure, even when the page is full width.
- **Do** show state with the section marks and the status rail, using ultramarine for progress and vermilion only for failure.
- **Do** theme browser surfaces: normative-wash selection, ultramarine caret and 2px focus ring, thin rule-strong scrollbars, tabular figures in data.
- **Do** keep motion to the conformance stamp and short state transitions, and honor reduced motion.

### Don't:
- **Don't** put a small label or eyebrow above a heading; the title and its number carry the hierarchy.
- **Don't** use cards, tiles or big-number metric blocks; use rules, tables, contents and sentences.
- **Don't** introduce a second accent color or a dark theme; the white ground with dark text is a binding product commitment.
- **Don't** use emoji or Unicode glyphs as icons; extend the authored SVG set.
- **Don't** center the page in a max-width container; limit the reading column, not the page.
