import Link from "next/link";
import { notFound } from "next/navigation";
import type { TrackSlug } from "@software-learning/shared";
import { getModule, getTrack, getTutorSkills } from "@software-learning/learning-content";
import { DocHeader } from "@/components/learn/doc-header";
import { NotesPanel } from "@/components/learn/notes-panel";
import { CompletedCount, SectionMark } from "@/components/learn/section-mark";
import { chapterNumber, sectionsInModule, trackPart } from "@/lib/numbering";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ trackSlug: string; moduleSlug: string }>;
}) {
  const { moduleSlug, trackSlug } = await params;
  const track = getTrack(trackSlug as TrackSlug);
  const learningModule = getModule(trackSlug as TrackSlug, moduleSlug);

  if (!track || !learningModule) {
    notFound();
  }

  const sections = sectionsInModule(track.slug, learningModule.slug);
  const chapter = chapterNumber(track.slug, learningModule.slug);
  const tutored = getTutorSkills(track.slug).some((skill) => skill.moduleSlug === learningModule.slug);
  const minutes = sections.reduce((sum, entry) => sum + entry.lesson.durationMinutes, 0);

  return (
    <main className="sheet">
      <DocHeader
        actions={
          tutored ? (
            <Link className="action-secondary" href={`/tutor/${track.slug}?chapter=${learningModule.slug}`}>
              Get tutored on this chapter
            </Link>
          ) : null
        }
        designation={`Chapter ${chapter}`}
        lede={<p>{learningModule.summary}</p>}
        meta={
          <>
            <span>
              {sections.length} {sections.length === 1 ? "section" : "sections"}
            </span>
            <span>{minutes} min</span>
            <span>
              <CompletedCount lessonIds={sections.map((entry) => entry.lessonId)} /> complete
            </span>
          </>
        }
        title={learningModule.title}
        trail={
          <>
            <Link href="/learn">Contents</Link>
            <Link href={`/learn/${track.slug}`}>
              Part {trackPart(track.slug)} · {track.title}
            </Link>
          </>
        }
      />

      <ol className="section-list">
        {sections.map((entry) => (
          <li key={entry.lessonId}>
            <Link className="section-entry" href={entry.href}>
              <SectionMark lessonId={entry.lessonId} />
              <span className="section-entry-num">§{entry.section}</span>
              <span className="section-entry-body">
                <span className="section-entry-title">{entry.lesson.title}</span>
                <span className="section-entry-summary">{entry.lesson.summary}</span>
              </span>
              <span className="section-entry-meta">
                {entry.lesson.durationMinutes} min · {entry.lesson.xp} XP
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <NotesPanel
        moduleSlug={learningModule.slug}
        moduleTitle={learningModule.title}
        trackSlug={track.slug}
        trackTitle={track.title}
      />
    </main>
  );
}
