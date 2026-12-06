"use client";

import { useCallback, useEffect, useState } from "react";
import type { LoopFlowVisual } from "@software-learning/shared";

interface LoopFlowProps {
  visual: LoopFlowVisual;
}

/**
 * Animated explainer: walks through the phases of a loop one step at a time.
 * Auto-plays, but the learner can pause and scrub with the controls.
 */
export function LoopFlow({ visual }: LoopFlowProps) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const stepCount = visual.steps.length;

  useEffect(() => {
    if (!playing) {
      return;
    }

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % stepCount);
    }, 1600);

    return () => window.clearInterval(timer);
  }, [playing, stepCount]);

  const step = useCallback(
    (direction: 1 | -1) => {
      setPlaying(false);
      setActive((current) => (current + direction + stepCount) % stepCount);
    },
    [stepCount],
  );

  return (
    <div className="loop-flow" aria-label="Animated step-by-step walkthrough">
      <div className="loop-flow-caption">
        <code>{visual.caption}</code>
      </div>
      <ol className="loop-flow-track">
        {visual.steps.map((item, index) => {
          const state = index === active ? "active" : index < active ? "done" : "upcoming";

          return (
            <li className={`loop-flow-step ${state}`} key={item.label} aria-current={index === active}>
              <span className="loop-flow-badge">{index + 1}</span>
              <span className="loop-flow-label">{item.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="loop-flow-detail" aria-live="polite">
        {visual.steps[active]?.detail}
      </p>
      <div className="loop-flow-actions">
        <button className="action-secondary" onClick={() => step(-1)} type="button">
          Prev
        </button>
        <button className="action-primary" onClick={() => setPlaying((value) => !value)} type="button">
          {playing ? "Pause" : "Play"}
        </button>
        <button className="action-secondary" onClick={() => step(1)} type="button">
          Next
        </button>
      </div>
    </div>
  );
}
