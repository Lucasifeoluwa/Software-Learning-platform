"use client";

import { useState } from "react";
import { exportTutorSave, getTutorState, importTutorSave } from "@/lib/tutor-progress";
import { syncTutorState } from "@/lib/tutor-sync";

/** "Save state" and "resume from": move levels between devices without an account. */
export function SavePanel() {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  async function save() {
    const saved = exportTutorSave(getTutorState());
    setText(saved);
    try {
      await navigator.clipboard.writeText(saved);
      setMessage("Copied. Paste it here on your other device and press Resume.");
    } catch {
      setMessage("Copy the text above, then paste it here on your other device.");
    }
  }

  function resume() {
    if (importTutorSave(text)) {
      void syncTutorState(true);
      setText("");
      setMessage("Resumed. The latest answer to each question was kept.");
    } else {
      setMessage("That isn't a saved state. Paste the whole line, starting with SLP-TUTOR-1.");
    }
  }

  return (
    <details className="tutor-save">
      <summary>Move to another device</summary>
      <p>If you&apos;re signed in and the API is running, levels sync on their own. Otherwise, carry them over as text.</p>
      <label>
        <span className="visually-hidden">Saved state</span>
        <textarea onChange={(event) => setText(event.target.value)} rows={3} spellCheck={false} value={text} />
      </label>
      <div className="quiz-actions">
        <button className="action-secondary" onClick={() => void save()} type="button">
          Save state
        </button>
        <button className="action-secondary" disabled={!text.trim()} onClick={resume} type="button">
          Resume
        </button>
      </div>
      <p aria-live="polite">{message}</p>
    </details>
  );
}
