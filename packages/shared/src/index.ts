export type TrackSlug = "typescript" | "nextjs" | "nestjs";

export type LessonStatus = "available" | "locked" | "complete";

export type LessonBlockKind =
  | "intro"
  | "concept"
  | "code"
  | "visual"
  | "practice"
  | "checkpoint";

/**
 * A step in an animated "visual explainer". Rendered as a sequenced flow the
 * learner can walk through, so a concept like loop iteration is shown moving,
 * not just described.
 */
export interface VisualStep {
  label: string;
  detail: string;
}

export interface LoopFlowVisual {
  kind: "loop-flow";
  /** Short caption shown above the animated flow. */
  caption: string;
  steps: VisualStep[];
}

export type VisualSpec = LoopFlowVisual;

/**
 * An interactive, runnable example embedded in a lesson. The learner drives it
 * (step forward/back, reset) and watches state change, rather than reading a
 * static snippet.
 */
export interface LoopRunnerInteractive {
  kind: "loop-runner";
  loopType: "for" | "for-of" | "while";
  /** Values the loop iterates over. */
  collection: string[];
  /** One-line framing shown above the runner. */
  intro: string;
}

/** Syntax a type challenge can forbid so learners can't silence the checker. */
export type BannedSyntax = "any" | "ts-ignore" | "type-assertion";

/**
 * A "make this compile" challenge. The learner edits `starter` in a real
 * TypeScript compiler (strict mode, running in the browser) and passes when
 * there are zero errors across the prelude, their code, and the checks.
 *
 * All three sections share one global scope, so `checks` can reference
 * anything the learner declares. Checks are usually type-level assertions
 * built from the always-available `Expect<Equal<A, B>>` helpers, e.g.
 * `type _1 = Expect<Equal<Preview, { title: string }>>;`.
 */
export interface TypeChallengeInteractive {
  kind: "type-challenge";
  /** What "solved" means, in one or two sentences. */
  goal: string;
  /** Read-only code shown above the editor (given types, helpers). */
  prelude?: string;
  /** Editable starting code. Usually has the type errors to fix. */
  starter: string;
  /** Read-only assertions appended after the learner's code. */
  checks?: string;
  /** Revealed one at a time when the learner asks. */
  hints: string[];
  /** A reference solution the learner can reveal after trying. */
  solution: string;
  /** Defaults to `["any", "ts-ignore"]`. */
  banned?: BannedSyntax[];
  /** Extra compiler flags on top of `strict` for this challenge only. */
  compilerOptions?: ChallengeCompilerOptions;
}

/**
 * The flags a challenge may switch on. `experimentalDecorators` gives the
 * legacy decorators NestJS uses (including parameter decorators like
 * `@Body()`); the others are strictness flags lessons teach about.
 */
export interface ChallengeCompilerOptions {
  experimentalDecorators?: boolean;
  noUncheckedIndexedAccess?: boolean;
  exactOptionalPropertyTypes?: boolean;
}

export type InteractiveSpec = LoopRunnerInteractive | TypeChallengeInteractive;

export interface LessonBlock {
  id: string;
  kind: LessonBlockKind;
  title: string;
  body: string;
  code?: string;
  /** Optional animated explainer rendered for `visual` blocks. */
  visual?: VisualSpec;
  /** Optional runnable widget rendered beneath the block body. */
  interactive?: InteractiveSpec;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  choices: string[];
  answer: string;
  explanation: string;
}

export interface LessonProgressRecord {
  completed: boolean;
  earnedXp: number;
  lessonId: string;
  perfect: boolean;
  score: number;
  totalQuestions: number;
  updatedAt: string;
}

export interface QuizAttemptRecord extends LessonProgressRecord {
  attemptId: string;
}

export interface Lesson {
  slug: string;
  title: string;
  eyebrow: string;
  durationMinutes: number;
  xp: number;
  status: LessonStatus;
  summary: string;
  blocks: LessonBlock[];
  quiz: QuizQuestion[];
}

export interface LearningModule {
  slug: string;
  title: string;
  summary: string;
  status: LessonStatus;
  lessons: Lesson[];
}

export interface CourseTrack {
  slug: TrackSlug;
  title: string;
  summary: string;
  level: "Foundation" | "Application" | "Backend";
  modules: LearningModule[];
}

/** Stable, URL-independent identifier used to key progress for a lesson. */
export interface LessonLocation {
  trackSlug: TrackSlug;
  moduleSlug: string;
  lessonSlug: string;
}

/**
 * Canonical lesson id used across local storage and the API.
 * Shape: `"<track>:<module>:<lesson>"`.
 */
export function toLessonId(location: LessonLocation): string {
  return `${location.trackSlug}:${location.moduleSlug}:${location.lessonSlug}`;
}

export function parseLessonId(lessonId: string): LessonLocation | null {
  const [trackSlug, moduleSlug, lessonSlug] = lessonId.split(":");

  if (!trackSlug || !moduleSlug || !lessonSlug) {
    return null;
  }

  return { lessonSlug, moduleSlug, trackSlug: trackSlug as TrackSlug };
}

/* ------------------------------------------------------------------ */
/* Scoring, XP, and completion rules                                   */
/* ------------------------------------------------------------------ */

export interface QuizScore {
  score: number;
  totalQuestions: number;
  /** 0..1 */
  ratio: number;
  perfect: boolean;
  /** Whether the attempt clears the pass threshold. */
  passed: boolean;
}

/** A lesson counts as "passed" at this fraction of correct answers. */
export const PASS_THRESHOLD = 0.6;

/** Bonus XP multiplier applied on top of the base award for a perfect run. */
export const PERFECT_BONUS = 0.25;

export function gradeQuiz(score: number, totalQuestions: number): QuizScore {
  const safeTotal = Math.max(totalQuestions, 1);
  const clampedScore = Math.min(Math.max(score, 0), safeTotal);
  const ratio = clampedScore / safeTotal;

  return {
    passed: ratio >= PASS_THRESHOLD,
    perfect: clampedScore === safeTotal,
    ratio,
    score: clampedScore,
    totalQuestions,
  };
}

/**
 * XP awarded for an attempt. Learners earn XP proportional to their score,
 * plus a bonus for a perfect run. Below the pass threshold, no XP is awarded
 * so retries stay meaningful.
 */
export function awardXp(lessonXp: number, grade: QuizScore): number {
  if (!grade.passed) {
    return 0;
  }

  const base = Math.round(lessonXp * grade.ratio);
  const bonus = grade.perfect ? Math.round(lessonXp * PERFECT_BONUS) : 0;

  return base + bonus;
}

/**
 * Combine two saves of the same lesson, keeping the best of each field so a
 * weaker retry never takes away completion, XP, or a perfect run.
 */
export function mergeProgressRecords(
  previous: LessonProgressRecord | undefined,
  next: LessonProgressRecord,
): LessonProgressRecord {
  if (!previous) {
    return next;
  }

  return {
    ...next,
    completed: previous.completed || next.completed,
    earnedXp: Math.max(previous.earnedXp, next.earnedXp),
    perfect: previous.perfect || next.perfect,
    score: Math.max(previous.score, next.score),
    updatedAt: previous.updatedAt > next.updatedAt ? previous.updatedAt : next.updatedAt,
  };
}

/* ------------------------------------------------------------------ */
/* Type challenges                                                     */
/* ------------------------------------------------------------------ */

export interface ChallengeRecord {
  challengeId: string;
  lessonId: string;
  solvedAt: string;
}

/** Stable id for a challenge block: `"<lessonId>#<blockId>"`. */
export function toChallengeId(lessonId: string, blockId: string): string {
  return `${lessonId}#${blockId}`;
}

export function lessonIdFromChallengeId(challengeId: string): string {
  return challengeId.split("#")[0] ?? "";
}

/** Share of a lesson's XP split across its type challenges, on top of the quiz award. */
export const CHALLENGE_XP_SHARE = 0.3;

/** XP for solving one challenge in a lesson worth `lessonXp` with `challengeCount` challenges. */
export function challengeXp(lessonXp: number, challengeCount: number): number {
  if (challengeCount <= 0) {
    return 0;
  }

  return Math.round((lessonXp * CHALLENGE_XP_SHARE) / challengeCount);
}

/** Two solves of the same challenge: keep the first solve time. */
export function mergeChallengeRecords(previous: ChallengeRecord | undefined, next: ChallengeRecord): ChallengeRecord {
  if (!previous) {
    return next;
  }

  return previous.solvedAt <= next.solvedAt ? previous : next;
}

/* ------------------------------------------------------------------ */
/* Lesson completion and learner totals                                */
/* ------------------------------------------------------------------ */

/** What the completion rules need to know about each lesson. */
export interface LessonCatalogEntry {
  xp: number;
  challengeIds: string[];
}

export type LessonCatalog = Record<string, LessonCatalogEntry>;

export interface LessonStanding {
  lessonId: string;
  quizPassed: boolean;
  perfect: boolean;
  score: number;
  totalQuestions: number;
  challengesSolved: number;
  challengesTotal: number;
  quizXp: number;
  challengeXp: number;
  earnedXp: number;
  /** Quiz passed and every type challenge in the lesson solved. */
  completed: boolean;
}

export interface LearnerTotals {
  totalXp: number;
  lessonsCompleted: number;
  perfectLessons: number;
  currentStreakDays: number;
  /** Every lesson with a quiz save or a solved challenge, keyed by lesson id. */
  standings: Record<string, LessonStanding>;
}

/**
 * Consecutive days up to today with at least one activity. The streak may
 * "start" yesterday so a late-night session still counts before today's.
 */
export function computeStreakDays(timestamps: string[], now: Date = new Date()): number {
  const activeDays = new Set(timestamps.map((timestamp) => new Date(timestamp).toISOString().slice(0, 10)));

  if (activeDays.size === 0) {
    return 0;
  }

  const cursor = new Date(now);

  if (!activeDays.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDays.has(cursor.toISOString().slice(0, 10))) {
      return 0;
    }
  }

  let streak = 0;

  while (activeDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}

/**
 * The single source of truth for XP and completion, used by both the browser
 * and the API. A lesson's XP is its best quiz award plus XP for each solved
 * challenge; it is complete once the quiz is passed and every challenge is
 * solved. Challenge ids the catalog doesn't know are ignored.
 */
export function summarizeLearner(
  catalog: LessonCatalog,
  progress: LessonProgressRecord[],
  challenges: ChallengeRecord[],
  now: Date = new Date(),
): LearnerTotals {
  const recordsByLesson = new Map(progress.map((record) => [record.lessonId, record]));
  const solvedIds = new Set(challenges.map((challenge) => challenge.challengeId));
  const lessonIds = new Set([...recordsByLesson.keys(), ...challenges.map((challenge) => challenge.lessonId)]);
  const standings: Record<string, LessonStanding> = {};

  for (const lessonId of lessonIds) {
    const entry = catalog[lessonId];
    const record = recordsByLesson.get(lessonId);
    const challengeIds = entry?.challengeIds ?? [];
    const challengesSolved = challengeIds.filter((id) => solvedIds.has(id)).length;
    const quizPassed = record?.completed ?? false;
    const quizXp = record?.earnedXp ?? 0;
    const earnedChallengeXp = entry ? challengesSolved * challengeXp(entry.xp, challengeIds.length) : 0;

    if (!record && challengesSolved === 0) {
      continue;
    }

    standings[lessonId] = {
      challengeXp: earnedChallengeXp,
      challengesSolved,
      challengesTotal: challengeIds.length,
      completed: quizPassed && challengesSolved === challengeIds.length,
      earnedXp: quizXp + earnedChallengeXp,
      lessonId,
      perfect: record?.perfect ?? false,
      quizPassed,
      quizXp,
      score: record?.score ?? 0,
      totalQuestions: record?.totalQuestions ?? 0,
    };
  }

  const values = Object.values(standings);

  return {
    currentStreakDays: computeStreakDays(
      [...progress.map((record) => record.updatedAt), ...challenges.map((challenge) => challenge.solvedAt)],
      now,
    ),
    lessonsCompleted: values.filter((standing) => standing.completed).length,
    perfectLessons: values.filter((standing) => standing.perfect).length,
    standings,
    totalXp: values.reduce((sum, standing) => sum + standing.earnedXp, 0),
  };
}

/* ------------------------------------------------------------------ */
/* Review mode for missed questions                                    */
/* ------------------------------------------------------------------ */

/**
 * A quiz question the learner has missed. It stays in the review queue until
 * they answer it correctly `REVIEW_CLEAR_STREAK` times in a row.
 */
export interface ReviewItem {
  questionKey: string;
  lessonId: string;
  misses: number;
  correctStreak: number;
  lastSeenAt: string;
}

export interface ReviewAnswer {
  questionKey: string;
  choice: string;
}

export const REVIEW_CLEAR_STREAK = 2;

/** Stable id for a quiz question: `"<lessonId>/<questionId>"`. */
export function toQuestionKey(lessonId: string, questionId: string): string {
  return `${lessonId}/${questionId}`;
}

export function parseQuestionKey(questionKey: string): { lessonId: string; questionId: string } | null {
  const slash = questionKey.lastIndexOf("/");

  if (slash <= 0 || slash === questionKey.length - 1) {
    return null;
  }

  return { lessonId: questionKey.slice(0, slash), questionId: questionKey.slice(slash + 1) };
}

/**
 * Record one answer. A miss adds the question to review (or resets its
 * streak); a correct answer only matters for questions already in review.
 */
export function applyReviewAnswer(
  item: ReviewItem | undefined,
  questionKey: string,
  correct: boolean,
  at: string,
): ReviewItem | undefined {
  if (!item) {
    if (correct) {
      return undefined;
    }

    const parsed = parseQuestionKey(questionKey);
    return { correctStreak: 0, lastSeenAt: at, lessonId: parsed?.lessonId ?? "", misses: 1, questionKey };
  }

  return correct
    ? { ...item, correctStreak: item.correctStreak + 1, lastSeenAt: at }
    : { ...item, correctStreak: 0, lastSeenAt: at, misses: item.misses + 1 };
}

export function isReviewDue(item: ReviewItem): boolean {
  return item.correctStreak < REVIEW_CLEAR_STREAK;
}

/** Two copies of the same review item: the most recently seen one wins. */
export function mergeReviewItems(previous: ReviewItem | undefined, next: ReviewItem): ReviewItem {
  if (!previous) {
    return next;
  }

  const latest = previous.lastSeenAt > next.lastSeenAt ? previous : next;
  return { ...latest, misses: Math.max(previous.misses, next.misses) };
}

/** Due items, weakest first: lowest streak, then most misses, then least recently seen. */
export function pickReviewQueue(items: ReviewItem[], limit = 10): ReviewItem[] {
  return items
    .filter(isReviewDue)
    .sort(
      (a, b) =>
        a.correctStreak - b.correctStreak || b.misses - a.misses || a.lastSeenAt.localeCompare(b.lastSeenAt),
    )
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Account sync                                                        */
/* ------------------------------------------------------------------ */

/** Everything a learner has done, as uploaded on sign-in and returned by the API. */
export interface LearnerSnapshot {
  progress: LessonProgressRecord[];
  challenges: ChallengeRecord[];
  review: ReviewItem[];
}

export interface LearnerSnapshotResponse extends LearnerSnapshot {
  achievements: AchievementRecord[];
}

/* ------------------------------------------------------------------ */
/* Accounts, auth, and gamification                                    */
/* ------------------------------------------------------------------ */

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface AchievementDefinition {
  code: string;
  title: string;
  description: string;
}

export interface AchievementRecord {
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface XPEventRecord {
  id: string;
  lessonId: string;
  amount: number;
  reason: string;
  createdAt: string;
}

export interface LearnerSummary {
  totalXp: number;
  lessonsCompleted: number;
  perfectLessons: number;
  currentStreakDays: number;
  achievements: AchievementRecord[];
}

export interface AchievementInput {
  lessonsCompleted: number;
  perfectLessons: number;
  totalXp: number;
  currentStreakDays: number;
}

/** The full catalog of achievements. Shared so web and API stay in sync. */
export const ACHIEVEMENTS: AchievementDefinition[] = [
  { code: "first-steps", title: "First steps", description: "Complete your first lesson." },
  { code: "flawless", title: "Flawless", description: "Finish a lesson with a perfect score." },
  { code: "scholar", title: "Scholar", description: "Complete five lessons." },
  { code: "on-a-roll", title: "On a roll", description: "Keep a three-day learning streak." },
  { code: "xp-500", title: "Rising", description: "Earn 500 XP." },
  { code: "xp-1000", title: "Committed", description: "Earn 1000 XP." },
];

const ACHIEVEMENT_RULES: Record<string, (input: AchievementInput) => boolean> = {
  flawless: (input) => input.perfectLessons >= 1,
  "first-steps": (input) => input.lessonsCompleted >= 1,
  "on-a-roll": (input) => input.currentStreakDays >= 3,
  scholar: (input) => input.lessonsCompleted >= 5,
  "xp-1000": (input) => input.totalXp >= 1000,
  "xp-500": (input) => input.totalXp >= 500,
};

/** Returns the codes of every achievement the input currently satisfies. */
export function evaluateAchievements(input: AchievementInput): string[] {
  return ACHIEVEMENTS.filter((achievement) => ACHIEVEMENT_RULES[achievement.code]?.(input)).map(
    (achievement) => achievement.code,
  );
}

export function getAchievementDefinition(code: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.code === code);
}

/* ------------------------------------------------------------------ */
/* Guided project paths (capstones that span tracks)                   */
/* ------------------------------------------------------------------ */

export interface ProjectStep {
  title: string;
  detail: string;
  /** Lesson ids this step reinforces, if any. */
  reinforces: string[];
}

export interface ProjectPath {
  slug: string;
  title: string;
  summary: string;
  level: "Application" | "Full-stack";
  steps: ProjectStep[];
}

/* ------------------------------------------------------------------ */
/* Socratic tutor                                                      */
/* ------------------------------------------------------------------ */

export * from "./tutor.ts";
