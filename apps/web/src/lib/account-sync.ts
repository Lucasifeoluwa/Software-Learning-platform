"use client";

import { useEffect } from "react";
import type { LearnerSnapshot, LearnerSnapshotResponse } from "@software-learning/shared";
import { findQuestionByKey, getLessonCatalog, findLessonById } from "@software-learning/learning-content";
import { AUTH_CHANGED_EVENT, getUser } from "@/lib/auth";
import { getSolvedChallenges, replaceSolvedChallenges } from "@/lib/challenge-progress";
import { getAllProgress, replaceAllProgress } from "@/lib/local-progress";
import { fetchSnapshot, importSnapshot } from "@/lib/progress-api";
import { getReviewItems, replaceReviewItems } from "@/lib/review-progress";
import { syncTutorState } from "@/lib/tutor-sync";

/**
 * Which account this browser's stored progress belongs to. Absent means it was
 * made signed out, so it is safe to merge into whichever account signs in.
 */
const OWNER_KEY = "software-learning:local-owner";

export type AccountSyncResult = "synced" | "signed-out" | "failed";

function readOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(userId: string) {
  try {
    window.localStorage.setItem(OWNER_KEY, userId);
  } catch {
    // Without storage there is nothing to protect from cross-account merges.
  }
}

/**
 * Only upload what the API will accept: lessons and questions that still
 * exist, and quiz results whose question count matches the current quiz.
 */
function collectLocalSnapshot(): LearnerSnapshot {
  const catalog = getLessonCatalog();

  return {
    challenges: getSolvedChallenges().filter((record) =>
      catalog[record.lessonId]?.challengeIds.includes(record.challengeId),
    ),
    progress: getAllProgress().filter(
      (record) => findLessonById(record.lessonId)?.lesson.quiz.length === record.totalQuestions,
    ),
    review: getReviewItems().filter((item) => findQuestionByKey(item.questionKey)),
  };
}

function adopt(snapshot: LearnerSnapshotResponse, keepDrafts: boolean) {
  replaceAllProgress(snapshot.progress);
  replaceSolvedChallenges(snapshot.challenges, keepDrafts);
  replaceReviewItems(snapshot.review);
}

let inFlight: Promise<AccountSyncResult> | null = null;

/**
 * Reconcile this browser with the signed-in account. Progress made signed out
 * (or by this same account) is merged up into the account; progress belonging
 * to a different account is not uploaded and is replaced by this account's.
 * Either way the browser then mirrors the account, so lesson pages show the
 * same state on every device.
 */
export function syncAccount(): Promise<AccountSyncResult> {
  inFlight ??= runSync().finally(() => {
    inFlight = null;
  });

  return inFlight;
}

async function runSync(): Promise<AccountSyncResult> {
  const user = getUser();

  if (!user) {
    return "signed-out";
  }

  const owner = readOwner();
  const ownsLocal = owner === null || owner === user.id;
  const response = ownsLocal ? await importSnapshot(collectLocalSnapshot()) : await fetchSnapshot();

  if (!response) {
    return "failed";
  }

  adopt(response, ownsLocal);
  writeOwner(user.id);
  // Separate call: an API without the tutor endpoint still syncs everything else.
  await syncTutorState(ownsLocal);
  return "synced";
}

let syncedThisPageLoad = false;

/** Mount once per page (the nav does): syncs on load when signed in, and on every sign-in. */
export function useAccountSync() {
  useEffect(() => {
    if (!syncedThisPageLoad && getUser()) {
      syncedThisPageLoad = true;
      void syncAccount();
    }

    function handleAuthChanged() {
      if (getUser()) {
        void syncAccount();
      }
    }

    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
  }, []);
}
