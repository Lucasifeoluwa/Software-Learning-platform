import type { ReviewItem } from "@software-learning/shared";
import { applyReviewAnswer } from "@software-learning/shared";

const STORAGE_KEY = "software-learning:review";

export const REVIEW_EVENT = "review-updated";

type ReviewMap = Record<string, ReviewItem>;

export interface GradedAnswer {
  questionKey: string;
  correct: boolean;
}

function readReviewMap(): ReviewMap {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEY);
    return storedValue ? (JSON.parse(storedValue) as ReviewMap) : {};
  } catch {
    return {};
  }
}

function writeReviewMap(reviewMap: ReviewMap) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reviewMap));
  } catch {
    // Storage can be unavailable (private mode); review still works this session.
  }

  window.dispatchEvent(new CustomEvent(REVIEW_EVENT));
}

export function getReviewItems(): ReviewItem[] {
  return Object.values(readReviewMap());
}

/** Apply graded answers to the local queue: misses enter it, correct answers work items off. */
export function recordLocalAnswers(answers: GradedAnswer[], at: string = new Date().toISOString()) {
  const reviewMap = readReviewMap();

  for (const answer of answers) {
    const next = applyReviewAnswer(reviewMap[answer.questionKey], answer.questionKey, answer.correct, at);

    if (next) {
      reviewMap[answer.questionKey] = next;
    }
  }

  writeReviewMap(reviewMap);
}

/** Adopt the account's queue (after sign-in or a server-graded review). */
export function replaceReviewItems(items: ReviewItem[]) {
  writeReviewMap(Object.fromEntries(items.map((item) => [item.questionKey, item])));
}
