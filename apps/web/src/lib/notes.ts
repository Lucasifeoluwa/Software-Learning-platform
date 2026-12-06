const STORAGE_KEY = "software-learning:notes";

export const NOTES_EVENT = "notes-updated";

export interface ModuleNote {
  text: string;
  updatedAt: string;
}

type NotesMap = Record<string, ModuleNote>;

/** Notes are kept per module: `"<track>:<module>"`. */
export function toModuleKey(trackSlug: string, moduleSlug: string): string {
  return `${trackSlug}:${moduleSlug}`;
}

function readNotes(): NotesMap {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEY);
    return storedValue ? (JSON.parse(storedValue) as NotesMap) : {};
  } catch {
    return {};
  }
}

export function getNote(moduleKey: string): ModuleNote | null {
  return readNotes()[moduleKey] ?? null;
}

export function getAllNotes(): NotesMap {
  return readNotes();
}

/** Save (or, when blank, remove) a module's notes. Returns false if storage is unavailable. */
export function saveNote(moduleKey: string, text: string, at: string = new Date().toISOString()): boolean {
  const notes = readNotes();

  if (text.trim()) {
    notes[moduleKey] = { text, updatedAt: at };
  } else {
    delete notes[moduleKey];
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    return false;
  }

  window.dispatchEvent(new CustomEvent(NOTES_EVENT, { detail: moduleKey }));
  return true;
}
