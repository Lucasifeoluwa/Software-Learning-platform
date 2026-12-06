"use client";

import Link from "next/link";
import { challengeXp } from "@software-learning/shared";
import { courseTracks, getLessonCatalog } from "@software-learning/learning-content";
import { DocHeader } from "@/components/learn/doc-header";
import { SectionMark } from "@/components/learn/section-mark";
import { partNumeral, sectionsInTrack } from "@/lib/numbering";
import { sectionStatus, STATUS_LABEL, useLearnerState } from "@/lib/use-learner-state";

/** Every section in one table, grouped by part: status, best score, compiler tests, XP. */
export function ProgressView() {
  const state = useLearnerState();
  const catalog = getLessonCatalog();

  return (
    <>
      <DocHeader
        lede={
          <p>
            A section is complete once its review questions are passed and every compiler test in it passes.{" "}
            {state.source === "server" ? "Synced from your account." : "Saved in this browser; sign in to sync across devices."}
          </p>
        }
        title="Progress"
      />

      {courseTracks.map((track, trackIndex) => (
        <section aria-labelledby={`progress-${track.slug}`} className="doc-section" key={track.slug}>
          <h2 className="section-heading" id={`progress-${track.slug}`}>
            <span className="table-num">Part {partNumeral(trackIndex)}</span> {track.title}
          </h2>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Section</th>
                  <th scope="col">Status</th>
                  <th className="numeric" scope="col">
                    Best score
                  </th>
                  <th className="numeric" scope="col">
                    Compiler tests
                  </th>
                  <th className="numeric" scope="col">
                    XP
                  </th>
                </tr>
              </thead>
              <tbody>
                {sectionsInTrack(track.slug).map((entry) => {
                  const standing = state.standings[entry.lessonId];
                  const status = sectionStatus(standing);
                  const challengeIds = catalog[entry.lessonId]?.challengeIds ?? [];
                  const xpTotal = entry.lesson.xp + challengeIds.length * challengeXp(entry.lesson.xp, challengeIds.length);

                  return (
                    <tr className={`row-${status}`} key={entry.lessonId}>
                      <th scope="row">
                        <Link className="table-section" href={entry.href}>
                          <SectionMark lessonId={entry.lessonId} />
                          <span className="table-num">{entry.section}</span>
                          <span>{entry.lesson.title}</span>
                        </Link>
                      </th>
                      <td className={`status-text status-${status}`}>{STATUS_LABEL[status]}</td>
                      <td className="numeric tabular">
                        {standing?.totalQuestions ? `${standing.score}/${standing.totalQuestions}` : "–"}
                      </td>
                      <td className="numeric tabular">
                        {standing?.challengesSolved ?? 0}/{challengeIds.length}
                      </td>
                      <td className="numeric tabular">
                        {standing?.earnedXp ?? 0}/{xpTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
