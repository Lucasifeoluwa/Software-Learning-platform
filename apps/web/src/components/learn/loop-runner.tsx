"use client";

import { useMemo, useState } from "react";
import type { LoopRunnerInteractive } from "@software-learning/shared";

interface LoopRunnerProps {
  interactive: LoopRunnerInteractive;
}

/**
 * A runnable loop: the learner steps through each iteration and watches the
 * current value, the loop variable, and the growing output.
 */
export function LoopRunner({ interactive }: LoopRunnerProps) {
  const { collection, intro, loopType } = interactive;
  // -1 means "not started". `length` means "finished".
  const [cursor, setCursor] = useState(-1);

  const total = collection.length;
  const started = cursor >= 0;
  const finished = cursor >= total;
  const currentIndex = finished ? total - 1 : cursor;
  const currentValue = started && !finished ? collection[cursor] : null;

  const output = useMemo(() => {
    const upTo = finished ? total : Math.max(cursor + (started ? 1 : 0), 0);
    return collection.slice(0, upTo);
  }, [collection, cursor, finished, started, total]);

  const variableLabel = loopType === "for" ? "index" : loopType === "for-of" ? "topic" : "i";
  const variableValue = finished
    ? "done"
    : !started
      ? "–"
      : loopType === "for-of"
        ? String(currentValue)
        : String(currentIndex);

  function next() {
    setCursor((value) => Math.min(value + 1, total));
  }

  function reset() {
    setCursor(-1);
  }

  return (
    <div className="loop-runner">
      <div className="loop-runner-head">
        <code>{intro}</code>
        <span className="loop-runner-pill">{loopType}</span>
      </div>

      <div className="loop-runner-state">
        <div className="loop-runner-cell">
          <span>{variableLabel}</span>
          <strong>{variableValue}</strong>
        </div>
        <div className="loop-runner-cell">
          <span>current value</span>
          <strong>{finished ? "—" : started ? String(currentValue) : "—"}</strong>
        </div>
        <div className="loop-runner-cell">
          <span>iteration</span>
          <strong>
            {started ? Math.min(cursor + 1, total) : 0}/{total}
          </strong>
        </div>
      </div>

      <ul className="loop-runner-items" aria-label="Collection">
        {collection.map((item, index) => {
          const isCurrent = started && !finished && index === cursor;
          const isPast = index < cursor || finished;
          const className = ["loop-runner-item", isCurrent ? "current" : "", isPast ? "past" : ""]
            .filter(Boolean)
            .join(" ");
          return (
            <li className={className} key={`${item}-${index}`}>
              {item}
            </li>
          );
        })}
      </ul>

      <div className="code-pane">
        <div className="code-pane-title">console</div>
        <pre>
          <code>{output.length ? output.map((item) => `> ${item}`).join("\n") : "> (run the loop)"}</code>
        </pre>
      </div>

      <div className="loop-runner-actions">
        <button className="action-primary" disabled={finished} onClick={next} type="button">
          {started ? "Next iteration" : "Start loop"}
        </button>
        <button className="action-secondary" disabled={!started} onClick={reset} type="button">
          Reset
        </button>
      </div>
      {finished ? <p className="loop-runner-done" aria-live="polite">Loop finished — the condition is now false.</p> : null}
    </div>
  );
}
