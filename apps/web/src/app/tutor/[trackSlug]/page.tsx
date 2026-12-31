import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { TrackSlug } from "@software-learning/shared";
import { getTrack, getTutorSkills } from "@software-learning/learning-content";
import { DocHeader } from "@/components/learn/doc-header";
import { TutorView } from "@/components/tutor/tutor-view";
import { trackPart } from "@/lib/numbering";

interface TutorTrackPageProps {
  params: Promise<{ trackSlug: string }>;
  searchParams: Promise<{ chapter?: string | string[] }>;
}

export async function generateMetadata({ params }: TutorTrackPageProps): Promise<Metadata> {
  const { trackSlug } = await params;
  return { title: `${getTrack(trackSlug as TrackSlug)?.title ?? "Track"} tutor` };
}

export default async function TutorTrackPage({ params, searchParams }: TutorTrackPageProps) {
  const [{ trackSlug }, { chapter }] = await Promise.all([params, searchParams]);
  const track = getTrack(trackSlug as TrackSlug);

  if (!track) {
    notFound();
  }

  const initialSkill = getTutorSkills(track.slug).find((skill) => skill.moduleSlug === chapter);

  return (
    <main className="sheet">
      <DocHeader
        designation={`Part ${trackPart(track.slug)}`}
        title={`${track.title} tutor`}
        trail={<Link href="/tutor">Tutor</Link>}
      />
      <TutorView initialSkillId={initialSkill?.id ?? null} trackSlug={track.slug} trackTitle={track.title} />
    </main>
  );
}
