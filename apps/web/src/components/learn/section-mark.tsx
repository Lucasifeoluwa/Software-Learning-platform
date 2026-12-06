"use client";

import { IconConforms, IconFlag, IconOpen, IconPartial } from "@/components/learn/icons";
import { sectionStatus, STATUS_LABEL, useLearnerState } from "@/lib/use-learner-state";

/**
 * The margin mark for one section: complete, in progress, or not started,
 * and a flag on the section the learner is reading now.
 */
export function SectionMark({ lessonId, current = false }: { lessonId: string; current?: boolean }) {
  const state = useLearnerState();
  const status = sectionStatus(state.standings[lessonId]);
  const label = current ? `You are here · ${STATUS_LABEL[status]}` : STATUS_LABEL[status];

  return (
    <span className={`mark mark-${status}${current ? " mark-current" : ""}`} title={label}>
      {current ? (
        <IconFlag title={label} />
      ) : status === "conforms" ? (
        <IconConforms title={label} />
      ) : status === "in-progress" ? (
        <IconPartial title={label} />
      ) : (
        <IconOpen title={label} />
      )}
    </span>
  );
}

/** "12 of 43" style count of completed sections among the given lesson ids. */
export function CompletedCount({ lessonIds }: { lessonIds: string[] }) {
  const state = useLearnerState();
  const done = lessonIds.filter((id) => state.standings[id]?.completed).length;

  return (
    <span className="tabular">
      {done} of {lessonIds.length}
    </span>
  );
}
