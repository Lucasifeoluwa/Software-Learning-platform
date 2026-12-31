import Link from "next/link";
import { notFound } from "next/navigation";
import type { TrackSlug } from "@software-learning/shared";
import { courseTracks, getTrack } from "@software-learning/learning-content";
import { ContinueLink } from "@/components/learn/continue-link";
import { CurriculumContents } from "@/components/learn/curriculum-contents";
import { DocHeader } from "@/components/learn/doc-header";
import { CompletedCount } from "@/components/learn/section-mark";
import { sectionsInTrack, trackPart } from "@/lib/numbering";

export function generateStaticParams() {
  return courseTracks.map((track) => ({ trackSlug: track.slug }));
}

export default async function TrackPage({ params }: { params: Promise<{ trackSlug: string }> }) {
  const { trackSlug } = await params;
  const track = getTrack(trackSlug as TrackSlug);

  if (!track) {
    notFound();
  }

  const sections = sectionsInTrack(track.slug);
  const minutes = sections.reduce((sum, entry) => sum + entry.lesson.durationMinutes, 0);

  return (
    <main className="sheet">
      <DocHeader
        actions={
          <>
            <ContinueLink trackSlug={track.slug} />
            <Link className="action-secondary" href={`/tutor/${track.slug}`}>
              Study with the tutor
            </Link>
          </>
        }
        designation={`Part ${trackPart(track.slug)}`}
        lede={<p>{track.summary}</p>}
        meta={
          <>
            <span>{track.level}</span>
            <span>{track.modules.length} chapters</span>
            <span>{sections.length} sections</span>
            <span>about {Math.round(minutes / 60)} hours</span>
            <span>
              <CompletedCount lessonIds={sections.map((entry) => entry.lessonId)} /> complete
            </span>
          </>
        }
        title={track.title}
        trail={<Link href="/learn">Contents</Link>}
      />
      <CurriculumContents depth="sections" showParts={false} trackSlug={track.slug} />
    </main>
  );
}
