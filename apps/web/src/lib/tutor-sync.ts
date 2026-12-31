"use client";

import type { TutorState } from "@software-learning/shared";
import { emptyTutorState, mergeTutorStates, parseTutorState } from "@software-learning/shared";
import { getAllTutorSkills } from "@software-learning/learning-content";
import { fetchTutorState, importTutorState } from "@/lib/progress-api";
import { getTutorState, writeTutorState } from "@/lib/tutor-progress";

/** Save locally at once, then sync in the background when signed in. */
export function saveTutorState(state: TutorState) {
  writeTutorState(state);
  void syncTutorState(true);
}

/**
 * With `ownsLocal`, merge this browser's levels with the account's. Without
 * it (this browser holds another account's work), adopt the account's levels
 * and upload nothing. Does nothing when signed out or the API can't answer.
 */
export async function syncTutorState(ownsLocal: boolean): Promise<void> {
  if (!ownsLocal) {
    // Never leave another account's levels on screen, even if the fetch fails.
    writeTutorState(emptyTutorState());
  }

  const response = await (ownsLocal ? importTutorState(getTutorState()) : fetchTutorState());
  const remote = parseTutorState(response, getAllTutorSkills());

  if (!remote) {
    return;
  }

  // Merge again: more questions may have been answered while this was in flight.
  const current = getTutorState();
  const merged = mergeTutorStates(current, remote);

  if (JSON.stringify(merged) !== JSON.stringify(current)) {
    writeTutorState(merged);
  }
}
