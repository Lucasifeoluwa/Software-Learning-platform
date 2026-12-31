"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Encounter, EncounterEvent, EncounterOutcome, Pick } from "@software-learning/shared";
import { advanceEncounter, encounterCheck, startEncounter } from "@software-learning/shared";
import { IconArrowRight } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";
import { AnswerForm } from "@/components/tutor/answer-form";
import { ExplainPanel } from "@/components/tutor/explain-panel";
import { chapterNumber } from "@/lib/numbering";

const VERDICT: Record<EncounterOutcome, string> = {
  clean: "Correct.",
  conceded: "Your first answer was right, but the reply doesn't defend it.",
  explained: "Not quite, so here is the reasoning.",
  recovered: "Correct on the second try. It counts once you get it first time, so it will come back.",
  told: "Here is the answer. It will come back later.",
};

/** Vermilion only where something is wrong; being helped or told is neutral. */
const RESULT_CLASS: Record<EncounterOutcome, string> = {
  clean: "result passed",
  conceded: "result",
  explained: "result",
  recovered: "result neutral",
  told: "result neutral",
};

const REASON: Record<Pick["reason"], string> = {
  new: "",
  retry: "You missed this one earlier",
  review: "Review",
};

interface QuestionSessionProps {
  pick: Pick;
  /** Called once per check: true for a clean pass, false for a miss. */
  onCheck: (clean: boolean) => void;
  onNext: () => void;
  /** What the check changed, e.g. a new level. Shown with the verdict. */
  change?: ReactNode;
}

/** One question from asking to finished. Remount (with `key`) for the next one. */
export function QuestionSession({ change, onCheck, onNext, pick }: QuestionSessionProps) {
  const { question, reason, skill } = pick;
  const [encounter, setEncounter] = useState<Encounter>(startEncounter);
  const region = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const { stage } = encounter;

  // Each step replaces the last, so move focus with it for keyboards and screen readers.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    region.current?.focus();
  }, [stage]);

  function send(event: EncounterEvent) {
    const next = advanceEncounter(question, encounter, event);
    const check = encounterCheck(encounter, next);
    setEncounter(next);
    if (check !== null) {
      onCheck(check);
    }
  }

  const answer = (value: string) => send({ answer: value, type: "answer" });
  const chapterHref = `/learn/${skill.trackSlug}/${skill.moduleSlug}`;

  return (
    <div className="tutor-question">
      <p className="review-card-progress">
        <span className="tutor-chapter">
          <span className="table-num">{chapterNumber(skill.trackSlug, skill.moduleSlug)}</span> {skill.title}
        </span>
        <span>{REASON[reason]}</span>
      </p>

      <div className="tutor-step" ref={region} tabIndex={-1}>
        {stage === "ask" ? (
          <AnswerForm
            choices={question.choices}
            code={question.code}
            key="ask"
            onAnswer={answer}
            prompt={question.prompt}
            seed={question.id}
          />
        ) : null}

        {stage === "probe" ? (
          <>
            <p className="tutor-lead">Not quite. Leave that question for a moment and answer this one.</p>
            <AnswerForm
              choices={question.probe.choices}
              code={question.probe.code ?? question.code}
              key="probe"
              onAnswer={answer}
              prompt={question.probe.prompt}
              seed={`${question.id}/probe`}
            />
          </>
        ) : null}

        {stage === "probe-answered" ? (
          <>
            <p className="tutor-lead">
              {encounter.probeCorrect ? "Yes." : "No."} <InlineText text={question.probe.because} />
            </p>
            <button className="action-primary" onClick={() => send({ type: "continue" })} type="button">
              Back to the first question
              <IconArrowRight />
            </button>
          </>
        ) : null}

        {stage === "retry" ? (
          <AnswerForm
            choices={question.choices}
            code={question.code}
            key="retry"
            missed={encounter.missed}
            onAnswer={answer}
            prompt={question.prompt}
            seed={question.id}
          />
        ) : null}

        {stage === "objection" && question.objection ? (
          <>
            <p className="tutor-lead">Are you sure? Defend it.</p>
            <AnswerForm
              choices={question.objection.choices}
              code={question.code}
              key="objection"
              onAnswer={answer}
              prompt={question.objection.claim}
              seed={`${question.id}/objection`}
            />
          </>
        ) : null}

        {stage === "done" && encounter.outcome ? (
          <>
            <div className={RESULT_CLASS[encounter.outcome]}>
              <p className="result-verdict">
                <strong>{VERDICT[encounter.outcome]}</strong>
              </p>
              {encounter.outcome === "clean" ? null : (
                <p className="result-note">
                  <InlineText text={question.prompt} />
                </p>
              )}
              <p className="tutor-answer">
                <InlineText text={question.answer} />
              </p>
              {question.objection && encounter.outcome !== "clean" ? (
                <p className="result-note">
                  <InlineText text={question.objection.claim} />{" "}
                  <strong>
                    <InlineText text={question.objection.answer} />
                  </strong>
                </p>
              ) : null}
              <p className="result-note">
                <InlineText text={question.explanation} />
              </p>
              {change ? <p className="tutor-change">{change}</p> : null}
            </div>
            <div className="quiz-actions">
              <button className="action-primary" onClick={onNext} type="button">
                Next question
                <IconArrowRight />
              </button>
              <Link className="action-quiet" href={chapterHref}>
                Read the chapter
              </Link>
            </div>
            <ExplainPanel questionId={question.id} />
          </>
        ) : (
          <button className="action-quiet" onClick={() => send({ type: "tell" })} type="button">
            Just tell me
          </button>
        )}
      </div>
    </div>
  );
}
