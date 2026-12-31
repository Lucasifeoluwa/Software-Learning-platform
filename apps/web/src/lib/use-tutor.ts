"use client";

import { useEffect, useMemo, useState } from "react";
import type { SkillStanding, TrackSlug, TutorSkill, TutorState } from "@software-learning/shared";
import { emptyTutorState, skillStanding } from "@software-learning/shared";
import { getTutorSkills } from "@software-learning/learning-content";
import { sectionsInModule } from "@/lib/numbering";
import { getTutorState, TUTOR_EVENT } from "@/lib/tutor-progress";
import { type LearnerState, useLearnerState } from "@/lib/use-learner-state";

/** The learner's tutor state, kept current across tabs of the app. `ready` is false until it has been read. */
export function useTutorState(): { ready: boolean; state: TutorState } {
  const [value, setValue] = useState<{ ready: boolean; state: TutorState }>({ ready: false, state: emptyTutorState() });

  useEffect(() => {
    const refresh = () => setValue({ ready: true, state: getTutorState() });
    refresh();
    window.addEventListener(TUTOR_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(TUTOR_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return value;
}

/** Level 5 also needs every compiler test in the chapter solved. */
export function chapterTestsSolved(
  standings: LearnerState["standings"],
  trackSlug: TrackSlug,
  moduleSlug: string,
): boolean {
  return sectionsInModule(trackSlug, moduleSlug).every((entry) => {
    const standing = standings[entry.lessonId];
    return standing !== undefined && standing.challengesSolved >= standing.challengesTotal;
  });
}

export interface SkillRow {
  skill: TutorSkill;
  standing: SkillStanding;
}

/** Every chapter of a track with its current level. */
export function useSkillRows(trackSlug: TrackSlug, state: TutorState): SkillRow[] {
  const { standings } = useLearnerState();

  return useMemo(
    () =>
      getTutorSkills(trackSlug).map((skill) => ({
        skill,
        standing: skillStanding(skill, state, chapterTestsSolved(standings, trackSlug, skill.moduleSlug)),
      })),
    [standings, state, trackSlug],
  );
}
