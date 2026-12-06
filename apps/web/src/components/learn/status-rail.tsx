"use client";

import { sectionStatus, STATUS_LABEL, useLearnerState } from "@/lib/use-learner-state";

/**
 * The spec's status band, turned to the learner: a vertical rail down the
 * page's left edge naming this section and where you stand in it. Its fill
 * steps from open to tinted to solid as the section moves to complete.
 */
export function StatusRail({ lessonId, section }: { lessonId: string; section: string }) {
  const state = useLearnerState();
  const status = sectionStatus(state.standings[lessonId]);

  return (
    <div aria-hidden="true" className={`status-rail status-${status}`}>
      <span>
        §{section} · {STATUS_LABEL[status]}
      </span>
    </div>
  );
}

/** The same status as inline text, for the document meta line. */
export function StatusText({ lessonId }: { lessonId: string }) {
  const state = useLearnerState();
  const status = sectionStatus(state.standings[lessonId]);

  return <span className={`status-text status-${status}`}>{STATUS_LABEL[status]}</span>;
}
