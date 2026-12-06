import { Injectable, NotFoundException } from "@nestjs/common";
import type { Lesson, LearningModule, LessonCatalog, QuizQuestion, TrackSlug } from "@software-learning/shared";
import {
  findLessonById,
  findQuestionByKey,
  getLesson,
  getLessonCatalog,
  getModule,
  getTrack,
  type LocatedLesson,
} from "@software-learning/learning-content";

/**
 * Shared read-model over the curriculum content. The modules/lessons/quizzes/
 * questions controllers are thin HTTP wrappers around these lookups.
 */
@Injectable()
export class ContentService {
  listModules(trackSlug: string): LearningModule[] {
    const track = getTrack(trackSlug as TrackSlug);

    if (!track) {
      throw new NotFoundException(`Track not found: ${trackSlug}`);
    }

    return track.modules;
  }

  getModule(trackSlug: string, moduleSlug: string): LearningModule {
    const learningModule = getModule(trackSlug as TrackSlug, moduleSlug);

    if (!learningModule) {
      throw new NotFoundException(`Module not found: ${trackSlug}/${moduleSlug}`);
    }

    return learningModule;
  }

  listLessons(trackSlug: string, moduleSlug: string): Lesson[] {
    return this.getModule(trackSlug, moduleSlug).lessons;
  }

  getLesson(trackSlug: string, moduleSlug: string, lessonSlug: string): Lesson {
    const lesson = getLesson(trackSlug as TrackSlug, moduleSlug, lessonSlug);

    if (!lesson) {
      throw new NotFoundException(`Lesson not found: ${trackSlug}/${moduleSlug}/${lessonSlug}`);
    }

    return lesson;
  }

  getQuiz(trackSlug: string, moduleSlug: string, lessonSlug: string): QuizQuestion[] {
    return this.getLesson(trackSlug, moduleSlug, lessonSlug).quiz;
  }

  /** Lesson XP and challenge ids keyed by lesson id, for the shared completion rules. */
  catalog(): LessonCatalog {
    return getLessonCatalog();
  }

  findLessonById(lessonId: string): LocatedLesson | undefined {
    return findLessonById(lessonId);
  }

  /** Resolve a `"<lessonId>/<questionId>"` key, or undefined if it isn't in the curriculum. */
  findQuestionByKey(questionKey: string): QuizQuestion | undefined {
    return findQuestionByKey(questionKey)?.question;
  }

  /** Whether `challengeId` names a type-challenge block that exists. */
  isChallenge(challengeId: string, lessonId: string): boolean {
    return this.catalog()[lessonId]?.challengeIds.includes(challengeId) ?? false;
  }

  getQuestion(
    trackSlug: string,
    moduleSlug: string,
    lessonSlug: string,
    questionId: string,
  ): QuizQuestion {
    const question = this.getQuiz(trackSlug, moduleSlug, lessonSlug).find((item) => item.id === questionId);

    if (!question) {
      throw new NotFoundException(`Question not found: ${questionId}`);
    }

    return question;
  }
}
