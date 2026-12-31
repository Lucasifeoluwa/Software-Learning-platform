import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Encounter, EncounterEvent, TutorQuestion, TutorSkill, TutorState } from "../src/index.ts";
import {
  advanceEncounter,
  answerPlacement,
  emptyTutorState,
  encounterCheck,
  finishPlacement,
  focusSkill,
  isCorrectAnswer,
  isFinalPassed,
  isReadyForFinal,
  mergeTutorStates,
  parseTutorState,
  pickQuestion,
  placementSkillIndex,
  recordCheck,
  shuffleChoices,
  skillStanding,
  startEncounter,
  startPlacement,
} from "../src/index.ts";

const T0 = new Date("2026-12-31T09:00:00.000Z");
const later = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);
const DAY = 24 * 60;

function question(id: string, tier: 1 | 2 | 3, extra: Partial<TutorQuestion> = {}): TutorQuestion {
  return {
    answer: "yes",
    choices: ["yes", "no", "maybe"],
    explanation: "because",
    id,
    kind: "choice",
    probe: { answer: "p", because: "hint", choices: ["p", "q"], prompt: "narrower?" },
    prompt: "?",
    tier,
    ...extra,
  };
}

function skill(slug: string): TutorSkill {
  const id = `typescript/${slug}`;
  return {
    id,
    moduleSlug: slug,
    questions: [
      question(`${id}/a`, 1),
      question(`${id}/b`, 2),
      question(`${id}/c`, 2, { choices: [], kind: "typed" }),
      question(`${id}/d`, 3, { objection: { answer: "hold", choices: ["hold", "fold"], claim: "sure?" } }),
    ],
    title: slug,
    trackSlug: "typescript",
  };
}

const skills = ["one", "two", "three", "four", "five"].map(skill);
const first = skills[0]!;

function pass(state: TutorState, ids: string[], at = T0) {
  return ids.reduce((next, id) => recordCheck(next, id, true, at), state);
}

function run(target: TutorQuestion, events: EncounterEvent[]) {
  const checks: boolean[] = [];
  let encounter: Encounter = startEncounter();
  for (const event of events) {
    const next = advanceEncounter(target, encounter, event);
    const check = encounterCheck(encounter, next);
    if (check !== null) {
      checks.push(check);
    }
    encounter = next;
  }
  return { checks, encounter };
}

const answer = (value: string): EncounterEvent => ({ answer: value, type: "answer" });

describe("tutor levels", () => {
  const level = (state: TutorState, compiled = false) => skillStanding(first, state, compiled).level;

  it("needs separate clean checks, and typed recall for level 4", () => {
    const [a, b, c, d] = first.questions.map((item) => item.id) as [string, string, string, string];
    let state = emptyTutorState();
    assert.equal(level(state), 0);
    state = recordCheck(state, a, false, T0);
    assert.equal(level(state), 1);
    assert.equal(level(pass(emptyTutorState(), [a])), 2);
    assert.equal(level(pass(emptyTutorState(), [a, b])), 3);
    assert.equal(level(pass(emptyTutorState(), [a, b, d])), 3, "three recognised, none recalled");
    assert.equal(level(pass(emptyTutorState(), [a, b, c])), 4);
  });

  it("gives level 5 only with a later review and solved compiler tests", () => {
    const ids = first.questions.map((item) => item.id);
    const today = pass(emptyTutorState(), ids);
    assert.equal(level(today, true), 4);
    assert.equal(level(pass(today, ids, later(60)), true), 4, "same-day repeats prove nothing");
    const nextDay = pass(today, [ids[0]!], later(DAY + 1));
    assert.equal(level(nextDay, false), 4);
    assert.equal(level(nextDay, true), 5);
  });

  it("drops when a review is failed", () => {
    const state = pass(emptyTutorState(), first.questions.slice(0, 3).map((item) => item.id));
    assert.equal(level(recordCheck(state, first.questions[0]!.id, false, later(DAY + 1))), 3);
  });
});

describe("one question", () => {
  const plain = first.questions[0]!;
  const edge = first.questions[3]!;

  it("counts a first-try answer", () => {
    const { checks, encounter } = run(plain, [answer("yes")]);
    assert.equal(encounter.outcome, "clean");
    assert.deepEqual(checks, [true]);
  });

  it("asks something narrower after a miss, and never counts the recovery", () => {
    const { checks, encounter } = run(plain, [answer("no"), answer("p"), { type: "continue" }, answer("yes")]);
    assert.equal(encounter.outcome, "recovered");
    assert.deepEqual(checks, [false]);
  });

  it("explains only after a second miss", () => {
    const stages = [answer("no"), answer("q"), { type: "continue" } as const, answer("maybe")];
    assert.equal(run(plain, stages.slice(0, 3)).encounter.stage, "retry");
    const { checks, encounter } = run(plain, stages);
    assert.equal(encounter.outcome, "explained");
    assert.deepEqual(encounter.missed, ["no", "maybe"]);
    assert.deepEqual(checks, [false], "one miss, not two");
  });

  it("makes the learner defend edge cases", () => {
    assert.deepEqual(run(edge, [answer("yes")]).checks, []);
    assert.deepEqual(run(edge, [answer("yes"), answer("hold")]).checks, [true]);
    assert.deepEqual(run(edge, [answer("yes"), answer("fold")]).checks, [false]);
  });

  it("treats being told as a miss", () => {
    assert.deepEqual(run(plain, [{ type: "tell" }]).checks, [false]);
    assert.deepEqual(run(plain, [answer("no"), { type: "tell" }]).checks, [false]);
  });
});

describe("typed answers", () => {
  const typed = (expected: string, accept: string[] = []) =>
    question("t", 2, { accept, answer: expected, choices: [], kind: "typed" });

  it("forgives spacing, quotes, case and union order", () => {
    assert.ok(isCorrectAnswer(typed("number | undefined"), " undefined|number ; "));
    assert.ok(isCorrectAnswer(typed('"name" | "age"'), "'age' | 'name'"));
    assert.ok(isCorrectAnswer(typed("Generics · SL"), "generics · sl"));
    assert.ok(isCorrectAnswer(typed("[slug]"), "[slug]"));
    assert.ok(isCorrectAnswer(typed("standalone"), '"standalone"'));
  });

  it("does not forgive a different answer", () => {
    assert.ok(!isCorrectAnswer(typed("number | undefined"), "number"));
    assert.ok(!isCorrectAnswer(typed("[slug]"), "slug"));
    assert.ok(!isCorrectAnswer(typed("unknown"), ""));
  });
});

describe("placement", () => {
  it("finds the frontier in 3-4 questions for any track size", () => {
    for (let size = 4; size <= 10; size += 1) {
      for (let known = 0; known <= size; known += 1) {
        let search = startPlacement(size);
        for (let index = placementSkillIndex(search); index !== null; index = placementSkillIndex(search)) {
          search = answerPlacement(search, index < known);
        }
        assert.equal(search.low, known);
        assert.ok(search.asked.length <= 4, `${size} skills took ${search.asked.length}`);
      }
    }
  });

  it("starts teaching at the frontier and marks skipped skills as estimates", () => {
    let search = startPlacement(5);
    search = answerPlacement(search, true); // third
    search = answerPlacement(search, false); // fourth
    let state = recordCheck(emptyTutorState(), "typescript/three/b", true, T0);
    state = finishPlacement(state, "typescript", skills, search, T0);

    assert.equal(focusSkill(skills, state)?.id, "typescript/four");
    assert.deepEqual(state.placements.typescript?.estimated, ["typescript/one", "typescript/two"]);
    assert.deepEqual(
      skills.map((item) => skillStanding(item, state, false).level),
      [2, 2, 2, 0, 0],
    );
  });
});

describe("choosing a question", () => {
  it("goes from easy to hard, never repeats itself, and waits after a miss", () => {
    const options = { asked: 0, now: T0 };
    assert.equal(pickQuestion(skills, emptyTutorState(), options)?.question.id, "typescript/one/a");
    assert.equal(
      pickQuestion(skills, emptyTutorState(), { ...options, difficulty: "harder" })?.question.id,
      "typescript/one/d",
    );
    const missed = recordCheck(emptyTutorState(), "typescript/one/a", false, T0);
    assert.equal(pickQuestion(skills, missed, options)?.question.id, "typescript/one/b");
    const retry = pickQuestion(skills, missed, { asked: 0, now: later(11) });
    assert.deepEqual([retry?.question.id, retry?.reason], ["typescript/one/a", "retry"]);
  });

  it("slips in a due review every fourth question", () => {
    const state = pass(emptyTutorState(), ["typescript/one/a", "typescript/one/b", "typescript/one/c"]);
    const now = later(DAY + 5);
    assert.equal(pickQuestion(skills, state, { asked: 2, now })?.skill.id, "typescript/two");
    assert.equal(pickQuestion(skills, state, { asked: 3, now })?.reason, "review");
  });

  it("returns null when everything has been answered and nothing is due", () => {
    const all = pass(emptyTutorState(), skills.flatMap((item) => item.questions.map((entry) => entry.id)));
    assert.equal(pickQuestion(skills, all, { asked: 0, now: later(1) }), null);
    assert.ok(isReadyForFinal(skills, all));
  });

  it("shuffles choices the same way each time, without losing any", () => {
    const choices = ["a", "b", "c", "d"];
    assert.deepEqual(shuffleChoices(choices, "x"), shuffleChoices(choices, "x"));
    assert.deepEqual([...shuffleChoices(choices, "y")].sort(), choices);
  });
});

describe("saved state", () => {
  it("merges devices: the latest answer per question wins, a passed final stays", () => {
    const pc = recordCheck(emptyTutorState(), "typescript/one/a", true, T0);
    const phone = recordCheck(emptyTutorState(), "typescript/one/a", false, later(5));
    pc.finals.typescript = { at: T0.toISOString(), score: 5, total: 5, trackSlug: "typescript" };
    phone.finals.typescript = { at: later(5).toISOString(), score: 2, total: 5, trackSlug: "typescript" };

    const merged = mergeTutorStates(pc, phone);
    assert.equal(merged.cards["typescript/one/a"]?.streak, 0);
    assert.ok(isFinalPassed(merged.finals.typescript));
    assert.deepEqual(mergeTutorStates(phone, pc), merged);
  });

  it("survives a round trip and refuses junk", () => {
    const state = pass(emptyTutorState(), ["typescript/one/a"]);
    assert.deepEqual(parseTutorState(JSON.parse(JSON.stringify(state)), skills, later(1)), state);
    assert.equal(parseTutorState(null, skills), null);
    assert.equal(parseTutorState({ version: 2 }, skills), null);
    const junk = { cards: { "typescript/one/a": { streak: -1 }, "typescript/gone/a": {} }, version: 1 };
    assert.deepEqual(parseTutorState(junk, skills), emptyTutorState());
  });

  it("pulls future timestamps back to now", () => {
    const state = recordCheck(emptyTutorState(), "typescript/one/a", true, new Date("2099-01-01"));
    assert.equal(parseTutorState(state, skills, T0)?.cards["typescript/one/a"]?.lastSeenAt, T0.toISOString());
  });
});
