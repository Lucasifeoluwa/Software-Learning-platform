import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ChallengeRecord, LessonCatalog, LessonProgressRecord } from "../src/index.ts";
import {
  applyReviewAnswer,
  awardXp,
  challengeXp,
  computeStreakDays,
  evaluateAchievements,
  gradeQuiz,
  isReviewDue,
  lessonIdFromChallengeId,
  mergeChallengeRecords,
  mergeProgressRecords,
  mergeReviewItems,
  parseQuestionKey,
  pickReviewQueue,
  summarizeLearner,
  toChallengeId,
  toQuestionKey,
} from "../src/index.ts";

const LESSON = "typescript:foundations:loops";
const OTHER = "typescript:foundations:types";

const catalog: LessonCatalog = {
  [LESSON]: { challengeIds: [toChallengeId(LESSON, "challenge")], xp: 100 },
  [OTHER]: { challengeIds: [toChallengeId(OTHER, "a"), toChallengeId(OTHER, "b")], xp: 200 },
};

function quiz(lessonId: string, score: number, totalQuestions = 5, updatedAt = "2026-10-01T10:00:00.000Z"): LessonProgressRecord {
  const grade = gradeQuiz(score, totalQuestions);
  return {
    completed: grade.passed,
    earnedXp: awardXp(catalog[lessonId]?.xp ?? 100, grade),
    lessonId,
    perfect: grade.perfect,
    score,
    totalQuestions,
    updatedAt,
  };
}

function solve(challengeId: string, solvedAt = "2026-10-01T11:00:00.000Z"): ChallengeRecord {
  return { challengeId, lessonId: lessonIdFromChallengeId(challengeId), solvedAt };
}

describe("quiz scoring", () => {
  it("awards nothing below the pass threshold", () => {
    assert.equal(awardXp(100, gradeQuiz(2, 5)), 0);
  });

  it("awards proportional XP plus the perfect bonus", () => {
    assert.equal(awardXp(100, gradeQuiz(4, 5)), 80);
    assert.equal(awardXp(100, gradeQuiz(5, 5)), 125);
  });

  it("clamps out-of-range scores", () => {
    assert.equal(gradeQuiz(9, 5).score, 5);
    assert.equal(gradeQuiz(-1, 5).score, 0);
  });
});

describe("mergeProgressRecords", () => {
  it("never loses completion or XP to a weaker retry", () => {
    const merged = mergeProgressRecords(quiz(LESSON, 5), quiz(LESSON, 1, 5, "2026-10-02T10:00:00.000Z"));

    assert.equal(merged.completed, true);
    assert.equal(merged.perfect, true);
    assert.equal(merged.earnedXp, 125);
    assert.equal(merged.score, 5);
    assert.equal(merged.updatedAt, "2026-10-02T10:00:00.000Z");
  });

  it("takes the new record when there is no previous one", () => {
    const next = quiz(LESSON, 3);
    assert.deepEqual(mergeProgressRecords(undefined, next), next);
  });
});

describe("challenges", () => {
  it("round-trips challenge ids", () => {
    assert.equal(lessonIdFromChallengeId(toChallengeId(LESSON, "challenge")), LESSON);
  });

  it("splits the challenge share across a lesson's challenges", () => {
    assert.equal(challengeXp(100, 1), 30);
    assert.equal(challengeXp(200, 2), 30);
    assert.equal(challengeXp(100, 0), 0);
  });

  it("keeps the earliest solve", () => {
    const early = solve(toChallengeId(LESSON, "challenge"), "2026-09-01T00:00:00.000Z");
    const late = solve(toChallengeId(LESSON, "challenge"), "2026-10-01T00:00:00.000Z");
    assert.equal(mergeChallengeRecords(late, early), early);
    assert.equal(mergeChallengeRecords(early, late), early);
  });
});

describe("summarizeLearner", () => {
  const now = new Date("2026-10-01T20:00:00.000Z");

  it("does not complete a lesson until its challenge is solved", () => {
    const quizOnly = summarizeLearner(catalog, [quiz(LESSON, 4)], [], now);
    assert.equal(quizOnly.lessonsCompleted, 0);
    assert.equal(quizOnly.standings[LESSON]?.quizPassed, true);
    assert.equal(quizOnly.totalXp, 80);

    const both = summarizeLearner(catalog, [quiz(LESSON, 4)], [solve(toChallengeId(LESSON, "challenge"))], now);
    assert.equal(both.lessonsCompleted, 1);
    assert.equal(both.totalXp, 80 + 30);
  });

  it("counts challenge XP even before the quiz is attempted", () => {
    const totals = summarizeLearner(catalog, [], [solve(toChallengeId(OTHER, "a"))], now);
    assert.equal(totals.totalXp, 30);
    assert.equal(totals.standings[OTHER]?.challengesSolved, 1);
    assert.equal(totals.standings[OTHER]?.challengesTotal, 2);
    assert.equal(totals.lessonsCompleted, 0);
  });

  it("requires every challenge in a multi-challenge lesson", () => {
    const one = summarizeLearner(catalog, [quiz(OTHER, 5)], [solve(toChallengeId(OTHER, "a"))], now);
    assert.equal(one.lessonsCompleted, 0);

    const all = summarizeLearner(
      catalog,
      [quiz(OTHER, 5)],
      [solve(toChallengeId(OTHER, "a")), solve(toChallengeId(OTHER, "b"))],
      now,
    );
    assert.equal(all.lessonsCompleted, 1);
    assert.equal(all.perfectLessons, 1);
  });

  it("ignores challenge ids the catalog doesn't know", () => {
    const totals = summarizeLearner(catalog, [], [solve(toChallengeId(LESSON, "removed-block"))], now);
    assert.equal(totals.totalXp, 0);
    assert.equal(totals.standings[LESSON], undefined);
  });

  it("feeds achievements", () => {
    const totals = summarizeLearner(catalog, [quiz(LESSON, 5)], [solve(toChallengeId(LESSON, "challenge"))], now);
    assert.deepEqual(evaluateAchievements(totals), ["first-steps", "flawless"]);
  });
});

describe("computeStreakDays", () => {
  const now = new Date("2026-10-03T12:00:00.000Z");

  it("counts consecutive days ending today", () => {
    assert.equal(
      computeStreakDays(["2026-10-01T09:00:00.000Z", "2026-10-02T09:00:00.000Z", "2026-10-03T09:00:00.000Z"], now),
      3,
    );
  });

  it("lets the streak start yesterday", () => {
    assert.equal(computeStreakDays(["2026-10-01T09:00:00.000Z", "2026-10-02T09:00:00.000Z"], now), 2);
  });

  it("is zero after a missed day", () => {
    assert.equal(computeStreakDays(["2026-10-01T09:00:00.000Z"], now), 0);
    assert.equal(computeStreakDays([], now), 0);
  });
});

describe("review queue", () => {
  const key = toQuestionKey(LESSON, "q1");
  const at = "2026-10-01T10:00:00.000Z";

  it("parses question keys", () => {
    assert.deepEqual(parseQuestionKey(key), { lessonId: LESSON, questionId: "q1" });
    assert.equal(parseQuestionKey("no-slash"), null);
    assert.equal(parseQuestionKey("trailing/"), null);
  });

  it("only adds missed questions", () => {
    assert.equal(applyReviewAnswer(undefined, key, true, at), undefined);

    const missed = applyReviewAnswer(undefined, key, false, at);
    assert.deepEqual(missed, { correctStreak: 0, lastSeenAt: at, lessonId: LESSON, misses: 1, questionKey: key });
  });

  it("clears after two correct answers in a row, and a miss resets the streak", () => {
    let item = applyReviewAnswer(undefined, key, false, at);
    item = applyReviewAnswer(item, key, true, at);
    assert.ok(item && isReviewDue(item));

    item = applyReviewAnswer(item, key, false, at);
    assert.equal(item?.misses, 2);
    assert.equal(item?.correctStreak, 0);

    item = applyReviewAnswer(applyReviewAnswer(item, key, true, at), key, true, at);
    assert.ok(item && !isReviewDue(item));
  });

  it("puts the weakest questions first and skips cleared ones", () => {
    const base = { lessonId: LESSON, lastSeenAt: at };
    const queue = pickReviewQueue([
      { ...base, correctStreak: 1, misses: 1, questionKey: "a/1" },
      { ...base, correctStreak: 0, misses: 1, questionKey: "a/2" },
      { ...base, correctStreak: 0, misses: 3, questionKey: "a/3" },
      { ...base, correctStreak: 2, misses: 5, questionKey: "a/4" },
    ]);

    assert.deepEqual(
      queue.map((item) => item.questionKey),
      ["a/3", "a/2", "a/1"],
    );
  });

  it("merges by most recent sighting", () => {
    const older = { correctStreak: 0, lastSeenAt: "2026-09-01T00:00:00.000Z", lessonId: LESSON, misses: 4, questionKey: key };
    const newer = { correctStreak: 2, lastSeenAt: "2026-10-01T00:00:00.000Z", lessonId: LESSON, misses: 1, questionKey: key };
    assert.deepEqual(mergeReviewItems(older, newer), { ...newer, misses: 4 });
  });
});
