"use client";

import { type FormEvent, useEffect, useState } from "react";
import { InlineText } from "@/components/learn/inline-text";

const PASSCODE_KEY = "software-learning:tutor-passcode";
const ENDPOINT = "/api/tutor-feedback";
const MAX_CHARS = 1200;
const MAX_TURNS = 5;

let enabledCheck: Promise<boolean> | null = null;

function checkEnabled(): Promise<boolean> {
  enabledCheck ??= fetch(ENDPOINT)
    .then((response) => response.json())
    .then((body: { enabled?: boolean }) => body.enabled === true)
    .catch(() => false);
  return enabledCheck;
}

function readPasscode(): string {
  try {
    return window.localStorage.getItem(PASSCODE_KEY) ?? "";
  } catch {
    return "";
  }
}

function storePasscode(passcode: string) {
  try {
    window.localStorage.setItem(PASSCODE_KEY, passcode);
  } catch {
    // Not stored: it will be asked for again next time.
  }
}

interface Turn {
  role: "learner" | "tutor";
  text: string;
}

/** Optional: explain the answer in your own words and have an AI look for gaps. Never changes a level. */
export function ExplainPanel({ questionId }: { questionId: string }) {
  const [enabled, setEnabled] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [passcode, setPasscode] = useState("");
  const [needsPasscode, setNeedsPasscode] = useState(false);
  const [solid, setSolid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void checkEnabled().then((value) => {
      if (!cancelled) {
        const stored = readPasscode();
        setEnabled(value);
        setPasscode(stored);
        setNeedsPasscode(!stored);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!enabled) {
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Turn[] = [...turns, { role: "learner", text: text.trim() }];
    setBusy(true);
    setError("");

    try {
      const response = await fetch(ENDPOINT, {
        body: JSON.stringify({ questionId, turns: next }),
        headers: { "Content-Type": "application/json", "x-tutor-passcode": encodeURIComponent(passcode) },
        method: "POST",
      });
      const body = (await response.json()) as { error?: string; solid?: boolean; text?: string };

      if (response.ok && body.text) {
        storePasscode(passcode);
        setNeedsPasscode(false);
        setTurns([...next, { role: "tutor", text: body.text }]);
        setSolid(body.solid === true);
        setText("");
      } else {
        setNeedsPasscode((current) => current || response.status === 401);
        setError(body.error ?? "Something went wrong.");
      }
    } catch {
      setError("Couldn't reach the AI tutor. Check your connection.");
    }

    setBusy(false);
  }

  const finished = solid || turns.length > MAX_TURNS;

  return (
    <section aria-label="Explain it in your own words" className="tutor-explain">
      <h3>Now explain it in your own words</h3>
      <p className="tutor-due">Optional. An AI looks for gaps, and it can be wrong. It never changes your level.</p>
      <div aria-live="polite" className="tutor-turns">
        {turns.map((turn, index) => (
          <p className={`tutor-turn ${turn.role}`} key={index}>
            <strong>{turn.role === "learner" ? "You" : "AI tutor"}</strong> <InlineText text={turn.text} />
          </p>
        ))}
      </div>
      {finished ? null : (
        <form onSubmit={(event) => void submit(event)}>
          {needsPasscode ? (
            <label className="tutor-typed">
              <span>AI tutor passcode</span>
              <input
                autoComplete="off"
                onChange={(event) => setPasscode(event.target.value)}
                type="password"
                value={passcode}
              />
            </label>
          ) : null}
          <label>
            <span className="visually-hidden">Your explanation</span>
            <textarea
              disabled={busy}
              maxLength={MAX_CHARS}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              value={text}
            />
          </label>
          <button className="action-secondary" disabled={busy || !text.trim() || !passcode} type="submit">
            {busy ? "Reading…" : "Check my explanation"}
          </button>
        </form>
      )}
      {error ? (
        <p className="tutor-missed" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
