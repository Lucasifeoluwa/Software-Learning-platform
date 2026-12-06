import type { ChallengeRecord } from "@software-learning/shared";
import { lessonIdFromChallengeId } from "@software-learning/shared";

export { toChallengeId } from "@software-learning/shared";

const STORAGE_KEY = "software-learning:type-challenges";

export const CHALLENGE_PROGRESS_EVENT = "challenge-progress-updated";

export interface ChallengeState {
  code: string;
  solved: boolean;
  solvedAt?: string;
}

type ChallengeMap = Record<string, ChallengeState>;

function readChallengeMap(): ChallengeMap {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEY);
    return storedValue ? (JSON.parse(storedValue) as ChallengeMap) : {};
  } catch {
    return {};
  }
}

function writeChallengeMap(challengeMap: ChallengeMap) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(challengeMap));
  } catch {
    // Storage can be unavailable (private mode); the challenge still works.
  }

  window.dispatchEvent(new CustomEvent(CHALLENGE_PROGRESS_EVENT));
}

export function getChallengeState(challengeId: string): ChallengeState | null {
  return readChallengeMap()[challengeId] ?? null;
}

/**
 * Save the editor contents and solved flag. Returns true when this save is
 * the first time the challenge was solved, so the caller can sync it.
 */
export function saveChallengeState(challengeId: string, state: ChallengeState): boolean {
  const challengeMap = readChallengeMap();
  const previous = challengeMap[challengeId];
  // Once solved, stay solved even if the learner keeps experimenting.
  challengeMap[challengeId] = previous?.solved
    ? { ...state, solved: true, solvedAt: previous.solvedAt }
    : state;
  writeChallengeMap(challengeMap);

  return !previous?.solved && state.solved;
}

/** Solved challenges in the shape the API and the shared XP rules use. */
export function getSolvedChallenges(): ChallengeRecord[] {
  return Object.entries(readChallengeMap()).flatMap(([challengeId, state]) =>
    state.solved
      ? [{ challengeId, lessonId: lessonIdFromChallengeId(challengeId), solvedAt: state.solvedAt ?? new Date(0).toISOString() }]
      : [],
  );
}

/**
 * Adopt the account's solved set (after sign-in). Editor drafts are kept for
 * challenges the account has solved; solved flags not on the account are dropped.
 */
export function replaceSolvedChallenges(records: ChallengeRecord[], keepDrafts: boolean) {
  const previous = keepDrafts ? readChallengeMap() : {};
  const next: ChallengeMap = {};

  for (const [challengeId, state] of Object.entries(previous)) {
    next[challengeId] = { code: state.code, solved: false };
  }

  for (const record of records) {
    next[record.challengeId] = {
      code: previous[record.challengeId]?.code ?? "",
      solved: true,
      solvedAt: record.solvedAt,
    };
  }

  writeChallengeMap(next);
}
