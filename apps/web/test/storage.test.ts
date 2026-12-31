import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { emptyTutorState, recordCheck } from "@software-learning/shared";
import { getTutorSkills } from "@software-learning/learning-content";

/** Just enough of `window` for the browser-storage modules: localStorage + events. */
class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  clear() {
    this.values.clear();
  }
}

const storage = new MemoryStorage();
const fakeWindow = Object.assign(new EventTarget(), { localStorage: storage });
(globalThis as { window?: unknown }).window = fakeWindow;

const challenges = await import("../src/lib/challenge-progress.ts");
const review = await import("../src/lib/review-progress.ts");
const notes = await import("../src/lib/notes.ts");
const tutor = await import("../src/lib/tutor-progress.ts");

const LESSON = "typescript:foundations:loops";
const CHALLENGE = challenges.toChallengeId(LESSON, "challenge");

function countEvents(name: string): () => number {
  let count = 0;
  fakeWindow.addEventListener(name, () => {
    count += 1;
  });
  return () => count;
}

beforeEach(() => storage.clear());

describe("challenge progress", () => {
  it("reports the first solve only once and stays solved", () => {
    assert.equal(challenges.saveChallengeState(CHALLENGE, { code: "draft", solved: false }), false);
    assert.equal(
      challenges.saveChallengeState(CHALLENGE, { code: "fixed", solved: true, solvedAt: "2026-10-01T00:00:00.000Z" }),
      true,
    );
    assert.equal(challenges.saveChallengeState(CHALLENGE, { code: "broken again", solved: false }), false);

    const state = challenges.getChallengeState(CHALLENGE);
    assert.equal(state?.solved, true);
    assert.equal(state?.code, "broken again");
    assert.equal(state?.solvedAt, "2026-10-01T00:00:00.000Z");
  });

  it("lists solves in API shape", () => {
    challenges.saveChallengeState(CHALLENGE, { code: "x", solved: true, solvedAt: "2026-10-01T00:00:00.000Z" });
    assert.deepEqual(challenges.getSolvedChallenges(), [
      { challengeId: CHALLENGE, lessonId: LESSON, solvedAt: "2026-10-01T00:00:00.000Z" },
    ]);
  });

  it("adopts the account's solves, keeping drafts only when asked", () => {
    const other = challenges.toChallengeId(LESSON, "other");
    challenges.saveChallengeState(CHALLENGE, { code: "my draft", solved: false });
    challenges.saveChallengeState(other, { code: "solved here", solved: true, solvedAt: "2026-09-01T00:00:00.000Z" });

    challenges.replaceSolvedChallenges([{ challengeId: CHALLENGE, lessonId: LESSON, solvedAt: "2026-10-01T00:00:00.000Z" }], true);
    assert.equal(challenges.getChallengeState(CHALLENGE)?.solved, true);
    assert.equal(challenges.getChallengeState(CHALLENGE)?.code, "my draft");
    assert.equal(challenges.getChallengeState(other)?.solved, false);

    challenges.replaceSolvedChallenges([], false);
    assert.equal(challenges.getChallengeState(CHALLENGE), null);
  });

  it("announces changes", () => {
    const events = countEvents(challenges.CHALLENGE_PROGRESS_EVENT);
    challenges.saveChallengeState(CHALLENGE, { code: "x", solved: false });
    assert.equal(events(), 1);
  });
});

describe("review progress", () => {
  const key = `${LESSON}/q1`;

  it("adds misses, ignores unseen correct answers, and clears after a streak", () => {
    review.recordLocalAnswers([
      { correct: false, questionKey: key },
      { correct: true, questionKey: `${LESSON}/q2` },
    ]);
    assert.deepEqual(
      review.getReviewItems().map((item) => item.questionKey),
      [key],
    );

    review.recordLocalAnswers([{ correct: true, questionKey: key }]);
    review.recordLocalAnswers([{ correct: true, questionKey: key }]);
    assert.equal(review.getReviewItems()[0]?.correctStreak, 2);
  });

  it("replaces the queue with the account's copy", () => {
    review.recordLocalAnswers([{ correct: false, questionKey: key }]);
    review.replaceReviewItems([]);
    assert.deepEqual(review.getReviewItems(), []);
  });
});

describe("module notes", () => {
  const key = notes.toModuleKey("nextjs", "docker");

  it("saves per module and announces the change", () => {
    const events = countEvents(notes.NOTES_EVENT);
    assert.equal(notes.saveNote(key, "Layers are cached in order.", "2026-10-02T09:00:00.000Z"), true);

    assert.deepEqual(notes.getNote(key), { text: "Layers are cached in order.", updatedAt: "2026-10-02T09:00:00.000Z" });
    assert.equal(notes.getNote(notes.toModuleKey("nextjs", "caching")), null);
    assert.equal(events(), 1);
  });

  it("removes a module's entry when its notes are cleared", () => {
    notes.saveNote(key, "something");
    notes.saveNote(key, "   ");
    assert.deepEqual(notes.getAllNotes(), {});
  });
});

describe("tutor saves", () => {
  const question = getTutorSkills("typescript")[0]!.questions[0]!;

  it("stores levels, exports them as text and merges them back", () => {
    tutor.writeTutorState(recordCheck(emptyTutorState(), question.id, true, new Date()));
    const save = tutor.exportTutorSave(tutor.getTutorState());

    storage.clear();
    assert.deepEqual(tutor.getTutorState(), emptyTutorState());
    assert.equal(tutor.importTutorSave(`  ${save}\n`), true);
    assert.equal(tutor.getTutorState().cards[question.id]?.streak, 1);
  });

  it("refuses text that isn't a save and survives damaged storage", () => {
    assert.equal(tutor.importTutorSave("hello"), false);
    assert.equal(tutor.importTutorSave("SLP-TUTOR-1 {broken"), false);
    storage.setItem("software-learning:tutor", "{broken");
    assert.deepEqual(tutor.getTutorState(), emptyTutorState());
  });
});
