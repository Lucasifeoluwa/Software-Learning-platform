"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { LessonStanding } from "@software-learning/shared";
import { evaluateAchievements, summarizeLearner } from "@software-learning/shared";
import { getLessonCatalog } from "@software-learning/learning-content";
import { AUTH_CHANGED_EVENT, getToken } from "@/lib/auth";
import { CHALLENGE_PROGRESS_EVENT } from "@/lib/challenge-progress";
import { getLearnerSummary, LESSON_PROGRESS_EVENT } from "@/lib/local-progress";
import { fetchSnapshot } from "@/lib/progress-api";

export interface LearnerState {
  /** Per-lesson XP and completion, keyed by lesson id. */
  standings: Record<string, LessonStanding>;
  totalXp: number;
  lessonsCompleted: number;
  perfectLessons: number;
  currentStreakDays: number;
  achievementCodes: string[];
  /** Where the data came from. "server" once a signed-in fetch succeeds. */
  source: "server" | "local";
  loading: boolean;
}

const EMPTY: LearnerState = {
  achievementCodes: [],
  currentStreakDays: 0,
  lessonsCompleted: 0,
  loading: true,
  perfectLessons: 0,
  source: "local",
  standings: {},
  totalXp: 0,
};

function localState(): LearnerState {
  const summary = getLearnerSummary();

  return {
    achievementCodes: evaluateAchievements(summary),
    currentStreakDays: summary.currentStreakDays,
    lessonsCompleted: summary.lessonsCompleted,
    loading: false,
    perfectLessons: summary.perfectLessons,
    source: "local",
    standings: summary.standings,
    totalXp: summary.totalXp,
  };
}

const LearnerStateContext = createContext<LearnerState>(EMPTY);

/**
 * Loads learner state once for the whole app, so the many section marks on a
 * page share one fetch. Prefers server data when signed in (falling back to
 * local if the API is unreachable) and browser-local progress when signed
 * out; both paths use the same shared XP and completion rules. Re-reads on
 * sign-in/out and whenever a lesson or challenge is saved.
 */
export function LearnerStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearnerState>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      if (!getToken()) {
        if (!cancelled) {
          setState(localState());
        }
        return;
      }

      // Signed in: prefer the server as the source of truth.
      const snapshot = await fetchSnapshot();

      if (cancelled) {
        return;
      }

      if (snapshot) {
        const totals = summarizeLearner(getLessonCatalog(), snapshot.progress, snapshot.challenges);
        setState({
          achievementCodes: snapshot.achievements.map((achievement) => achievement.code),
          currentStreakDays: totals.currentStreakDays,
          lessonsCompleted: totals.lessonsCompleted,
          loading: false,
          perfectLessons: totals.perfectLessons,
          source: "server",
          standings: totals.standings,
          totalXp: totals.totalXp,
        });
        return;
      }

      // Token present but the API did not answer — degrade to local data.
      setState(localState());
    }

    void refresh();

    const onChange = () => {
      void refresh();
    };
    const events = [AUTH_CHANGED_EVENT, LESSON_PROGRESS_EVENT, CHALLENGE_PROGRESS_EVENT];

    for (const event of events) {
      window.addEventListener(event, onChange);
    }

    return () => {
      cancelled = true;
      for (const event of events) {
        window.removeEventListener(event, onChange);
      }
    };
  }, []);

  return <LearnerStateContext.Provider value={state}>{children}</LearnerStateContext.Provider>;
}

export function useLearnerState(): LearnerState {
  return useContext(LearnerStateContext);
}

/** Lesson ids that are fully complete (quiz passed and every challenge solved). */
export function completedLessonIds(standings: Record<string, LessonStanding>): Set<string> {
  return new Set(Object.values(standings).filter((standing) => standing.completed).map((standing) => standing.lessonId));
}

export type SectionStatus = "conforms" | "in-progress" | "not-started";

export function sectionStatus(standing: LessonStanding | undefined): SectionStatus {
  return standing?.completed ? "conforms" : standing ? "in-progress" : "not-started";
}

export const STATUS_LABEL: Record<SectionStatus, string> = {
  conforms: "Complete",
  "in-progress": "In progress",
  "not-started": "Not started",
};
