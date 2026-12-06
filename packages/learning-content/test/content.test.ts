import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lessonIdFromChallengeId, toQuestionKey } from "@software-learning/shared";
import {
  courseTracks,
  findLessonById,
  findQuestionByKey,
  flattenLessons,
  getAdjacentLessons,
  getLessonCatalog,
  totalCurriculumXp,
} from "../src/index.ts";

const lessons = flattenLessons();

describe("curriculum integrity", () => {
  it("has lessons in every track and module", () => {
    for (const track of courseTracks) {
      assert.ok(track.modules.length > 0, `${track.slug} has no modules`);
      for (const learningModule of track.modules) {
        assert.ok(learningModule.lessons.length > 0, `${track.slug}/${learningModule.slug} has no lessons`);
      }
    }
  });

  it("uses unique lesson ids", () => {
    const ids = lessons.map((entry) => entry.lessonId);
    assert.equal(new Set(ids).size, ids.length);
  });

  for (const entry of lessons) {
    describe(entry.lessonId, () => {
      it("has a quiz whose answers are among the choices", () => {
        assert.ok(entry.lesson.quiz.length > 0, "empty quiz");
        const questionIds = new Set<string>();

        for (const question of entry.lesson.quiz) {
          assert.ok(!questionIds.has(question.id), `duplicate question id ${question.id}`);
          questionIds.add(question.id);
          assert.ok(question.choices.includes(question.answer), `${question.id}: answer is not a choice`);
          assert.equal(new Set(question.choices).size, question.choices.length, `${question.id}: duplicate choices`);
          assert.ok(question.explanation.trim().length > 0, `${question.id}: missing explanation`);
        }
      });

      it("uses unique block ids and ends in at least one type challenge", () => {
        const blockIds = entry.lesson.blocks.map((block) => block.id);
        assert.equal(new Set(blockIds).size, blockIds.length, "duplicate block ids");
        assert.ok(getLessonCatalog()[entry.lessonId]?.challengeIds.length, "no type challenge");
      });

      it("has positive XP", () => {
        assert.ok(entry.lesson.xp > 0);
      });
    });
  }
});

describe("lookups", () => {
  it("builds a catalog entry for every lesson with challenge ids that point back to it", () => {
    const catalog = getLessonCatalog();
    assert.equal(Object.keys(catalog).length, lessons.length);

    for (const [lessonId, entry] of Object.entries(catalog)) {
      for (const challengeId of entry.challengeIds) {
        assert.equal(lessonIdFromChallengeId(challengeId), lessonId);
      }
    }
  });

  it("finds lessons and questions by id", () => {
    const first = lessons[0]!;
    const question = first.lesson.quiz[0]!;

    assert.equal(findLessonById(first.lessonId)?.lesson.slug, first.lesson.slug);
    assert.equal(findQuestionByKey(toQuestionKey(first.lessonId, question.id))?.question.id, question.id);
    assert.equal(findQuestionByKey(toQuestionKey(first.lessonId, "missing")), undefined);
    assert.equal(findLessonById("typescript:nope:nope"), undefined);
  });

  it("links lessons in curriculum order", () => {
    const { next, previous } = getAdjacentLessons(lessons[1]!.location);
    assert.equal(previous?.lessonId, lessons[0]!.lessonId);
    assert.equal(next?.lessonId, lessons[2]!.lessonId);
    assert.equal(getAdjacentLessons(lessons[0]!.location).previous, null);
  });

  it("counts challenge XP in the curriculum total", () => {
    const quizXp = lessons.reduce((sum, entry) => sum + entry.lesson.xp, 0);
    assert.ok(totalCurriculumXp() > quizXp);
  });
});
