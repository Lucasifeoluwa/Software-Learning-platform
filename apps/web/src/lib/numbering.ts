import type { CourseTrack, LearningModule, Lesson } from "@software-learning/shared";
import { toLessonId } from "@software-learning/shared";
import { courseTracks } from "@software-learning/learning-content";

/*
 * The curriculum is numbered like a specification: tracks are Parts (I, II,
 * III), modules are chapters numbered within their part, lessons are
 * sections ("3.2"), and a lesson's blocks are clauses ("3.2.1"). Numbers
 * come from curriculum order, so they stay stable as long as order does.
 */

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export function partNumeral(trackIndex: number): string {
  return NUMERALS[trackIndex] ?? String(trackIndex + 1);
}

export interface SectionRef {
  track: CourseTrack;
  module: LearningModule;
  lesson: Lesson;
  lessonId: string;
  part: string;
  chapter: number;
  section: string;
  href: string;
}

let indexCache: SectionRef[] | null = null;

/** Every lesson as a numbered section, in curriculum order. */
export function allSections(): SectionRef[] {
  if (!indexCache) {
    indexCache = courseTracks.flatMap((track, trackIndex) =>
      track.modules.flatMap((learningModule, moduleIndex) =>
        learningModule.lessons.map((lesson, lessonIndex) => ({
          chapter: moduleIndex + 1,
          href: `/learn/${track.slug}/${learningModule.slug}/${lesson.slug}`,
          lesson,
          lessonId: toLessonId({ lessonSlug: lesson.slug, moduleSlug: learningModule.slug, trackSlug: track.slug }),
          module: learningModule,
          part: partNumeral(trackIndex),
          section: `${moduleIndex + 1}.${lessonIndex + 1}`,
          track,
        })),
      ),
    );
  }

  return indexCache;
}

export function findSection(lessonId: string): SectionRef | undefined {
  return allSections().find((entry) => entry.lessonId === lessonId);
}

export function trackPart(trackSlug: string): string {
  return partNumeral(courseTracks.findIndex((track) => track.slug === trackSlug));
}

export function chapterNumber(trackSlug: string, moduleSlug: string): number {
  const track = courseTracks.find((candidate) => candidate.slug === trackSlug);
  return (track?.modules.findIndex((learningModule) => learningModule.slug === moduleSlug) ?? -1) + 1;
}

/** "3.2.1"-style clause number for a lesson's block, or its review questions after the last block. */
export function clauseNumber(section: string, blockIndex: number): string {
  return `${section}.${blockIndex + 1}`;
}

export function sectionsInModule(trackSlug: string, moduleSlug: string): SectionRef[] {
  return allSections().filter((entry) => entry.track.slug === trackSlug && entry.module.slug === moduleSlug);
}

export function sectionsInTrack(trackSlug: string): SectionRef[] {
  return allSections().filter((entry) => entry.track.slug === trackSlug);
}
