"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { QuizQuestion, ReviewItem } from "@software-learning/shared";
import { isReviewDue, pickReviewQueue, REVIEW_CLEAR_STREAK } from "@software-learning/shared";
import { findQuestionByKey, type LocatedLesson } from "@software-learning/learning-content";
import { DocHeader } from "@/components/learn/doc-header";
import { IconConforms, IconMiss } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";
import { getToken } from "@/lib/auth";
import { findSection } from "@/lib/numbering";
import { syncReviewAnswers } from "@/lib/progress-api";
import { getReviewItems, recordLocalAnswers, replaceReviewItems, REVIEW_EVENT } from "@/lib/review-progress";

const SESSION_SIZE = 10;

interface ReviewCard {
  item: ReviewItem;
  located: LocatedLesson;
  question: QuizQuestion;
}

function toCards(items: ReviewItem[]): ReviewCard[] {
  return items.flatMap((item) => {
    const found = findQuestionByKey(item.questionKey);
    return found ? [{ item, located: found.located, question: found.question }] : [];
  });
}

function lessonHref(located: LocatedLesson): string {
  return `/learn/${located.location.trackSlug}/${located.location.moduleSlug}/${located.location.lessonSlug}`;
}

/**
 * Review mode: questions the learner missed come back until they are answered
 * correctly `REVIEW_CLEAR_STREAK` times in a row. Weakest questions first.
 */
export function ReviewView() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [session, setSession] = useState<ReviewCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    function refresh() {
      setItems(getReviewItems());
    }

    refresh();
    window.addEventListener(REVIEW_EVENT, refresh);
    return () => window.removeEventListener(REVIEW_EVENT, refresh);
  }, []);

  const dueCards = useMemo(() => toCards(pickReviewQueue(items, Number.POSITIVE_INFINITY)), [items]);
  const clearedCount = items.filter((item) => !isReviewDue(item)).length;

  function startSession() {
    setSession(toCards(pickReviewQueue(items, SESSION_SIZE)));
    setIndex(0);
    setChoice(null);
    setChecked(false);
    setCorrectCount(0);
  }

  function checkAnswer(card: ReviewCard) {
    if (!choice) {
      return;
    }

    const correct = choice === card.question.answer;
    setChecked(true);
    setCorrectCount((count) => count + (correct ? 1 : 0));
    recordLocalAnswers([{ correct, questionKey: card.item.questionKey }]);

    if (getToken()) {
      void syncReviewAnswers([{ choice, questionKey: card.item.questionKey }]).then((response) => {
        if (response) {
          replaceReviewItems(response.items);
        }
      });
    }
  }

  function nextCard() {
    setIndex((current) => current + 1);
    setChoice(null);
    setChecked(false);
  }

  const card = session?.[index];
  const finished = session !== null && index >= session.length;

  return (
    <>
      <DocHeader
        actions={
          dueCards.length > 0 && (session === null || finished) ? (
            <button className="action-primary" onClick={startSession} type="button">
              {finished ? "Review again" : `Start a review of ${Math.min(dueCards.length, SESSION_SIZE)}`}
            </button>
          ) : null
        }
        lede={
          <p>
            Every quiz question you get wrong comes back here until you answer it correctly {REVIEW_CLEAR_STREAK} times in a
            row, weakest first. <strong className="tabular">{dueCards.length}</strong>{" "}
            {dueCards.length === 1 ? "question is" : "questions are"} due;{" "}
            <span className="tabular">{clearedCount}</span> cleared so far.
          </p>
        }
        title="Review"
      />

      {session === null || finished ? (
        <>
          {finished ? (
            <div className={correctCount === session.length ? "result passed" : "result"} aria-live="polite">
              <p className="result-verdict">
                <strong>
                  {correctCount} of {session.length} correct
                </strong>
              </p>
              <p className="result-note">
                {dueCards.length === 0
                  ? "Your review queue is empty."
                  : `${dueCards.length} ${dueCards.length === 1 ? "question is" : "questions are"} still in review.`}
              </p>
            </div>
          ) : null}

          {dueCards.length > 0 ? (
            <section aria-labelledby="due-heading" className="doc-section">
              <h2 className="section-heading" id="due-heading">
                Due for review
              </h2>
              <ol className="review-list">
                {dueCards.map((due) => {
                  const ref = findSection(due.located.lessonId);
                  return (
                    <li key={due.item.questionKey}>
                      <span className="review-prompt">
                        <InlineText text={due.question.prompt} />
                      </span>
                      <Link className="review-source" href={lessonHref(due.located)}>
                        {ref ? `§${ref.section} ` : ""}
                        {due.located.lesson.title}
                      </Link>
                      <span className="review-misses tabular">
                        Missed {due.item.misses}× · {due.item.correctStreak} of {REVIEW_CLEAR_STREAK} in a row
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : finished ? null : (
            <p className="empty-note">
              Nothing to review yet. Questions you miss in a section&apos;s review questions show up here.{" "}
              <Link href="/learn">Go to the contents</Link>
            </p>
          )}
        </>
      ) : card ? (
        <section aria-labelledby="review-card-heading" className="review-card">
          <p className="review-card-progress tabular" id="review-card-heading">
            Question {index + 1} of {session.length}
            <span>
              {correctCount} correct so far
            </span>
          </p>
          <fieldset className="question" disabled={checked}>
            <legend>
              <InlineText text={card.question.prompt} />
            </legend>
            <p className="review-card-source">
              From <Link href={lessonHref(card.located)}>{card.located.lesson.title}</Link> ({card.located.track.title})
            </p>
            <div className="choices">
              {card.question.choices.map((option) => {
                const isAnswer = checked && option === card.question.answer;
                const isMiss = checked && choice === option && option !== card.question.answer;
                return (
                  <label
                    className={["choice", choice === option ? "chosen" : "", isAnswer ? "answer" : "", isMiss ? "miss" : ""]
                      .filter(Boolean)
                      .join(" ")}
                    key={option}
                  >
                    <input
                      checked={choice === option}
                      name="review-choice"
                      onChange={() => setChoice(option)}
                      type="radio"
                      value={option}
                    />
                    <span className="choice-text">
                      <InlineText text={option} />
                    </span>
                    {isAnswer ? <IconConforms className="choice-icon" title="Correct answer" /> : null}
                    {isMiss ? <IconMiss className="choice-icon" title="Your answer" /> : null}
                  </label>
                );
              })}
            </div>
            {checked ? (
              <p className="question-explanation">
                <InlineText text={card.question.explanation} />
              </p>
            ) : null}
          </fieldset>

          <div className="quiz-actions">
            {checked ? (
              <button className="action-primary" onClick={nextCard} type="button">
                {index + 1 < session.length ? "Next question" : "Finish"}
              </button>
            ) : (
              <button className="action-primary" disabled={!choice} onClick={() => checkAnswer(card)} type="button">
                Check answer
              </button>
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
