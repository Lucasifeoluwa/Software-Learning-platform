import Link from "next/link";
import type { CourseTrack } from "@software-learning/shared";

export function TrackCard({ track }: { track: CourseTrack }) {
  const lessonCount = track.modules.reduce((sum, learningModule) => sum + learningModule.lessons.length, 0);
  const isReady = lessonCount > 0;

  return (
    <Link className="card" href={`/learn/${track.slug}`} aria-disabled={!isReady}>
      <div className="card-kicker">
        <span>{track.level}</span>
        <span>{isReady ? `${lessonCount} lessons` : "Planned"}</span>
      </div>
      <h3>{track.title}</h3>
      <p>{track.summary}</p>
      <div className="progress-line" style={{ "--value": isReady ? "24%" : "0%" } as React.CSSProperties}>
        <span />
      </div>
    </Link>
  );
}
