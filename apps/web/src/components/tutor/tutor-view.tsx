"use client";

import { useState } from "react";
import Link from "next/link";
import type { Difficulty, Pick, PlacementRun, TrackSlug, TutorState } from "@software-learning/shared";
import {
  answerPlacement,
  dueReviews,
  finalQuestions,
  finishPlacement,
  focusSkill,
  isCorrectAnswer,
  isFinalPassed,
  isReadyForFinal,
  LEVEL_LABEL,
  nextDueAt,
  pickQuestion,
  placementQuestion,
  placementSkillIndex,
  recordCheck,
  skillStanding,
  startPlacement,
} from "@software-learning/shared";
import { getTutorSkills } from "@software-learning/learning-content";
import { AnswerForm } from "@/components/tutor/answer-form";
import { QuestionSession } from "@/components/tutor/question-session";
import { SavePanel } from "@/components/tutor/save-panel";
import { SkillMap } from "@/components/tutor/skill-map";
import { sectionsInModule } from "@/lib/numbering";
import { getTutorState } from "@/lib/tutor-progress";
import { saveTutorState } from "@/lib/tutor-sync";
import { useLearnerState } from "@/lib/use-learner-state";
import { chapterTestsSolved, useSkillRows, useTutorState } from "@/lib/use-tutor";

type Mode =
  | { kind: "home" }
  | { kind: "placement"; run: PlacementRun }
  | { kind: "teach"; pick: Pick | null; asked: number; change: string | null }
  | { kind: "final"; picks: Pick[]; index: number; missed: Pick[] };

const DIFFICULTIES: { label: string; value: Difficulty }[] = [
  { label: "Easier", value: "easier" },
  { label: "Normal", value: "normal" },
  { label: "Harder", value: "harder" },
];

const timeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

interface TutorViewProps {
  trackSlug: TrackSlug;
  trackTitle: string;
  /** Chapter to open on, from a chapter page's link. */
  initialSkillId?: string | null;
}

export function TutorView({ initialSkillId = null, trackSlug, trackTitle }: TutorViewProps) {
  const skills = getTutorSkills(trackSlug);
  const { ready, state } = useTutorState();
  const learner = useLearnerState();
  const rows = useSkillRows(trackSlug, state);
  const [mode, setMode] = useState<Mode>({ kind: "home" });
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [chosenSkillId, setChosenSkillId] = useState<string | null>(initialSkillId);

  const placed = state.placements[trackSlug] !== undefined;
  const focus = focusSkill(skills, state, chosenSkillId);
  const final = state.finals[trackSlug];
  const finalSection = sectionsInModule(trackSlug, "final")[0];
  const dueCount = dueReviews(skills, state, new Date()).length;
  const finalTestSolved = chapterTestsSolved(learner.standings, trackSlug, "final");

  function levelOf(skillId: string, from: TutorState) {
    const skill = skills.find((candidate) => candidate.id === skillId)!;
    return skillStanding(skill, from, chapterTestsSolved(learner.standings, trackSlug, skill.moduleSlug)).level;
  }

  function ask(options: { asked: number; difficulty?: Difficulty; last?: string | null; skillId?: string | null }) {
    setMode({
      asked: options.asked,
      change: null,
      kind: "teach",
      pick: pickQuestion(skills, getTutorState(), {
        asked: options.asked,
        difficulty: options.difficulty ?? difficulty,
        focusSkillId: options.skillId === undefined ? chosenSkillId : options.skillId,
        lastQuestionId: options.last,
        now: new Date(),
      }),
    });
  }

  function choose(skillId: string) {
    setChosenSkillId(skillId);
    ask({ asked: 0, last: mode.kind === "teach" ? mode.pick?.question.id : null, skillId });
  }

  function changeDifficulty(value: Difficulty) {
    setDifficulty(value);
    if (mode.kind === "teach" && !mode.pick) {
      ask({ asked: mode.asked, difficulty: value });
    }
  }

  function check(pick: Pick, clean: boolean) {
    const before = getTutorState();
    const after = recordCheck(before, pick.question.id, clean, new Date());
    saveTutorState(after);

    const from = levelOf(pick.skill.id, before);
    const to = levelOf(pick.skill.id, after);
    const change = from === to ? null : `${pick.skill.title}: level ${from} to ${to}, ${LEVEL_LABEL[to].toLowerCase()}.`;
    setMode((current) => (current.kind === "teach" ? { ...current, change } : current));

    // A chosen chapter is done at the target level; go back to the tutor's order.
    if (pick.skill.id === chosenSkillId && to >= 4) {
      setChosenSkillId(null);
    }
  }

  function placementAnswer(run: PlacementRun, answer: string | null) {
    const index = placementSkillIndex(run);
    if (index === null) {
      return;
    }

    const question = placementQuestion(skills[index]!);
    const correct = answer !== null && isCorrectAnswer(question, answer);
    const now = new Date();
    const next = answerPlacement(run, correct);
    let updated = recordCheck(getTutorState(), question.id, correct, now);

    if (placementSkillIndex(next) === null) {
      updated = finishPlacement(updated, trackSlug, skills, next, now);
      setMode({ kind: "home" });
    } else {
      setMode({ kind: "placement", run: next });
    }

    saveTutorState(updated);
  }

  function finalAnswer(current: Extract<Mode, { kind: "final" }>, answer: string | null) {
    const pick = current.picks[current.index]!;
    const correct = answer !== null && isCorrectAnswer(pick.question, answer);
    const now = new Date();
    const missed = correct ? current.missed : [...current.missed, pick];
    const index = current.index + 1;
    const updated = recordCheck(getTutorState(), pick.question.id, correct, now);

    if (index === current.picks.length) {
      const total = current.picks.length;
      updated.finals = {
        ...updated.finals,
        [trackSlug]: { at: now.toISOString(), score: total - missed.length, total, trackSlug },
      };
    }

    saveTutorState(updated);
    setMode({ ...current, index, missed });
  }

  if (!ready) {
    return <p className="empty-note">Loading your levels…</p>;
  }

  return (
    <div className="tutor">
      <div className="tutor-main">
        {mode.kind === "home" && !placed ? (
          <div className="tutor-panel">
            <h2 className="section-heading">First, a few questions</h2>
            <p>
              Three or four questions, one at a time, to find out what you already know about {trackTitle}. You won&apos;t
              be told what was right until the teaching starts, and &ldquo;I don&apos;t know&rdquo; is a useful answer.
            </p>
            <div className="quiz-actions">
              <button
                className="action-primary"
                onClick={() => setMode({ kind: "placement", run: startPlacement(skills.length) })}
                type="button"
              >
                Find my level
              </button>
              <button className="action-quiet" onClick={() => ask({ asked: 0 })} type="button">
                Skip it and start{focus ? ` with ${focus.title}` : ""}
              </button>
            </div>
          </div>
        ) : null}

        {mode.kind === "home" && placed ? (
          <div className="tutor-panel">
            <h2 className="section-heading">
              {isFinalPassed(final) && finalTestSolved
                ? `You've completed ${trackTitle}`
                : focus
                  ? `Next: ${focus.title}`
                  : "Every chapter is at level 4 or above"}
            </h2>
            <p>
              {focus
                ? "The tutor asks, you reason it out. A chapter reaches level 4 after three different questions right on the first try, one of them typed from memory."
                : "Reviews keep coming back at longer gaps. Miss one and that chapter's level drops until you've earned it again."}
            </p>
            <div className="quiz-actions">
              <button className="action-primary" onClick={() => ask({ asked: 0 })} type="button">
                {focus ? "Start" : "Practise"}
              </button>
              <button
                className="action-quiet"
                onClick={() => setMode({ kind: "placement", run: startPlacement(skills.length) })}
                type="button"
              >
                Redo placement
              </button>
            </div>
            <FinalStatus
              final={final}
              finalHref={finalSection?.href}
              onStart={() =>
                setMode({ index: 0, kind: "final", missed: [], picks: finalQuestions(skills, getTutorState()) })
              }
              ready={isReadyForFinal(skills, state)}
              testSolved={finalTestSolved}
              total={skills.length}
            />
          </div>
        ) : null}

        {mode.kind === "placement" ? (
          <PlacementStep
            key={mode.run.asked.length}
            onAnswer={(answer) => placementAnswer(mode.run, answer)}
            number={mode.run.asked.length + 1}
            question={placementQuestion(skills[placementSkillIndex(mode.run) ?? 0]!)}
          />
        ) : null}

        {mode.kind === "teach" ? (
          <>
            <div aria-label="Tutor controls" className="tutor-controls" role="group">
              {DIFFICULTIES.map((option) => (
                <button
                  aria-pressed={difficulty === option.value}
                  key={option.value}
                  onClick={() => changeDifficulty(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
              <button className="tutor-end" onClick={() => setMode({ kind: "home" })} type="button">
                End session
              </button>
            </div>
            {mode.pick ? (
              <QuestionSession
                change={mode.change}
                key={`${mode.asked}:${mode.pick.question.id}`}
                onCheck={(clean) => check(mode.pick!, clean)}
                onNext={() => ask({ asked: mode.asked + 1, last: mode.pick!.question.id })}
                pick={mode.pick}
              />
            ) : (
              <NothingDue dueAt={nextDueAt(skills, state, new Date())} trackSlug={trackSlug} />
            )}
          </>
        ) : null}

        {mode.kind === "final" && mode.index < mode.picks.length ? (
          <div className="tutor-question" key={mode.index}>
            <p className="review-card-progress tabular">
              Final assessment, question {mode.index + 1} of {mode.picks.length}
            </p>
            <AnswerForm
              choices={mode.picks[mode.index]!.question.choices}
              code={mode.picks[mode.index]!.question.code}
              onAnswer={(answer) => finalAnswer(mode, answer)}
              prompt={mode.picks[mode.index]!.question.prompt}
              seed={`${mode.picks[mode.index]!.question.id}/final`}
            />
            <button className="action-quiet" onClick={() => finalAnswer(mode, null)} type="button">
              I don&apos;t know
            </button>
          </div>
        ) : null}

        {mode.kind === "final" && mode.index >= mode.picks.length ? (
          <div className="tutor-panel">
            <div className={mode.missed.length === 0 ? "result passed" : "result"}>
              <p className="result-verdict">
                <strong>
                  {mode.picks.length - mode.missed.length} of {mode.picks.length} correct
                </strong>
              </p>
              <p className="result-note">
                {mode.missed.length === 0
                  ? finalTestSolved
                    ? "Passed, with the final compiler test solved too."
                    : "Questions passed. Solve the final compiler test to complete the track."
                  : `Back to work on ${mode.missed.map((pick) => pick.skill.title).join(", ")}. Those levels were lowered.`}
              </p>
            </div>
            <div className="quiz-actions">
              <button className="action-primary" onClick={() => setMode({ kind: "home" })} type="button">
                Back to the tutor
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <aside className="tutor-aside">
        <SkillMap
          focusSkillId={mode.kind === "teach" ? (mode.pick?.skill.id ?? null) : (focus?.id ?? null)}
          onChoose={mode.kind === "placement" || mode.kind === "final" ? undefined : choose}
          rows={rows}
        />
        <p className="tutor-due tabular">
          {dueCount === 1 ? "1 review" : `${dueCount} reviews`} due now. Choose a chapter to work on it.
        </p>
        <SavePanel />
      </aside>
    </div>
  );
}

function PlacementStep({
  number,
  onAnswer,
  question,
}: {
  number: number;
  onAnswer: (answer: string | null) => void;
  question: Pick["question"];
}) {
  return (
    <div className="tutor-question">
      <p className="review-card-progress tabular">Placement, question {number}</p>
      <AnswerForm
        choices={question.choices}
        code={question.code}
        onAnswer={onAnswer}
        prompt={question.prompt}
        seed={question.id}
      />
      <button className="action-quiet" onClick={() => onAnswer(null)} type="button">
        I don&apos;t know
      </button>
    </div>
  );
}

function NothingDue({ dueAt, trackSlug }: { dueAt: string | null; trackSlug: TrackSlug }) {
  return (
    <p className="empty-note">
      Nothing left to ask right now.{" "}
      {dueAt ? `The next question opens ${timeFormat.format(new Date(dueAt))}. ` : null}
      The wait is deliberate: answering again straight away would only test short-term memory.{" "}
      <Link href={`/learn/${trackSlug}`}>Read a chapter</Link>
    </p>
  );
}

function FinalStatus({
  final,
  finalHref,
  onStart,
  ready,
  testSolved,
  total,
}: {
  final: TutorState["finals"][TrackSlug];
  finalHref?: string;
  onStart: () => void;
  ready: boolean;
  testSolved: boolean;
  total: number;
}) {
  return (
    <div className="tutor-final">
      <h3>Final assessment</h3>
      <p>
        One question per chapter ({total}), no hints, all of them right, plus the track&apos;s final compiler test.{" "}
        {ready ? "You're ready for it." : "It opens when every chapter is at level 4."}
        {final ? ` Last result: ${final.score} of ${final.total}.` : ""}
      </p>
      <div className="quiz-actions">
        <button className="action-secondary" disabled={!ready} onClick={onStart} type="button">
          Take the final
        </button>
        {finalHref ? (
          <Link className="action-quiet" href={finalHref}>
            {testSolved ? "Final compiler test: solved" : "Final compiler test"}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
