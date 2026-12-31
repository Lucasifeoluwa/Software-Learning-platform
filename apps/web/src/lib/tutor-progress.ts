import type { TutorState } from "@software-learning/shared";
import { emptyTutorState, mergeTutorStates, parseTutorState } from "@software-learning/shared";
import { getAllTutorSkills } from "@software-learning/learning-content";

const STORAGE_KEY = "software-learning:tutor";

/** Marks a pasted save as ours, so other text is refused politely. */
const SAVE_PREFIX = "SLP-TUTOR-1 ";

export const TUTOR_EVENT = "tutor-updated";

/** Holds the session's answers while they can't be stored (private mode, full storage). */
let memory: string | null = null;

export function getTutorState(): TutorState {
  if (typeof window === "undefined") {
    return emptyTutorState();
  }

  let raw = memory;

  try {
    raw ??= window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: start fresh.
  }

  return (raw ? parseText(raw) : null) ?? emptyTutorState();
}

function parseText(text: string): TutorState | null {
  try {
    return parseTutorState(JSON.parse(text), getAllTutorSkills());
  } catch {
    return null;
  }
}

export function writeTutorState(state: TutorState) {
  const raw = JSON.stringify(state);
  memory = raw;

  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
    memory = null;
  } catch {
    // Storage can be unavailable; the session still works.
  }

  window.dispatchEvent(new CustomEvent(TUTOR_EVENT));
}

/** "Save state": one line of text that can be pasted on another device. */
export function exportTutorSave(state: TutorState): string {
  return SAVE_PREFIX + JSON.stringify(state);
}

/** "Resume from": merge a pasted save. Returns false when the text isn't one. */
export function importTutorSave(text: string): boolean {
  const trimmed = text.trim();
  const saved = trimmed.startsWith(SAVE_PREFIX) ? parseText(trimmed.slice(SAVE_PREFIX.length)) : null;

  if (!saved) {
    return false;
  }

  writeTutorState(mergeTutorStates(getTutorState(), saved));
  return true;
}
