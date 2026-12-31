import "reflect-metadata";
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { BadRequestException } from "@nestjs/common";
import { flattenLessons, getLessonCatalog, getTutorSkills } from "@software-learning/learning-content";
import { awardXp, challengeXp, emptyTutorState, gradeQuiz, recordCheck, REVIEW_CLEAR_STREAK, toQuestionKey } from "@software-learning/shared";
import { AchievementsService } from "../src/achievements/achievements.service";
import { ChallengesService } from "../src/challenges/challenges.service";
import { ContentService } from "../src/content/content.service";
import { ProgressService } from "../src/progress/progress.service";
import { ReviewService } from "../src/review/review.service";
import { TutorService } from "../src/tutor/tutor.service";
import { createFakePrisma } from "./fake-prisma";

const USER = "user-1";
const entry = flattenLessons()[0]!;
const lessonId = entry.lessonId;
const total = entry.lesson.quiz.length;
const challengeId = getLessonCatalog()[lessonId]!.challengeIds[0]!;
const challengeReward = challengeXp(entry.lesson.xp, getLessonCatalog()[lessonId]!.challengeIds.length);
const question = entry.lesson.quiz[0]!;
const wrongChoice = question.choices.find((choice) => choice !== question.answer)!;
const questionKey = toQuestionKey(lessonId, question.id);

function setup() {
  const { fake, prisma } = createFakePrisma();
  const content = new ContentService();
  const achievements = new AchievementsService(prisma, content);
  const challenges = new ChallengesService(prisma, content, achievements);
  const review = new ReviewService(prisma, content);
  const progress = new ProgressService(prisma, achievements, content, challenges, review);
  const ledgerTotal = () => fake.xPEvent.rows.reduce((sum, row) => sum + (row.amount as number), 0);

  return { achievements, challenges, fake, ledgerTotal, progress, review };
}

let ctx = setup();
beforeEach(() => {
  ctx = setup();
});

describe("ProgressService.save", () => {
  it("recomputes XP from the score instead of trusting the client", async () => {
    const result = await ctx.progress.save(USER, true, {
      completed: true,
      earnedXp: 99999,
      lessonId,
      perfect: true,
      score: total,
      totalQuestions: total,
    });

    assert.equal(result.progress.earnedXp, awardXp(entry.lesson.xp, gradeQuiz(total, total)));
    assert.equal(result.progress.perfect, true);
  });

  it("rejects unknown lessons and mismatched question counts", async () => {
    await assert.rejects(
      ctx.progress.save(USER, true, { lessonId: "typescript:nope:nope", score: 1, totalQuestions: 1 }),
      BadRequestException,
    );
    await assert.rejects(
      ctx.progress.save(USER, true, { lessonId, score: 1, totalQuestions: total + 1 }),
      BadRequestException,
    );
  });

  it("keeps the best result and only ledgers improvements", async () => {
    await ctx.progress.save(USER, true, { lessonId, score: total, totalQuestions: total });
    const best = ctx.ledgerTotal();
    const retry = await ctx.progress.save(USER, true, { lessonId, score: 0, totalQuestions: total });

    assert.equal(retry.progress.completed, true);
    assert.equal(ctx.ledgerTotal(), best);
  });

  it("skips the XP ledger for anonymous saves", async () => {
    await ctx.progress.save("local-learner", false, { lessonId, score: total, totalQuestions: total });
    assert.equal(ctx.fake.xPEvent.rows.length, 0);
  });
});

describe("ChallengesService", () => {
  it("awards XP on the first solve only", async () => {
    const first = await ctx.challenges.save(USER, { challengeId });
    const second = await ctx.challenges.save(USER, { challengeId });

    assert.equal(first.firstSolve, true);
    assert.equal(second.firstSolve, false);
    assert.equal(ctx.ledgerTotal(), challengeReward);
    assert.deepEqual(
      (await ctx.challenges.findAll(USER)).map((record) => record.challengeId),
      [challengeId],
    );
  });

  it("rejects challenge ids that aren't in the curriculum", async () => {
    await assert.rejects(ctx.challenges.save(USER, { challengeId: `${lessonId}#not-a-block` }), BadRequestException);
    await assert.rejects(ctx.challenges.save(USER, {}), BadRequestException);
  });
});

describe("lesson completion", () => {
  it("needs both the quiz and the challenge", async () => {
    await ctx.progress.save(USER, true, { lessonId, score: total, totalQuestions: total });
    let summary = await ctx.achievements.summaryForUser(USER);
    assert.equal(summary.lessonsCompleted, 0);

    await ctx.challenges.save(USER, { challengeId });
    summary = await ctx.achievements.summaryForUser(USER);
    assert.equal(summary.lessonsCompleted, 1);
    assert.equal(summary.totalXp, awardXp(entry.lesson.xp, gradeQuiz(total, total)) + challengeReward);
    assert.ok(summary.achievements.some((achievement) => achievement.code === "first-steps"));
  });
});

describe("ReviewService", () => {
  it("grades on the server and clears after a correct streak", async () => {
    const missed = await ctx.review.recordAnswers(USER, { answers: [{ choice: wrongChoice, questionKey }] });
    assert.deepEqual(missed.results, [{ correct: false, questionKey }]);
    assert.equal(missed.items[0]?.misses, 1);

    let items = missed.items;
    for (let index = 0; index < REVIEW_CLEAR_STREAK; index += 1) {
      items = (await ctx.review.recordAnswers(USER, { answers: [{ choice: question.answer, questionKey }] })).items;
    }
    assert.equal(items[0]?.correctStreak, REVIEW_CLEAR_STREAK);
  });

  it("does not create items for correct answers", async () => {
    const result = await ctx.review.recordAnswers(USER, { answers: [{ choice: question.answer, questionKey }] });
    assert.deepEqual(result.items, []);
  });

  it("rejects unknown questions and malformed bodies", async () => {
    await assert.rejects(
      ctx.review.recordAnswers(USER, { answers: [{ choice: "x", questionKey: `${lessonId}/missing` }] }),
      BadRequestException,
    );
    await assert.rejects(ctx.review.recordAnswers(USER, { answers: "nope" }), BadRequestException);
  });
});

describe("ProgressService.importSnapshot", () => {
  const snapshot = {
    challenges: [{ challengeId, lessonId, solvedAt: "2026-09-30T10:00:00.000Z" }],
    progress: [{ lessonId, score: total, totalQuestions: total, updatedAt: "2026-09-30T09:00:00.000Z" }],
    review: [{ correctStreak: 0, lastSeenAt: "2026-09-30T09:00:00.000Z", misses: 2, questionKey }],
  };

  it("merges browser progress into the account and returns the merged state", async () => {
    const result = await ctx.progress.importSnapshot(USER, snapshot);

    assert.equal(result.progress.length, 1);
    assert.equal(result.progress[0]?.completed, true);
    assert.equal(result.challenges.length, 1);
    assert.equal(result.review[0]?.misses, 2);
    assert.ok(result.achievements.some((achievement) => achievement.code === "first-steps"));
  });

  it("is idempotent", async () => {
    await ctx.progress.importSnapshot(USER, snapshot);
    const ledger = ctx.ledgerTotal();
    await ctx.progress.importSnapshot(USER, snapshot);

    assert.equal(ctx.ledgerTotal(), ledger);
    assert.equal(ctx.fake.lessonProgress.rows.length, 1);
    assert.equal(ctx.fake.challengeCompletion.rows.length, 1);
  });

  it("never downgrades what the account already has", async () => {
    await ctx.progress.save(USER, true, { lessonId, score: total, totalQuestions: total });
    const result = await ctx.progress.importSnapshot(USER, {
      progress: [{ lessonId, score: 0, totalQuestions: total }],
    });

    assert.equal(result.progress[0]?.score, total);
    assert.equal(result.progress[0]?.completed, true);
  });

  it("rejects the whole upload if any record is invalid", async () => {
    await assert.rejects(
      ctx.progress.importSnapshot(USER, { progress: [{ lessonId: "typescript:nope:nope", score: 1, totalQuestions: 1 }] }),
      BadRequestException,
    );
    assert.equal(ctx.fake.lessonProgress.rows.length, 0);
  });
});

describe("TutorService", () => {
  const [first, second] = getTutorSkills("typescript")[0]!.questions;

  it("merges uploads from two devices and keeps learners apart", async () => {
    const tutor = new TutorService(createFakePrisma().prisma);
    const now = new Date();

    await tutor.merge(USER, recordCheck(emptyTutorState(), first!.id, true, now));
    const merged = await tutor.merge(USER, recordCheck(emptyTutorState(), second!.id, false, now));

    assert.equal(merged.cards[first!.id]?.streak, 1);
    assert.equal(merged.cards[second!.id]?.misses, 1);
    assert.deepEqual(await tutor.find(USER), merged);
    assert.deepEqual(await tutor.find("user-2"), emptyTutorState());
  });

  it("rejects anything that isn't tutor state and drops unknown questions", async () => {
    const tutor = new TutorService(createFakePrisma().prisma);

    await assert.rejects(tutor.merge(USER, { cards: [] }), BadRequestException);

    const upload = recordCheck(emptyTutorState(), "typescript/nope/a", true, new Date());
    assert.deepEqual((await tutor.merge(USER, upload)).cards, {});
  });
});
