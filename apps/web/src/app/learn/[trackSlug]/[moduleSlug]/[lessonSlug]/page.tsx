import Link from "next/link";
import { notFound } from "next/navigation";
import type { LessonLocation, TrackSlug } from "@software-learning/shared";
import { toLessonId } from "@software-learning/shared";
import { getAdjacentLessons, getLesson, getModule, getTrack } from "@software-learning/learning-content";
import { ChapterContents } from "@/components/learn/chapter-contents";
import { DocHeader } from "@/components/learn/doc-header";
import { IconArrowLeft, IconArrowRight } from "@/components/learn/icons";
import { clauseId, clauseTitle, LessonBlocks } from "@/components/learn/lesson-blocks";
import { LessonProgressCard } from "@/components/learn/lesson-progress-card";
import { NotesPanel } from "@/components/learn/notes-panel";
import { QuizPreview } from "@/components/learn/quiz-preview";
import { StatusRail, StatusText } from "@/components/learn/status-rail";
import { chapterNumber, clauseNumber, findSection, trackPart } from "@/lib/numbering";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ trackSlug: string; moduleSlug: string; lessonSlug: string }>;
}) {
  const { lessonSlug, moduleSlug, trackSlug } = await params;
  const track = getTrack(trackSlug as TrackSlug);
  const learningModule = getModule(trackSlug as TrackSlug, moduleSlug);
  const lesson = getLesson(trackSlug as TrackSlug, moduleSlug, lessonSlug);

  if (!track || !learningModule || !lesson) {
    notFound();
  }

  const location: LessonLocation = { lessonSlug, moduleSlug, trackSlug: trackSlug as TrackSlug };
  const lessonId = toLessonId(location);
  const ref = findSection(lessonId);
  const section = ref?.section ?? "";
  const chapter = chapterNumber(track.slug, learningModule.slug);
  const { next, previous } = getAdjacentLessons(location);
  const previousRef = previous ? findSection(previous.lessonId) : undefined;
  const nextRef = next ? findSection(next.lessonId) : undefined;
  const quizNumber = clauseNumber(section, lesson.blocks.length);
  const clauses = [
    ...lesson.blocks.map((block, index) => ({
      id: clauseId(index),
      number: clauseNumber(section, index),
      title: clauseTitle(block),
    })),
    { id: "review-questions", number: quizNumber, title: "Review questions" },
  ];

  return (
    <div className="lesson-layout">
      <StatusRail lessonId={lessonId} section={section} />

      <aside className="lesson-contents">
        <ChapterContents
          chapter={chapter}
          chapterTitle={learningModule.title}
          clauses={clauses}
          currentLessonId={lessonId}
          moduleSlug={learningModule.slug}
          trackSlug={track.slug}
        />
      </aside>

      <main className="lesson-main">
        <DocHeader
          designation={`§${section}`}
          lede={<p>{lesson.summary}</p>}
          meta={
            <>
              <span>{lesson.durationMinutes} min</span>
              <span>{lesson.xp} XP for the questions</span>
              <StatusText lessonId={lessonId} />
            </>
          }
          title={lesson.title}
          trail={
            <>
              <Link href={`/learn/${track.slug}`}>
                Part {trackPart(track.slug)} · {track.title}
              </Link>
              <Link href={`/learn/${track.slug}/${learningModule.slug}`}>
                {chapter} · {learningModule.title}
              </Link>
            </>
          }
        />

        <LessonBlocks lesson={lesson} lessonId={lessonId} section={section} />
        <QuizPreview lessonId={lessonId} number={quizNumber} questions={lesson.quiz} xp={lesson.xp} />

        <nav aria-label="Previous and next section" className="pager">
          {previous && previousRef ? (
            <Link className="pager-link" href={previousRef.href} rel="prev">
              <span className="pager-dir">
                <IconArrowLeft /> Previous
              </span>
              <span className="pager-title">
                <span className="pager-num">§{previousRef.section}</span> {previous.lesson.title}
              </span>
            </Link>
          ) : (
            <span className="pager-link pager-end">
              <span className="pager-dir">Previous</span>
              <span className="pager-title">This is the first section.</span>
            </span>
          )}
          {next && nextRef ? (
            <Link className="pager-link pager-next" href={nextRef.href} rel="next">
              <span className="pager-dir">
                Next <IconArrowRight />
              </span>
              <span className="pager-title">
                <span className="pager-num">§{nextRef.section}</span> {next.lesson.title}
              </span>
            </Link>
          ) : (
            <span className="pager-link pager-next pager-end">
              <span className="pager-dir">Next</span>
              <span className="pager-title">You&apos;ve reached the end of the curriculum.</span>
            </span>
          )}
        </nav>
      </main>

      <aside aria-label="Section standing" className="lesson-margin">
        <LessonProgressCard lessonId={lessonId} totalQuestions={lesson.quiz.length} xp={lesson.xp} />
      </aside>

      <NotesPanel
        moduleSlug={learningModule.slug}
        moduleTitle={learningModule.title}
        trackSlug={track.slug}
        trackTitle={track.title}
      />
    </div>
  );
}
