import type { TrackSlug, TutorQuestion, TutorSkill } from "@software-learning/shared";
import { type ChapterQuestions, chapterQuestions } from "./build.ts";
import { nestjsTutor } from "./nestjs.ts";
import { nextjsTutor } from "./nextjs.ts";
import { typescriptTutor } from "./typescript.ts";

const QUESTIONS: Record<TrackSlug, Record<string, ChapterQuestions>> = {
  nestjs: nestjsTutor,
  nextjs: nextjsTutor,
  typescript: typescriptTutor,
};

/** The chapters of a track the tutor can teach, in curriculum order. */
export function buildSkills(trackSlug: TrackSlug, modules: { slug: string; title: string }[]): TutorSkill[] {
  return modules.flatMap((learningModule) => {
    const input = QUESTIONS[trackSlug][learningModule.slug];

    return input
      ? [
          {
            id: `${trackSlug}/${learningModule.slug}`,
            moduleSlug: learningModule.slug,
            questions: chapterQuestions(trackSlug, learningModule.slug, input) satisfies TutorQuestion[],
            title: learningModule.title,
            trackSlug,
          },
        ]
      : [];
  });
}
