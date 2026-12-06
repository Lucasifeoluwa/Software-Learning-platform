"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { LessonProgressRecord, QuizQuestion } from "@software-learning/shared";
import { awardXp, gradeQuiz, PASS_THRESHOLD, toQuestionKey } from "@software-learning/shared";
import { getLessonCatalog } from "@software-learning/learning-content";
import { IconConforms, IconLink, IconMiss } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";
import { getToken } from "@/lib/auth";
import { getChallengeState } from "@/lib/challenge-progress";
import { saveLessonProgress } from "@/lib/local-progress";
import { syncLessonProgress, syncReviewAnswers } from "@/lib/progress-api";
import { recordLocalAnswers, replaceReviewItems } from "@/lib/review-progress";

interface QuizPreviewProps {
  lessonId: string;
  questions: QuizQuestion[];
  xp: number;
  /** Clause number for the questions, after the lesson's last block. */
  number: string;
}

export function QuizPreview({ lessonId, number, questions, xp }: QuizPreviewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [savedProgress, setSavedProgress] = useState<LessonProgressRecord | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "synced" | "local-only">("idle");
  const [challengesLeft, setChallengesLeft] = useState(0);

  const answeredCount = Object.keys(answers).length;
  const isComplete = answeredCount === questions.length;
  const score = useMemo(
    () => questions.filter((question) => answers[question.id] === question.answer).length,
    [answers, questions],
  );
  const grade = useMemo(() => gradeQuiz(score, questions.length), [score, questions.length]);
  const earnedXp = awardXp(xp, grade);

  function selectAnswer(questionId: string, choice: string) {
    if (submitted) {
      return;
    }

    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [questionId]: choice,
    }));
  }

  function resetQuiz() {
    setAnswers({});
    setSavedProgress(null);
    setSubmitted(false);
    setSyncState("idle");
  }

  function submitQuiz() {
    const nextProgress = saveLessonProgress({
      completed: grade.passed,
      earnedXp,
      lessonId,
      perfect: grade.perfect,
      score,
      totalQuestions: questions.length,
      updatedAt: new Date().toISOString(),
    });

    setSavedProgress(nextProgress);
    setSubmitted(true);
    setSyncState("syncing");

    const challengeIds = getLessonCatalog()[lessonId]?.challengeIds ?? [];
    setChallengesLeft(challengeIds.filter((id) => !getChallengeState(id)?.solved).length);

    // Missed questions join the review queue; the API grades its own copy.
    recordLocalAnswers(
      questions.map((question) => ({
        correct: answers[question.id] === question.answer,
        questionKey: toQuestionKey(lessonId, question.id),
      })),
    );
    if (getToken()) {
      void syncReviewAnswers(
        questions.map((question) => ({
          choice: answers[question.id] ?? "",
          questionKey: toQuestionKey(lessonId, question.id),
        })),
      ).then((response) => {
        if (response) {
          replaceReviewItems(response.items);
        }
      });
    }

    void syncLessonProgress(nextProgress).then((response) => {
      if (response?.progress) {
        const syncedProgress = saveLessonProgress(response.progress);
        setSavedProgress(syncedProgress);
        setSyncState("synced");
        return;
      }

      setSyncState("local-only");
    });
  }

  const verdict = !grade.passed
    ? "Not passed yet"
    : challengesLeft > 0
      ? "Questions passed"
      : grade.perfect
        ? "Passed, perfect score"
        : "Section complete";

  return (
    <section aria-labelledby="review-questions-heading" className="clause clause-quiz" id="review-questions">
      <h2 className="clause-heading" id="review-questions-heading">
        <a aria-label={`Link to clause ${number}`} className="clause-num" href="#review-questions">
          <span>{number}</span>
          <IconLink />
        </a>
        <span>Review questions</span>
      </h2>
      <p className="clause-body">
        Answer all {questions.length}. You need {Math.ceil(questions.length * PASS_THRESHOLD)} right to pass; a perfect
        score earns bonus XP. Anything you miss goes to your review queue.
      </p>

      <ol className="questions">
        {questions.map((question, index) => {
          const chosen = answers[question.id];
          const correct = chosen === question.answer;

          return (
            <li className={submitted ? (correct ? "question right" : "question wrong") : "question"} key={question.id}>
              <fieldset disabled={submitted}>
                <legend>
                  <span className="question-num">Q{index + 1}</span>
                  <InlineText text={question.prompt} />
                </legend>
                <div className="choices">
                  {question.choices.map((choice) => {
                    const isAnswer = submitted && choice === question.answer;
                    const isMiss = submitted && chosen === choice && !correct;
                    return (
                      <label
                        className={["choice", chosen === choice ? "chosen" : "", isAnswer ? "answer" : "", isMiss ? "miss" : ""]
                          .filter(Boolean)
                          .join(" ")}
                        key={choice}
                      >
                        <input
                          checked={chosen === choice}
                          name={`${lessonId}-${question.id}`}
                          onChange={() => selectAnswer(question.id, choice)}
                          type="radio"
                          value={choice}
                        />
                        <span className="choice-text">
                          <InlineText text={choice} />
                        </span>
                        {isAnswer ? <IconConforms className="choice-icon" title="Correct answer" /> : null}
                        {isMiss ? <IconMiss className="choice-icon" title="Your answer" /> : null}
                      </label>
                    );
                  })}
                </div>
                {submitted ? (
                  <p className="question-explanation">
                    <InlineText text={question.explanation} />
                  </p>
                ) : null}
              </fieldset>
            </li>
          );
        })}
      </ol>

      <div className="quiz-actions">
        <button className="action-primary" disabled={!isComplete || submitted} onClick={submitQuiz} type="button">
          {isComplete ? "Submit answers" : `Answer all ${questions.length} to submit (${answeredCount} done)`}
        </button>
        <button className="action-quiet" disabled={!answeredCount} onClick={resetQuiz} type="button">
          {submitted ? "Try again" : "Clear answers"}
        </button>
      </div>

      {submitted ? (
        <div className={grade.passed ? "result passed" : "result"} aria-live="polite">
          <p className="result-verdict">
            {grade.passed ? <IconConforms /> : <IconMiss />}
            <strong>{verdict}</strong>
            <span className="result-score tabular">
              {score} of {questions.length} correct
            </span>
          </p>
          <dl className="result-table">
            <div>
              <dt>XP earned</dt>
              <dd className="tabular">
                {savedProgress?.earnedXp ?? earnedXp} of {xp}
              </dd>
            </div>
            <div>
              <dt>Saved</dt>
              <dd>
                {syncState === "syncing" ? "Saving to the API…" : null}
                {syncState === "synced" ? "Saved to the API" : null}
                {syncState === "local-only" ? "Saved in this browser" : null}
              </dd>
            </div>
          </dl>
          <p className="result-note">
            {grade.passed
              ? grade.perfect
                ? "Perfect score: bonus XP awarded."
                : "Passed. Try again for a perfect score and bonus XP."
              : "You need at least 60% to pass. Read the explanations above, then try again."}
            {grade.passed && challengesLeft > 0
              ? ` Pass the compiler ${challengesLeft === 1 ? "test" : "tests"} above to complete the section.`
              : null}
            {score < questions.length ? (
              <>
                {" "}
                {questions.length - score === 1 ? "The question you missed is" : "The questions you missed are"} in your{" "}
                <Link href="/review">review queue</Link>.
              </>
            ) : null}
          </p>
        </div>
      ) : null}
    </section>
  );
}
