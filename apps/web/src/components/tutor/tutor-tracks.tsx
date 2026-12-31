"use client";

import Link from "next/link";
import type { TrackSlug } from "@software-learning/shared";
import { dueReviews, overallPercent } from "@software-learning/shared";
import { courseTracks, getTutorSkills } from "@software-learning/learning-content";
import { partNumeral } from "@/lib/numbering";
import { useSkillRows, useTutorState } from "@/lib/use-tutor";

/** Each part with how far the tutor has taken the learner. */
export function TutorTracks() {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col">Part</th>
          <th scope="col">Mastery</th>
          <th className="numeric" scope="col">
            At level 4+
          </th>
          <th className="numeric" scope="col">
            Reviews due
          </th>
        </tr>
      </thead>
      <tbody>
        {courseTracks.map((track, index) => (
          <TrackRow key={track.slug} part={partNumeral(index)} title={track.title} trackSlug={track.slug} />
        ))}
      </tbody>
    </table>
  );
}

function TrackRow({ part, title, trackSlug }: { part: string; title: string; trackSlug: TrackSlug }) {
  const { ready, state } = useTutorState();
  const rows = useSkillRows(trackSlug, state);
  const percent = overallPercent(rows.map((row) => row.standing.level));

  return (
    <tr>
      <th scope="row">
        <Link href={`/tutor/${trackSlug}`}>
          <span className="table-num">Part {part}</span> {title}
        </Link>
      </th>
      <td>
        <span className="meter-row">
          <span aria-hidden="true" className="meter">
            <span style={{ width: `${percent}%` }} />
          </span>
          <span className="tabular">{percent}%</span>
        </span>
      </td>
      <td className="numeric tabular">
        {rows.filter((row) => row.standing.level >= 4).length} of {rows.length}
      </td>
      <td className="numeric tabular">{ready ? dueReviews(getTutorSkills(trackSlug), state, new Date()).length : 0}</td>
    </tr>
  );
}
