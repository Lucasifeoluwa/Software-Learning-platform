"use client";

import type { LearnerTotals, LessonProgressRecord } from "@software-learning/shared";
import { mergeProgressRecords, summarizeLearner } from "@software-learning/shared";
import { getLessonCatalog } from "@software-learning/learning-content";
import { getSolvedChallenges } from "@/lib/challenge-progress";

const STORAGE_KEY = "software-learning:lesson-progress";

export const LESSON_PROGRESS_EVENT = "lesson-progress-updated";

type ProgressMap = Record<string, LessonProgressRecord>;

function readProgressMap(): ProgressMap {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEY);
    return storedValue ? (JSON.parse(storedValue) as ProgressMap) : {};
  } catch {
    return {};
  }
}

function writeProgressMap(progressMap: ProgressMap, detail: LessonProgressRecord | null) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
  } catch {
    // Storage can be unavailable (private mode); the session still works.
  }

  window.dispatchEvent(new CustomEvent(LESSON_PROGRESS_EVENT, { detail }));
}

export function getLessonProgress(lessonId: string): LessonProgressRecord | null {
  return readProgressMap()[lessonId] ?? null;
}

/** Save an attempt, keeping the best result so a weaker retry never loses ground. */
export function saveLessonProgress(record: LessonProgressRecord) {
  const progressMap = readProgressMap();
  const bestRecord = mergeProgressRecords(progressMap[record.lessonId], record);

  progressMap[record.lessonId] = bestRecord;
  writeProgressMap(progressMap, bestRecord);

  return bestRecord;
}

export function clearLessonProgress(lessonId: string) {
  const progressMap = readProgressMap();
  delete progressMap[lessonId];
  writeProgressMap(progressMap, null);
}

/** Adopt the account's records (after sign-in), replacing what is stored here. */
export function replaceAllProgress(records: LessonProgressRecord[]) {
  writeProgressMap(Object.fromEntries(records.map((record) => [record.lessonId, record])), null);
}

export function getAllProgress(): LessonProgressRecord[] {
  return Object.values(readProgressMap());
}

export interface LocalLearnerSummary extends LearnerTotals {
  records: LessonProgressRecord[];
}

/** Totals from this browser's quiz results and solved challenges, using the shared rules. */
export function getLearnerSummary(): LocalLearnerSummary {
  const records = getAllProgress();

  return { ...summarizeLearner(getLessonCatalog(), records, getSolvedChallenges()), records };
}
