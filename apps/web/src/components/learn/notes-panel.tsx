"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconClose, IconDownload, IconNotes } from "@/components/learn/icons";
import { getNote, NOTES_EVENT, saveNote, toModuleKey } from "@/lib/notes";
import { downloadAllNotesPdf, downloadModuleNotes } from "@/lib/notes-export";

interface NotesPanelProps {
  trackSlug: string;
  trackTitle: string;
  moduleSlug: string;
  moduleTitle: string;
}

const OPEN_KEY = "software-learning:notes-open";
const SAVE_DELAY_MS = 400;

type SaveState = "idle" | "saving" | "saved" | "failed";

function readOpen(): boolean {
  try {
    return window.localStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
}

function writeOpen(open: boolean) {
  try {
    window.localStorage.setItem(OPEN_KEY, open ? "1" : "0");
  } catch {
    // Remembering the panel state is a convenience only.
  }
}

/**
 * Side panel for notes on the current module. The same notes show on the
 * module page and on every lesson in it. Saves as you type (browser storage)
 * and downloads as .txt or Word; "All notes" exports every module as one PDF.
 */
export function NotesPanel({ moduleSlug, moduleTitle, trackSlug, trackTitle }: NotesPanelProps) {
  const moduleKey = toModuleKey(trackSlug, moduleSlug);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null);

  useEffect(() => {
    setOpen(readOpen());
    setText(getNote(moduleKey)?.text ?? "");

    function handleUpdate(event: Event) {
      // Another panel instance (or the notes page) changed this module's notes.
      if ((event as CustomEvent<string>).detail === moduleKey && pendingRef.current === null) {
        setText(getNote(moduleKey)?.text ?? "");
      }
    }

    window.addEventListener(NOTES_EVENT, handleUpdate);
    return () => window.removeEventListener(NOTES_EVENT, handleUpdate);
  }, [moduleKey]);

  // Debounced autosave; flush on unmount so navigating away never loses a keystroke.
  useEffect(() => {
    if (pendingRef.current === null) {
      return;
    }
    const timer = window.setTimeout(() => {
      const value = pendingRef.current;
      pendingRef.current = null;
      if (value !== null) {
        setSaveState(saveNote(moduleKey, value) ? "saved" : "failed");
      }
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, moduleKey]);

  useEffect(
    () => () => {
      if (pendingRef.current !== null) {
        saveNote(moduleKey, pendingRef.current);
        pendingRef.current = null;
      }
    },
    [moduleKey],
  );

  // Make room for the panel on wide screens instead of covering the lesson.
  useEffect(() => {
    document.body.classList.toggle("notes-open", open);
    return () => document.body.classList.remove("notes-open");
  }, [open]);

  function toggle(next: boolean) {
    setOpen(next);
    writeOpen(next);
  }

  function updateText(value: string) {
    pendingRef.current = value;
    setText(value);
    setSaveState("saving");
    setMessage(null);
  }

  function flush() {
    if (pendingRef.current !== null) {
      saveNote(moduleKey, pendingRef.current);
      pendingRef.current = null;
      setSaveState("saved");
    }
  }

  function download(format: "txt" | "docx") {
    flush();
    downloadModuleNotes(format, trackSlug, trackTitle, moduleSlug, moduleTitle);
  }

  function downloadAll() {
    flush();
    if (!downloadAllNotesPdf()) {
      setMessage("No notes yet. Write something first.");
    }
  }

  const empty = text.trim() === "";

  return (
    <>
      <button
        aria-controls="notes-panel"
        aria-expanded={open}
        className={open ? "notes-toggle hidden" : "notes-toggle"}
        onClick={() => toggle(true)}
        type="button"
      >
        <IconNotes />
        <span>Notes</span>
      </button>

      <aside aria-label={`Notes for ${moduleTitle}`} className={open ? "notes-panel open" : "notes-panel"} id="notes-panel">
        <div className="notes-panel-head">
          <h2>
            Notes
            <span className="notes-panel-scope">
              {trackTitle} · {moduleTitle}
            </span>
          </h2>
          <button aria-label="Close notes" className="icon-button" onClick={() => toggle(false)} type="button">
            <IconClose />
          </button>
        </div>

        <textarea
          aria-label={`Notes for ${moduleTitle}`}
          className="notes-input"
          onBlur={flush}
          onChange={(event) => updateText(event.target.value)}
          placeholder="Key ideas, questions, snippets. Every section in this chapter shares these notes."
          spellCheck
          value={text}
        />

        <div className="notes-status" aria-live="polite">
          {saveState === "saving" ? "Saving…" : null}
          {saveState === "saved" ? "Saved in this browser" : null}
          {saveState === "failed" ? "Couldn't save: browser storage is unavailable" : null}
          {message}
        </div>

        <div className="notes-actions">
          <button className="action-secondary" disabled={empty} onClick={() => download("txt")} type="button">
            <IconDownload /> .txt
          </button>
          <button className="action-secondary" disabled={empty} onClick={() => download("docx")} type="button">
            <IconDownload /> Word
          </button>
          <button className="action-primary" onClick={downloadAll} type="button">
            <IconDownload /> All notes, PDF
          </button>
        </div>
        <Link className="notes-all-link" href="/notes">
          All notes
        </Link>
      </aside>
    </>
  );
}
