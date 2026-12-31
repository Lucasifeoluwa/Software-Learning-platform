import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCorrectAnswer, placementQuestion } from "@software-learning/shared";
import { courseTracks, getAllTutorSkills, getTutorSkills } from "../src/index.ts";

const skills = getAllTutorSkills();
const questions = skills.flatMap((skill) => skill.questions);

describe("tutor questions", () => {
  it("cover every chapter except each track's final", () => {
    for (const track of courseTracks) {
      const chapters = track.modules.map((learningModule) => learningModule.slug).filter((slug) => slug !== "final");
      assert.deepEqual(getTutorSkills(track.slug).map((skill) => skill.moduleSlug), chapters);
    }
  });

  it("have unique ids and one of each kind per chapter", () => {
    assert.equal(new Set(questions.map((question) => question.id)).size, questions.length);
    for (const skill of skills) {
      assert.deepEqual(skill.questions.map((question) => question.tier), [1, 2, 2, 3], skill.id);
      assert.equal(skill.questions.filter((question) => question.kind === "typed").length, 1, skill.id);
      assert.equal(placementQuestion(skill).kind, "choice", skill.id);
      assert.ok(skill.questions[3]?.objection, `${skill.id}: edge case has nothing to defend`);
    }
  });

  for (const question of questions) {
    it(`${question.id} is well formed`, () => {
      assert.ok(isCorrectAnswer(question, question.answer));
      for (const accepted of question.accept ?? []) {
        assert.ok(isCorrectAnswer(question, accepted), accepted);
      }

      const sets = [question.probe, ...(question.objection ? [question.objection] : [])];
      if (question.kind === "choice") {
        sets.push({ answer: question.answer, choices: question.choices, claim: question.prompt });
      }
      for (const set of sets) {
        assert.ok(set.choices.length >= 3);
        assert.ok(set.choices.includes(set.answer));
        assert.equal(new Set(set.choices).size, set.choices.length, "duplicate choices");
      }

      // The follow-up may narrow things down, but must not hand over the answer.
      assert.ok(!question.probe.because.includes(question.answer), "the follow-up gives the answer away");
    });
  }

  it("don't give the answer away by length", () => {
    const sets = questions.flatMap((question) => [
      ...(question.kind === "choice" ? [question] : []),
      ...(question.objection ? [question.objection] : []),
    ]);
    const longest = sets.filter((set) =>
      set.choices.every((choice) => choice === set.answer || choice.length < set.answer.length),
    );
    assert.ok(longest.length / sets.length < 0.45, `${longest.length} of ${sets.length} answers are the longest option`);
  });
});
