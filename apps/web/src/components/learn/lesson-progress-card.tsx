"use client";

import { challengeXp } from "@software-learning/shared";
import { getLessonCatalog } from "@software-learning/learning-content";
import { sectionStatus, STATUS_LABEL, useLearnerState } from "@/lib/use-learner-state";

interface LessonProgressCardProps {
  lessonId: string;
  totalQuestions: number;
  xp: number;
}

/** Where you stand in this section: status, best quiz score, compiler tests, XP. */
export function LessonProgressCard({ lessonId, totalQuestions, xp }: LessonProgressCardProps) {
  const state = useLearnerState();
  const standing = state.standings[lessonId];
  const status = sectionStatus(standing);
  const challengeCount = getLessonCatalog()[lessonId]?.challengeIds.length ?? 0;
  const availableXp = xp + challengeCount * challengeXp(xp, challengeCount);

  return (
    <section aria-label="Your standing in this section" className={`standing standing-${status}`}>
      <dl>
        <div>
          <dt>Status</dt>
          <dd className={`status-text status-${status}`}>
            {standing?.quizPassed && !standing.completed ? "Compiler test left" : STATUS_LABEL[status]}
          </dd>
        </div>
        <div>
          <dt>Best score</dt>
          <dd className="tabular">
            {standing?.totalQuestions ? `${standing.score} of ${standing.totalQuestions}` : `0 of ${totalQuestions}`}
          </dd>
        </div>
        {challengeCount > 0 ? (
          <div>
            <dt>Compiler tests</dt>
            <dd className="tabular">
              {standing?.challengesSolved ?? 0} of {challengeCount}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>XP</dt>
          <dd className="tabular">
            {standing?.earnedXp ?? 0} of {availableXp}
          </dd>
        </div>
      </dl>
      <div aria-hidden="true" className="standing-meter">
        <span style={{ transform: `scaleX(${Math.min((standing?.earnedXp ?? 0) / Math.max(availableXp, 1), 1)})` }} />
      </div>
    </section>
  );
}
