"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { challengeXp, isReviewDue } from "@software-learning/shared";
import { courseTracks, getLessonCatalog } from "@software-learning/learning-content";
import { ContinueLink } from "@/components/learn/continue-link";
import { DocHeader } from "@/components/learn/doc-header";
import { SectionMark } from "@/components/learn/section-mark";
import { TutorTracks } from "@/components/tutor/tutor-tracks";
import { allSections, partNumeral, sectionsInTrack } from "@/lib/numbering";
import { getReviewItems, REVIEW_EVENT } from "@/lib/review-progress";
import { useLearnerState } from "@/lib/use-learner-state";

function availableXp(lessonId: string): number {
  const entry = getLessonCatalog()[lessonId];
  return entry ? entry.xp + entry.challengeIds.length * challengeXp(entry.xp, entry.challengeIds.length) : 0;
}

const number = new Intl.NumberFormat("en");

export function DashboardView() {
  const state = useLearnerState();
  const [reviewDue, setReviewDue] = useState(0);

  useEffect(() => {
    const refresh = () => setReviewDue(getReviewItems().filter(isReviewDue).length);
    refresh();
    window.addEventListener(REVIEW_EVENT, refresh);
    return () => window.removeEventListener(REVIEW_EVENT, refresh);
  }, []);

  const sections = allSections();
  const curriculumXp = sections.reduce((sum, entry) => sum + availableXp(entry.lessonId), 0);
  const upcoming = sections.filter((entry) => !state.standings[entry.lessonId]?.completed).slice(0, 4);

  return (
    <>
      <DocHeader
        actions={
          <>
            <ContinueLink />
            <Link className="action-secondary" href="/review">
              Review{reviewDue > 0 ? ` (${reviewDue} due)` : ""}
            </Link>
          </>
        }
        lede={
          <p>
            You&apos;ve completed <strong className="tabular">{state.lessonsCompleted}</strong> of {sections.length}{" "}
            sections and earned <strong className="tabular">{number.format(state.totalXp)}</strong> of{" "}
            {number.format(curriculumXp)} XP.{" "}
            {state.currentStreakDays > 0
              ? `You're on a ${state.currentStreakDays}-day streak.`
              : "Study today to start a streak."}{" "}
            {state.perfectLessons > 0
              ? `${state.perfectLessons} ${state.perfectLessons === 1 ? "quiz" : "quizzes"} with a perfect score.`
              : null}
          </p>
        }
        meta={<span>{state.source === "server" ? "Synced to your account" : "Saved in this browser; sign in to sync"}</span>}
        title="Where you stand"
      />

      <section aria-labelledby="by-part" className="doc-section">
        <h2 className="section-heading" id="by-part">
          By part
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Sections complete</th>
              <th className="numeric" scope="col">
                XP
              </th>
            </tr>
          </thead>
          <tbody>
            {courseTracks.map((track, index) => {
              const partSections = sectionsInTrack(track.slug);
              const done = partSections.filter((entry) => state.standings[entry.lessonId]?.completed).length;
              const xp = partSections.reduce((sum, entry) => sum + (state.standings[entry.lessonId]?.earnedXp ?? 0), 0);
              const xpTotal = partSections.reduce((sum, entry) => sum + availableXp(entry.lessonId), 0);

              return (
                <tr key={track.slug}>
                  <th scope="row">
                    <Link href={`/learn/${track.slug}`}>
                      <span className="table-num">Part {partNumeral(index)}</span> {track.title}
                    </Link>
                  </th>
                  <td>
                    <span className="meter-row">
                      <span className="meter" aria-hidden="true">
                        <span style={{ width: `${(done / Math.max(partSections.length, 1)) * 100}%` }} />
                      </span>
                      <span className="tabular">
                        {done} of {partSections.length}
                      </span>
                    </span>
                  </td>
                  <td className="numeric tabular">
                    {number.format(xp)} / {number.format(xpTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="mastery" className="doc-section">
        <h2 className="section-heading" id="mastery">
          What the tutor has seen you do
        </h2>
        <div className="table-scroll">
          <TutorTracks />
        </div>
      </section>

      {upcoming.length > 0 ? (
        <section aria-labelledby="next-up" className="doc-section">
          <h2 className="section-heading" id="next-up">
            Next up
          </h2>
          <ol className="section-list compact">
            {upcoming.map((entry) => (
              <li key={entry.lessonId}>
                <Link className="section-entry" href={entry.href}>
                  <SectionMark lessonId={entry.lessonId} />
                  <span className="section-entry-num">§{entry.section}</span>
                  <span className="section-entry-body">
                    <span className="section-entry-title">{entry.lesson.title}</span>
                    <span className="section-entry-summary">
                      Part {entry.part} {entry.track.title} · {entry.module.title}
                    </span>
                  </span>
                  <span className="section-entry-meta">{entry.lesson.durationMinutes} min</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  );
}
