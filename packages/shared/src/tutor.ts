import type { TrackSlug } from "./index.ts";

/*
 * Rules for the Socratic tutor: placement, levels 0-5, one question at a
 * time, and spaced review. Everything here is pure, so the browser and the
 * API apply the same rules and the tests need no DOM.
 *
 * The method follows Jane Street's MIT-licensed socratic-tutor skill
 * (https://github.com/janestreet/agent_skills), adapted to fixed questions:
 * no answer is judged by a model, so every check has one objective answer.
 */

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

/** The narrower question asked after a miss, before the learner tries again. */
export interface TutorProbe {
  prompt: string;
  code?: string;
  choices: string[];
  answer: string;
  /** Shown once the probe is answered. Must not give away the main answer. */
  because: string;
}

/** Devil's advocate: an objection to a correct answer the learner has to rebut. */
export interface TutorObjection {
  claim: string;
  choices: string[];
  answer: string;
}

export interface TutorQuestion {
  /** `"<track>/<module>/<letter>"`. Never reuse an id for a different question. */
  id: string;
  /** "typed" shows no options, so it checks recall instead of recognition. */
  kind: "choice" | "typed";
  /** 1 warm-up, 2 apply it, 3 edge case. */
  tier: 1 | 2 | 3;
  prompt: string;
  code?: string;
  /** Empty for typed questions. */
  choices: string[];
  answer: string;
  /** Other spellings a typed answer may use. */
  accept?: string[];
  explanation: string;
  probe: TutorProbe;
  objection?: TutorObjection;
}

/** One chapter, as something the learner can be good at. */
export interface TutorSkill {
  /** `"<track>/<module>"`. */
  id: string;
  trackSlug: TrackSlug;
  moduleSlug: string;
  title: string;
  questions: TutorQuestion[];
}

/* ------------------------------------------------------------------ */
/* Learner state                                                       */
/* ------------------------------------------------------------------ */

/** What the learner has shown on one question. */
export interface TutorCard {
  questionId: string;
  /** Spaced checks passed in a row, first try and unaided. A miss resets it. */
  streak: number;
  misses: number;
  lastSeenAt: string;
  /** Not asked again (and can't earn anything) before this time. */
  dueAt: string;
}

export interface TutorPlacement {
  trackSlug: TrackSlug;
  at: string;
  /** Skills before the starting point that were never asked about directly. */
  estimated: string[];
  /** Where teaching starts; null when placement ran off the end of the track. */
  startSkillId: string | null;
}

export interface TutorFinal {
  trackSlug: TrackSlug;
  at: string;
  score: number;
  total: number;
}

export interface TutorState {
  version: 1;
  cards: Record<string, TutorCard>;
  placements: Partial<Record<TrackSlug, TutorPlacement>>;
  finals: Partial<Record<TrackSlug, TutorFinal>>;
}

export function emptyTutorState(): TutorState {
  return { cards: {}, finals: {}, placements: {}, version: 1 };
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** After a miss, wait this long so a later pass is recall and not an echo. */
export const RETRY_AFTER_MS = 10 * MINUTE;

/** Gap before the next check, by streak: 1 day, 3 days, 1 week, 3 weeks. */
export const REVIEW_INTERVALS_MS = [DAY, 3 * DAY, 7 * DAY, 21 * DAY];

/**
 * Record one independent check. `clean` means right on the first try with no
 * help. A repeat pass before the card is due says nothing new, so it leaves
 * the streak alone; a miss always counts.
 */
export function recordCheck(state: TutorState, questionId: string, clean: boolean, now: Date): TutorState {
  const previous = state.cards[questionId];
  const at = now.toISOString();
  let card: TutorCard;

  if (!clean) {
    card = {
      dueAt: new Date(now.getTime() + RETRY_AFTER_MS).toISOString(),
      lastSeenAt: at,
      misses: (previous?.misses ?? 0) + 1,
      questionId,
      streak: 0,
    };
  } else if (previous && previous.dueAt > at) {
    card = { ...previous, lastSeenAt: at };
  } else {
    const streak = (previous?.streak ?? 0) + 1;
    const gap = REVIEW_INTERVALS_MS[Math.min(streak, REVIEW_INTERVALS_MS.length) - 1]!;
    card = {
      dueAt: new Date(now.getTime() + gap).toISOString(),
      lastSeenAt: at,
      misses: previous?.misses ?? 0,
      questionId,
      streak,
    };
  }

  return { ...state, cards: { ...state.cards, [questionId]: card } };
}

/* ------------------------------------------------------------------ */
/* Levels                                                              */
/* ------------------------------------------------------------------ */

export type TutorLevel = 0 | 1 | 2 | 3 | 4 | 5;

export const LEVEL_LABEL: Record<TutorLevel, string> = {
  0: "Unaware",
  1: "Heard of it",
  2: "Can follow along",
  3: "Can do with help",
  4: "Independent",
  5: "Can teach it",
};

/** A track is ready for its final assessment when every skill is here. */
export const TARGET_LEVEL: TutorLevel = 4;

export interface SkillStanding {
  level: TutorLevel;
  /** The level comes from placement and hasn't been checked directly. */
  estimated: boolean;
  /** What would raise the level next. */
  next: string;
}

/**
 * Levels are worked out from the evidence each time, never stored, so failing
 * a review lowers the level on its own.
 *
 *   1 seen a question   2 one clean check   3 two clean checks
 *   4 three, at least one typed from memory
 *   5 all of them, including the edge case, one held up on a later day, and
 *     every compiler test in the chapter solved
 */
export function skillStanding(skill: TutorSkill, state: TutorState, compilerTestsSolved: boolean): SkillStanding {
  const cards = skill.questions.flatMap((question) => {
    const card = state.cards[question.id];
    return card ? [{ card, question }] : [];
  });
  const clean = cards.filter(({ card }) => card.streak > 0);
  const typed = clean.some(({ question }) => question.kind === "typed");
  const heldUp = clean.some(({ card }) => card.streak > 1);

  if (cards.length === 0) {
    const estimated = state.placements[skill.trackSlug]?.estimated.includes(skill.id) ?? false;
    return estimated
      ? { estimated, level: 2, next: "Estimated from placement. Answer a question to confirm it." }
      : { estimated, level: 0, next: "Answer a first question." };
  }

  if (clean.length === 0) {
    return { estimated: false, level: 1, next: "Get one question right on the first try." };
  }

  if (clean.length === 1) {
    return { estimated: false, level: 2, next: "Get a second, different question right." };
  }

  if (clean.length === 2 || !typed) {
    return {
      estimated: false,
      level: 3,
      next: typed ? "Get a third question right." : "Get the question you type from memory right.",
    };
  }

  if (clean.length < skill.questions.length) {
    return { estimated: false, level: 4, next: "Clear every question, including the edge case." };
  }

  if (!heldUp) {
    return { estimated: false, level: 4, next: "Pass a review on a later day." };
  }

  if (!compilerTestsSolved) {
    return { estimated: false, level: 4, next: "Solve every compiler test in the chapter." };
  }

  return { estimated: false, level: 5, next: "Keep it by passing reviews." };
}

/** Share of the way to level 5 across a track, 0-100. */
export function overallPercent(levels: TutorLevel[]): number {
  if (levels.length === 0) {
    return 0;
  }

  return Math.round((levels.reduce<number>((sum, level) => sum + level, 0) / (levels.length * 5)) * 100);
}

/* ------------------------------------------------------------------ */
/* Placement                                                           */
/* ------------------------------------------------------------------ */

/**
 * Placement is a binary search over the track's skills, which are in teaching
 * order: 3-4 questions find where the learner stops being sure.
 */
export interface PlacementRun {
  low: number;
  high: number;
  /** Skill indexes asked directly. */
  asked: number[];
}

export function startPlacement(skillCount: number): PlacementRun {
  return { asked: [], high: skillCount - 1, low: 0 };
}

/** Index of the skill to ask about next, or null when placement is finished. */
export function placementSkillIndex(run: PlacementRun): number | null {
  return run.low > run.high ? null : Math.floor((run.low + run.high) / 2);
}

export function answerPlacement(run: PlacementRun, correct: boolean): PlacementRun {
  const middle = placementSkillIndex(run);

  if (middle === null) {
    return run;
  }

  return {
    asked: [...run.asked, middle],
    high: correct ? run.high : middle - 1,
    low: correct ? middle + 1 : run.low,
  };
}

/** Placement uses each skill's first "apply it" choice question. */
export function placementQuestion(skill: TutorSkill): TutorQuestion {
  return skill.questions.find((question) => question.tier === 2 && question.kind === "choice") ?? skill.questions[0]!;
}

export function finishPlacement(
  state: TutorState,
  trackSlug: TrackSlug,
  skills: TutorSkill[],
  run: PlacementRun,
  now: Date,
): TutorState {
  const placement: TutorPlacement = {
    at: now.toISOString(),
    estimated: skills.filter((_, index) => index < run.low && !run.asked.includes(index)).map((skill) => skill.id),
    startSkillId: skills[run.low]?.id ?? null,
    trackSlug,
  };

  return { ...state, placements: { ...state.placements, [trackSlug]: placement } };
}

/* ------------------------------------------------------------------ */
/* Choosing the next question                                          */
/* ------------------------------------------------------------------ */

export type Difficulty = "easier" | "normal" | "harder";

export interface PickOptions {
  now: Date;
  /** Questions already asked this session; every fourth is a review if one is due. */
  asked: number;
  difficulty?: Difficulty;
  /** Work on this skill instead of the one the tutor would choose. */
  focusSkillId?: string | null;
  /** Never ask the same question twice in a row. */
  lastQuestionId?: string | null;
}

export interface Pick {
  skill: TutorSkill;
  question: TutorQuestion;
  reason: "new" | "retry" | "review";
}

export const REVIEW_EVERY = 4;

/** Skills in the order the tutor works on them: from the starting point on, then the ones placement skipped. */
export function teachingOrder(skills: TutorSkill[], state: TutorState): TutorSkill[] {
  const placement = skills[0] ? state.placements[skills[0].trackSlug] : undefined;
  const start = placement?.startSkillId ? skills.findIndex((skill) => skill.id === placement.startSkillId) : -1;
  return start > 0 ? [...skills.slice(start), ...skills.slice(0, start)] : skills;
}

/** The skill being worked on: the learner's choice, or the first one below target. */
export function focusSkill(skills: TutorSkill[], state: TutorState, focusSkillId?: string | null): TutorSkill | null {
  const chosen = focusSkillId ? skills.find((skill) => skill.id === focusSkillId) : undefined;

  return (
    chosen ??
    teachingOrder(skills, state).find((skill) => skillStanding(skill, state, false).level < TARGET_LEVEL) ??
    null
  );
}

function openQuestions(skill: TutorSkill, state: TutorState, options: PickOptions): Pick[] {
  const at = options.now.toISOString();
  const direction = options.difficulty === "harder" ? -1 : 1;

  return skill.questions
    .filter((question) => question.id !== options.lastQuestionId)
    .flatMap((question): Pick[] => {
      const card = state.cards[question.id];
      if (!card) {
        return [{ question, reason: "new", skill }];
      }
      return card.streak === 0 && card.dueAt <= at ? [{ question, reason: "retry", skill }] : [];
    })
    .sort((a, b) => direction * (a.question.tier - b.question.tier));
}

/** Passed questions whose next check is due, longest overdue first. */
export function dueReviews(skills: TutorSkill[], state: TutorState, now: Date): Pick[] {
  const at = now.toISOString();

  return skills
    .flatMap((skill) => skill.questions.map((question): Pick => ({ question, reason: "review", skill })))
    .filter(({ question }) => {
      const card = state.cards[question.id];
      return card !== undefined && card.streak > 0 && card.dueAt <= at;
    })
    .sort((a, b) => state.cards[a.question.id]!.dueAt.localeCompare(state.cards[b.question.id]!.dueAt));
}

/** The next question, or null when nothing can usefully be asked right now. */
export function pickQuestion(skills: TutorSkill[], state: TutorState, options: PickOptions): Pick | null {
  const reviews = dueReviews(skills, state, options.now).filter((pick) => pick.question.id !== options.lastQuestionId);

  if (options.asked % REVIEW_EVERY === REVIEW_EVERY - 1 && reviews[0]) {
    return reviews[0];
  }

  const focus = focusSkill(skills, state, options.focusSkillId);
  const rest = teachingOrder(skills, state).filter((skill) => skill !== focus);
  const below = rest.filter((skill) => skillStanding(skill, state, false).level < TARGET_LEVEL);
  const above = rest.filter((skill) => !below.includes(skill));

  for (const skill of [...(focus ? [focus] : []), ...below]) {
    const open = openQuestions(skill, state, options)[0];
    if (open) {
      return open;
    }
  }

  return reviews[0] ?? above.flatMap((skill) => openQuestions(skill, state, options))[0] ?? null;
}

/** When a question that is waiting becomes available, or null if none is. */
export function nextDueAt(skills: TutorSkill[], state: TutorState, now: Date): string | null {
  const at = now.toISOString();
  const waiting = skills
    .flatMap((skill) => skill.questions.map((question) => state.cards[question.id]?.dueAt))
    .filter((dueAt): dueAt is string => dueAt !== undefined && dueAt > at)
    .sort();

  return waiting[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* One question, from asking to finished                               */
/* ------------------------------------------------------------------ */

export type EncounterStage = "ask" | "probe" | "probe-answered" | "retry" | "objection" | "done";

export type EncounterOutcome =
  /** Right on the first try, and defended if challenged. The only one that counts. */
  | "clean"
  /** Right after the narrower question. */
  | "recovered"
  /** Right, but talked out of it. */
  | "conceded"
  /** Two misses, so the answer was explained. */
  | "explained"
  /** The learner asked to be told. */
  | "told";

export interface Encounter {
  stage: EncounterStage;
  /** Wrong answers given to the main question, so they can be struck out. */
  missed: string[];
  probeCorrect: boolean | null;
  outcome: EncounterOutcome | null;
}

export type EncounterEvent = { type: "answer"; answer: string } | { type: "continue" } | { type: "tell" };

export function startEncounter(): Encounter {
  return { missed: [], outcome: null, probeCorrect: null, stage: "ask" };
}

/**
 * Move one question forward. A wrong answer never reveals the right one: it
 * leads to a narrower question and a second try. Only a second miss, or
 * "just tell me", ends in the explanation.
 */
export function advanceEncounter(question: TutorQuestion, encounter: Encounter, event: EncounterEvent): Encounter {
  if (encounter.stage === "done") {
    return encounter;
  }

  if (event.type === "tell") {
    return { ...encounter, outcome: "told", stage: "done" };
  }

  if (event.type === "continue") {
    return encounter.stage === "probe-answered" ? { ...encounter, stage: "retry" } : encounter;
  }

  switch (encounter.stage) {
    case "ask":
      if (!isCorrectAnswer(question, event.answer)) {
        return { ...encounter, missed: [event.answer], stage: "probe" };
      }
      return question.objection
        ? { ...encounter, stage: "objection" }
        : { ...encounter, outcome: "clean", stage: "done" };
    case "probe":
      return { ...encounter, probeCorrect: event.answer === question.probe.answer, stage: "probe-answered" };
    case "retry":
      return isCorrectAnswer(question, event.answer)
        ? { ...encounter, outcome: "recovered", stage: "done" }
        : { ...encounter, missed: [...encounter.missed, event.answer], outcome: "explained", stage: "done" };
    case "objection":
      return {
        ...encounter,
        outcome: event.answer === question.objection?.answer ? "clean" : "conceded",
        stage: "done",
      };
    default:
      return encounter;
  }
}

/**
 * What a step proves: true for a clean pass, false for a miss, null for
 * nothing new. A miss counts from the first wrong answer, so leaving halfway
 * through can't hide it.
 */
export function encounterCheck(before: Encounter, after: Encounter): boolean | null {
  if (before.missed.length === 0 && after.missed.length > 0) {
    return false;
  }

  if (before.stage === "done" || after.stage !== "done" || before.missed.length > 0) {
    return null;
  }

  return after.outcome === "clean";
}

/** Spacing, quotes, a trailing semicolon and union order don't make a typed answer wrong. */
export function normalizeTyped(value: string): string {
  const text = value
    .trim()
    .toLowerCase()
    .replace(/[‘’“”'`]/g, '"')
    .replace(/[\s;.]+$/, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([^\w\s"@$-])\s*/g, "$1")
    .replace(/^"([^"]*)"$/, "$1");

  return text.includes("|") && !/[<({[]/.test(text) ? text.split("|").filter(Boolean).sort().join("|") : text;
}

export function isCorrectAnswer(question: TutorQuestion, answer: string): boolean {
  if (question.kind === "choice") {
    return answer === question.answer;
  }

  const given = normalizeTyped(answer);
  return [question.answer, ...(question.accept ?? [])].some((accepted) => normalizeTyped(accepted) === given);
}

/** Shuffle choices the same way for the same seed, so a re-render can't move them. */
export function shuffleChoices(choices: string[], seed: string): string[] {
  const rank = (choice: string) => {
    let hash = 2166136261;
    for (const character of `${seed}|${choice}`) {
      hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
    }
    hash ^= hash >>> 15;
    return Math.imul(hash, 2246822519) >>> 0;
  };

  return [...choices].sort((a, b) => rank(a) - rank(b));
}

/* ------------------------------------------------------------------ */
/* Final assessment                                                    */
/* ------------------------------------------------------------------ */

/** One question per skill, preferring edge cases, then the ones seen longest ago. */
export function finalQuestions(skills: TutorSkill[], state: TutorState): Pick[] {
  return skills.map((skill) => {
    const question = [...skill.questions].sort(
      (a, b) =>
        b.tier - a.tier ||
        (state.cards[a.id]?.lastSeenAt ?? "").localeCompare(state.cards[b.id]?.lastSeenAt ?? ""),
    )[0]!;
    return { question, reason: "review", skill };
  });
}

export function isReadyForFinal(skills: TutorSkill[], state: TutorState): boolean {
  return skills.every((skill) => skillStanding(skill, state, false).level >= TARGET_LEVEL);
}

/** The final has one question per skill, so a pass means no skill was missed. */
export function isFinalPassed(final: TutorFinal | undefined): boolean {
  return final !== undefined && final.total > 0 && final.score === final.total;
}

/* ------------------------------------------------------------------ */
/* Merging and parsing saved state                                     */
/* ------------------------------------------------------------------ */

function newest<T extends { at: string }>(a: T | undefined, b: T | undefined): T | undefined {
  return !a ? b : !b ? a : a.at >= b.at ? a : b;
}

/** Combine two copies (two devices, or a pasted save): per question, the latest answer wins. */
export function mergeTutorStates(a: TutorState, b: TutorState): TutorState {
  const cards = { ...a.cards };

  for (const card of Object.values(b.cards)) {
    const existing = cards[card.questionId];
    const latest = existing && existing.lastSeenAt >= card.lastSeenAt ? existing : card;
    cards[card.questionId] = { ...latest, misses: Math.max(existing?.misses ?? 0, card.misses) };
  }

  const merged: TutorState = { cards, finals: {}, placements: {}, version: 1 };

  for (const slug of ["typescript", "nextjs", "nestjs"] as const) {
    const placement = newest(a.placements[slug], b.placements[slug]);
    // A passed final stays passed, whichever device it happened on.
    const passed = [a.finals[slug], b.finals[slug]].find(isFinalPassed);
    const final = passed ?? newest(a.finals[slug], b.finals[slug]);

    if (placement) {
      merged.placements[slug] = placement;
    }
    if (final) {
      merged.finals[slug] = final;
    }
  }

  return merged;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100_000 ? value : null;
}

/** An ISO time, clamped so a bad clock can't make a record win every merge. */
function time(value: unknown, latest: number): string | null {
  const parsed = typeof value === "string" ? Date.parse(value) : Number.NaN;
  return Number.isNaN(parsed) ? null : new Date(Math.min(parsed, latest)).toISOString();
}

/**
 * Read state from anywhere we don't control (storage, a pasted save, a
 * request body). Returns null if it isn't tutor state at all; entries that
 * are malformed or point at unknown questions are dropped.
 */
export function parseTutorState(value: unknown, skills: TutorSkill[], now: Date = new Date()): TutorState | null {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.cards)) {
    return null;
  }

  const latest = now.getTime();
  const maxGap = Math.max(...REVIEW_INTERVALS_MS);
  const state = emptyTutorState();
  const skillIds = new Set(skills.map((skill) => skill.id));

  for (const question of skills.flatMap((skill) => skill.questions)) {
    const raw = Object.hasOwn(value.cards, question.id) ? value.cards[question.id] : undefined;
    if (!isRecord(raw)) {
      continue;
    }

    const streak = count(raw.streak);
    const misses = count(raw.misses);
    const lastSeenAt = time(raw.lastSeenAt, latest);
    const dueAt = time(raw.dueAt, latest + maxGap);

    if (streak !== null && misses !== null && lastSeenAt && dueAt) {
      state.cards[question.id] = { dueAt, lastSeenAt, misses, questionId: question.id, streak };
    }
  }

  for (const slug of ["typescript", "nextjs", "nestjs"] as const) {
    const placement = isRecord(value.placements) ? value.placements[slug] : undefined;
    const final = isRecord(value.finals) ? value.finals[slug] : undefined;

    if (isRecord(placement)) {
      const at = time(placement.at, latest);
      const start = placement.startSkillId;
      if (at) {
        state.placements[slug] = {
          at,
          estimated: Array.isArray(placement.estimated)
            ? placement.estimated.filter((id): id is string => typeof id === "string" && skillIds.has(id))
            : [],
          startSkillId: typeof start === "string" && skillIds.has(start) ? start : null,
          trackSlug: slug,
        };
      }
    }

    if (isRecord(final)) {
      const at = time(final.at, latest);
      const score = count(final.score);
      const total = count(final.total);
      if (at && score !== null && total !== null && score <= total) {
        state.finals[slug] = { at, score, total, trackSlug: slug };
      }
    }
  }

  return state;
}
