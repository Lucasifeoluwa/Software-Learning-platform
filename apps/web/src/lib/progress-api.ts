"use client";

import type {
  AchievementRecord,
  ChallengeRecord,
  LearnerSnapshot,
  LearnerSnapshotResponse,
  LessonProgressRecord,
  QuizAttemptRecord,
  ReviewAnswer,
  ReviewItem,
  TutorState,
} from "@software-learning/shared";
import { API_BASE_URL, LOCAL_ONLY } from "@/lib/api-config";
import { authHeaders, getToken } from "@/lib/auth";

interface SaveChallengeResponse {
  challenge: ChallengeRecord;
  firstSolve: boolean;
  achievements: AchievementRecord[];
}

export interface RecordAnswersResponse {
  results: { questionKey: string; correct: boolean }[];
  items: ReviewItem[];
}

interface SaveProgressResponse {
  attempt: QuizAttemptRecord;
  progress: LessonProgressRecord;
  achievements: AchievementRecord[];
}

async function authedJson<T>(path: string, init?: { body: unknown }): Promise<T | null> {
  if (LOCAL_ONLY || !getToken()) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...(init ? { body: JSON.stringify(init.body), method: "POST" } : {}),
      headers: { "Content-Type": "application/json", ...authHeaders() },
    });

    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Progress, solved challenges, review queue, and achievements for the signed-in user. */
export function fetchSnapshot(): Promise<LearnerSnapshotResponse | null> {
  return authedJson<LearnerSnapshotResponse>("/progress/snapshot");
}

/** Merge this browser's progress into the account; returns the merged account state. */
export function importSnapshot(snapshot: LearnerSnapshot): Promise<LearnerSnapshotResponse | null> {
  return authedJson<LearnerSnapshotResponse>("/progress/import", { body: snapshot });
}

/** Record a solved type challenge on the account (first solve awards XP). */
export function syncChallengeSolve(record: ChallengeRecord): Promise<SaveChallengeResponse | null> {
  return authedJson<SaveChallengeResponse>("/challenges", { body: record });
}

/** Send quiz/review answers to be graded and applied to the account's review queue. */
export function syncReviewAnswers(answers: ReviewAnswer[]): Promise<RecordAnswersResponse | null> {
  return authedJson<RecordAnswersResponse>("/review/answers", { body: { answers } });
}

/** The account's tutor levels, unvalidated: parse before use. */
export function fetchTutorState(): Promise<unknown> {
  return authedJson<unknown>("/tutor");
}

/** Merge this browser's tutor levels into the account; returns the merged state, unvalidated. */
export function importTutorState(state: TutorState): Promise<unknown> {
  return authedJson<unknown>("/tutor", { body: state });
}

export async function syncLessonProgress(record: LessonProgressRecord): Promise<SaveProgressResponse | null> {
  if (LOCAL_ONLY) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/progress`, {
      body: JSON.stringify(record),
      headers: {
        "Content-Type": "application/json",
        // When signed in, this binds the save to the user so XP and
        // achievements persist server-side. Anonymous saves omit it.
        ...authHeaders(),
      },
      method: "POST",
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as SaveProgressResponse;
  } catch {
    return null;
  }
}
