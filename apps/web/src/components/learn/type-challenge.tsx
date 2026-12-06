"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { TypeChallengeInteractive } from "@software-learning/shared";
import { challengeXp, lessonIdFromChallengeId } from "@software-learning/shared";
import { getLessonCatalog } from "@software-learning/learning-content";
import { getToken } from "@/lib/auth";
import { CHALLENGE_PROGRESS_EVENT, getChallengeState, saveChallengeState } from "@/lib/challenge-progress";
import { syncChallengeSolve } from "@/lib/progress-api";
import { IconConforms, IconMiss, IconOpen } from "@/components/learn/icons";
import { InlineText } from "@/components/learn/inline-text";
import { checkTypes, preloadTypeChecker } from "@/lib/type-checker";
import type { CheckDiagnostic, CheckResult } from "@/lib/type-checker";

interface TypeChallengeProps {
  challenge: TypeChallengeInteractive;
  challengeId: string;
  /** Clause number, e.g. "3.2.4". */
  number: string;
}

type Status = "idle" | "checking" | "done" | "failed";

const AUTO_CHECK_DELAY_MS = 450;

/**
 * "Make this compile": a strict-mode TypeScript editor backed by the real
 * compiler running in a Web Worker. Solved means zero errors in the
 * learner's code and in the read-only checks, without banned escape hatches.
 */
export function TypeChallenge({ challenge, challengeId, number }: TypeChallengeProps) {
  const { checks = "", compilerOptions, goal, hints, prelude = "", solution, starter } = challenge;
  const banned = challenge.banned ?? ["any", "ts-ignore"];

  const [code, setCode] = useState(starter);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "synced" | "local-only">("idle");

  const gutterRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);

  const lessonId = lessonIdFromChallengeId(challengeId);
  const catalogEntry = getLessonCatalog()[lessonId];
  const rewardXp = catalogEntry ? challengeXp(catalogEntry.xp, catalogEntry.challengeIds.length) : 0;

  // Restore saved code + solved state after hydration, and follow changes
  // made elsewhere (e.g. adopting the account's solves after sign-in).
  useEffect(() => {
    const saved = getChallengeState(challengeId);
    if (saved?.code) {
      setCode(saved.code);
    }

    function refreshSolved() {
      setSolved(getChallengeState(challengeId)?.solved ?? false);
    }

    refreshSolved();
    window.addEventListener(CHALLENGE_PROGRESS_EVENT, refreshSolved);
    return () => window.removeEventListener(CHALLENGE_PROGRESS_EVENT, refreshSolved);
  }, [challengeId]);

  /** First solve: record it on the account when signed in; otherwise it uploads at sign-in. */
  function syncFirstSolve(solvedAt: string) {
    if (!getToken()) {
      setSyncState("local-only");
      return;
    }

    setSyncState("syncing");
    void syncChallengeSolve({ challengeId, lessonId, solvedAt }).then((response) => {
      setSyncState(response ? "synced" : "local-only");
      if (response) {
        // Let server-backed views refetch now that the API has the solve.
        window.dispatchEvent(new CustomEvent(CHALLENGE_PROGRESS_EVENT));
      }
    });
  }

  async function runCheck(source: string) {
    const requestId = ++requestRef.current;
    setStatus("checking");
    setError(null);

    try {
      const next = await checkTypes({ banned, checks, code: source, compilerOptions, prelude });
      if (requestId !== requestRef.current) {
        return;
      }

      const passed = next.diagnostics.length === 0 && next.violations.length === 0;
      setResult(next);
      setStatus("done");
      if (passed) {
        setSolved(true);
      }
      const solvedAt = new Date().toISOString();
      const firstSolve = saveChallengeState(challengeId, {
        code: source,
        solved: passed,
        solvedAt: passed ? solvedAt : undefined,
      });
      if (firstSolve) {
        syncFirstSolve(solvedAt);
      }
    } catch (checkError) {
      if (requestId === requestRef.current) {
        setStatus("failed");
        setError(checkError instanceof Error ? checkError.message : "Type check failed.");
      }
    }
  }

  // Re-check shortly after the learner stops typing, like an editor would.
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const timer = window.setTimeout(() => void runCheck(code), AUTO_CHECK_DELAY_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, dirty]);

  function updateCode(next: string) {
    setCode(next);
    setDirty(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void runCheck(code);
      return;
    }

    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      const target = event.currentTarget;
      const { selectionEnd, selectionStart } = target;
      const next = `${code.slice(0, selectionStart)}  ${code.slice(selectionEnd)}`;
      updateCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = selectionStart + 2;
        target.selectionEnd = selectionStart + 2;
      });
    }
  }

  function reset() {
    setCode(starter);
    setResult(null);
    setStatus("idle");
    setDirty(false);
    saveChallengeState(challengeId, { code: starter, solved: false });
  }

  const codeErrors = result?.diagnostics.filter((diagnostic) => diagnostic.section === "code") ?? [];
  const errorLines = new Set(codeErrors.map((diagnostic) => diagnostic.line));
  const lineCount = code.split("\n").length;
  const passedNow = status === "done" && result?.diagnostics.length === 0 && result.violations.length === 0;
  const errorCount = (result?.diagnostics.length ?? 0) + (result?.violations.length ?? 0);

  return (
    <div className={passedNow ? "conformance passed" : solved ? "conformance solved" : "conformance"}>
      <div className="conformance-head">
        <span className="conformance-label">
          Compiler test {number}
          {rewardXp > 0 ? <span className="conformance-reward">+{rewardXp} XP</span> : null}
        </span>
        <span className={solved ? "conformance-state solved" : "conformance-state"}>
          {solved ? <IconConforms /> : <IconOpen />}
          {solved ? "Passed" : "Not passed yet"}
        </span>
      </div>
      <p className="conformance-goal">
        <InlineText text={goal} />
      </p>

      {prelude ? (
        <div className="code-pane readonly">
          <div className="code-pane-title">Given · read-only</div>
          <pre>
            <code>{prelude}</code>
          </pre>
        </div>
      ) : null}

      <div className="code-pane editor">
        <div className="code-pane-title">
          <span>Your code · strict mode{describeFlags(compilerOptions)}</span>
          <span className="code-pane-status" aria-live="polite">
            {status === "checking"
              ? "Checking…"
              : status === "failed"
                ? "Checker unavailable"
                : status === "done"
                  ? passedNow
                    ? "0 errors"
                    : `${errorCount} ${errorCount === 1 ? "problem" : "problems"}`
                  : "Not checked yet"}
          </span>
        </div>
        <div className="type-challenge-body">
          <div className="type-challenge-gutter" ref={gutterRef} aria-hidden="true">
            {Array.from({ length: lineCount }, (_, index) => (
              <span className={errorLines.has(index + 1) ? "has-error" : undefined} key={index}>
                {index + 1}
              </span>
            ))}
          </div>
          <textarea
            aria-label={`Code editor for compiler test ${number}`}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="type-challenge-input"
            onChange={(event) => updateCode(event.target.value)}
            onFocus={preloadTypeChecker}
            onKeyDown={handleKeyDown}
            onScroll={(event) => {
              if (gutterRef.current) {
                gutterRef.current.scrollTop = event.currentTarget.scrollTop;
              }
            }}
            rows={Math.min(Math.max(lineCount + 1, 6), 22)}
            spellCheck={false}
            value={code}
          />
        </div>
      </div>

      {checks ? (
        <div className="code-pane readonly">
          <div className="code-pane-title">Checks · these must compile too</div>
          <pre>
            <code>{checks}</code>
          </pre>
        </div>
      ) : null}

      <div className="conformance-actions">
        <button className="action-primary" disabled={status === "checking"} onClick={() => void runCheck(code)} type="button">
          Run the compiler
        </button>
        <button
          className="action-secondary"
          disabled={hintsShown >= hints.length}
          onClick={() => setHintsShown((count) => count + 1)}
          type="button"
        >
          {hintsShown >= hints.length ? "No more hints" : `Hint ${hintsShown + 1} of ${hints.length}`}
        </button>
        <button
          className="action-secondary"
          disabled={status === "idle" && !solved}
          onClick={() => setShowSolution((value) => !value)}
          type="button"
        >
          {showSolution ? "Hide solution" : "Show solution"}
        </button>
        <button className="action-quiet" onClick={reset} type="button">
          Reset code
        </button>
        <span className="conformance-shortcut">
          <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs it
        </span>
      </div>

      {error ? (
        <p className="conformance-error" role="alert">
          The compiler couldn&apos;t run: {error}
        </p>
      ) : null}

      {status === "done" && result ? (
        passedNow ? (
          <p className="conformance-stamp" aria-live="polite">
            <IconConforms />
            <span>
              <strong>Passed.</strong> tsc --strict reports 0 errors.
              {syncState === "syncing" ? " Saving to your account…" : null}
              {syncState === "synced" ? " Saved to your account." : null}
              {syncState === "local-only" ? " Saved in this browser; sign in to add it to your account." : null}
            </span>
          </p>
        ) : (
          <ol className="conformance-problems">
            {result.violations.map((violation) => (
              <li key={violation}>
                <span className="conformance-where">
                  <IconMiss /> Not allowed
                </span>
                {violation}
              </li>
            ))}
            {result.diagnostics.map((diagnostic, index) => (
              <li key={`${diagnostic.section}-${diagnostic.line}-${diagnostic.column}-${index}`}>
                <span className="conformance-where">
                  <IconMiss /> {describeLocation(diagnostic, checks)}
                </span>
                {diagnostic.section === "checks" ? <code>{checkLine(diagnostic, checks)}</code> : diagnostic.message}
              </li>
            ))}
          </ol>
        )
      ) : null}

      {hintsShown > 0 ? (
        <ol className="conformance-hints">
          {hints.slice(0, hintsShown).map((hint) => (
            <li key={hint}>
              <InlineText text={hint} />
            </li>
          ))}
        </ol>
      ) : null}

      {showSolution ? (
        <div className="code-pane readonly">
          <div className="code-pane-title">Reference solution</div>
          <pre>
            <code>{solution}</code>
          </pre>
        </div>
      ) : null}
    </div>
  );
}

function describeFlags(options: TypeChallengeInteractive["compilerOptions"]): string {
  const flags = Object.entries(options ?? {})
    .filter(([, enabled]) => enabled)
    .map(([flag]) => flag);
  return flags.length > 0 ? ` + ${flags.join(", ")}` : "";
}

function describeLocation(diagnostic: CheckDiagnostic, checks: string): string {
  if (diagnostic.section === "checks") {
    return checks.split("\n").length > 1 ? `Check on line ${diagnostic.line} fails` : "Check fails";
  }
  if (diagnostic.section === "prelude") {
    return `Given code, line ${diagnostic.line}`;
  }
  return `Line ${diagnostic.line}:${diagnostic.column}`;
}

/** Failed check lines read better than "'false' does not satisfy 'true'". */
function checkLine(diagnostic: CheckDiagnostic, checks: string): string {
  return checks.split("\n")[diagnostic.line - 1]?.trim() || diagnostic.message;
}
