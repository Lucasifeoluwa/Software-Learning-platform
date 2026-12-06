import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { LearnerSnapshot, LearnerSnapshotResponse, LessonProgressRecord } from "@software-learning/shared";
import { awardXp, gradeQuiz, mergeProgressRecords } from "@software-learning/shared";
import { AchievementsService } from "../achievements/achievements.service";
import { ChallengesService } from "../challenges/challenges.service";
import { optionalTimestamp, requireArray, requireInt, requireObject, requireString } from "../common/validate";
import { ContentService } from "../content/content.service";
import { PrismaService } from "../prisma/prisma.service";
import { ReviewService } from "../review/review.service";

/** Fallback bucket for anonymous (not-signed-in) learners. */
export const ANONYMOUS_LEARNER_ID = "local-learner";

/** Upper bound on uploaded records per collection; the curriculum is far smaller. */
const MAX_IMPORT_ITEMS = 1000;

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly achievements: AchievementsService,
    private readonly content: ContentService,
    private readonly challenges: ChallengesService,
    private readonly review: ReviewService,
  ) {}

  async findAll(learnerId: string) {
    const [attempts, progress] = await Promise.all([
      this.prisma.quizAttempt.findMany({
        orderBy: {
          createdAt: "desc",
        },
        where: {
          learnerId,
        },
      }),
      this.prisma.lessonProgress.findMany({
        orderBy: {
          updatedAt: "desc",
        },
        where: {
          learnerId,
        },
      }),
    ]);

    return {
      attempts: attempts.map((attempt) => ({
        attemptId: attempt.id,
        completed: attempt.completed,
        earnedXp: attempt.earnedXp,
        lessonId: attempt.lessonId,
        perfect: attempt.perfect,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        updatedAt: attempt.createdAt.toISOString(),
      })),
      progress: progress.map((record) => this.toLessonProgressRecord(record)),
    };
  }

  async findOne(learnerId: string, lessonId: string) {
    const progress = await this.prisma.lessonProgress.findUnique({
      where: {
        learnerId_lessonId: {
          learnerId,
          lessonId,
        },
      },
    });

    if (!progress) {
      throw new NotFoundException(`Progress not found for lesson: ${lessonId}`);
    }

    return this.toLessonProgressRecord(progress);
  }

  async save(learnerId: string, authenticated: boolean, payload: unknown) {
    const attemptRecord = this.parseRecord(payload, "progress", new Date());
    const previousProgress = await this.prisma.lessonProgress.findUnique({
      where: {
        learnerId_lessonId: {
          learnerId,
          lessonId: attemptRecord.lessonId,
        },
      },
    });
    const previous = previousProgress ? this.toLessonProgressRecord(previousProgress) : undefined;
    const nextProgress = mergeProgressRecords(previous, attemptRecord);

    const [attempt, progress] = await this.prisma.$transaction([
      this.prisma.quizAttempt.create({
        data: {
          completed: attemptRecord.completed,
          earnedXp: attemptRecord.earnedXp,
          learnerId,
          lessonId: attemptRecord.lessonId,
          perfect: attemptRecord.perfect,
          score: attemptRecord.score,
          totalQuestions: attemptRecord.totalQuestions,
        },
      }),
      this.upsertProgress(learnerId, nextProgress),
    ]);

    const savedProgress = this.toLessonProgressRecord(progress);

    // XP ledger and achievements are only tracked for signed-in learners,
    // because both rows are foreign-keyed to a real User. The ledger records
    // the improvement over the previous best, so retries don't inflate it.
    if (authenticated) {
      await this.recordXpGain(learnerId, attemptRecord.lessonId, previous?.earnedXp ?? 0, savedProgress.earnedXp, "quiz-attempt");
    }

    const achievements = authenticated ? await this.achievements.syncForUser(learnerId) : [];

    return {
      achievements,
      attempt: {
        attemptId: attempt.id,
        completed: attempt.completed,
        earnedXp: attempt.earnedXp,
        lessonId: attempt.lessonId,
        perfect: attempt.perfect,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        updatedAt: attempt.createdAt.toISOString(),
      },
      progress: savedProgress,
    };
  }

  /** Everything stored for a user: lesson progress, solved challenges, review queue. */
  async snapshot(userId: string): Promise<LearnerSnapshotResponse> {
    const [{ progress }, challenges, review, achievements] = await Promise.all([
      this.findAll(userId),
      this.challenges.findAll(userId),
      this.review.findAll(userId),
      this.achievements.listForUser(userId),
    ]);

    return { achievements, challenges, progress, review };
  }

  /**
   * Merge progress made in the browser (typically while signed out) into the
   * account. Every record is validated against the curriculum and merged
   * best-of with what is stored, so importing the same data twice is a no-op.
   * Returns the merged account state for the browser to adopt.
   */
  async importSnapshot(userId: string, payload: unknown): Promise<LearnerSnapshotResponse> {
    const body = requireObject(payload, "snapshot");
    const snapshot: LearnerSnapshot = {
      challenges: requireArray(body.challenges ?? [], "challenges", MAX_IMPORT_ITEMS).map((raw) =>
        this.challenges.parse(raw),
      ),
      progress: requireArray(body.progress ?? [], "progress", MAX_IMPORT_ITEMS).map((raw, index) =>
        this.parseRecord(raw, `progress[${index}]`),
      ),
      review: requireArray(body.review ?? [], "review", MAX_IMPORT_ITEMS).map((raw, index) =>
        this.review.parseItem(raw, `review[${index}]`),
      ),
    };

    for (const record of snapshot.progress) {
      const stored = await this.prisma.lessonProgress.findUnique({
        where: { learnerId_lessonId: { learnerId: userId, lessonId: record.lessonId } },
      });
      const previous = stored ? this.toLessonProgressRecord(stored) : undefined;
      const merged = mergeProgressRecords(previous, record);

      await this.upsertProgress(userId, merged);
      await this.recordXpGain(userId, record.lessonId, previous?.earnedXp ?? 0, merged.earnedXp, "import");
    }

    for (const challenge of snapshot.challenges) {
      await this.challenges.record(userId, challenge);
    }

    for (const item of snapshot.review) {
      await this.review.merge(userId, item);
    }

    await this.achievements.syncForUser(userId);
    return this.snapshot(userId);
  }

  /**
   * Validate a client-sent lesson result. XP, pass, and perfect are
   * recomputed from the score with the shared rules rather than trusted.
   */
  private parseRecord(raw: unknown, name: string, updatedAt?: Date): LessonProgressRecord {
    const body = requireObject(raw, name);
    const lessonId = requireString(body.lessonId, `${name}.lessonId`);
    const located = this.content.findLessonById(lessonId);

    if (!located) {
      throw new BadRequestException(`Unknown lesson: ${lessonId}`);
    }

    const totalQuestions = requireInt(body.totalQuestions, `${name}.totalQuestions`, 1);

    if (totalQuestions !== located.lesson.quiz.length) {
      throw new BadRequestException(`${name}.totalQuestions does not match the lesson quiz`);
    }

    const grade = gradeQuiz(requireInt(body.score, `${name}.score`), totalQuestions);

    return {
      completed: grade.passed,
      earnedXp: awardXp(located.lesson.xp, grade),
      lessonId,
      perfect: grade.perfect,
      score: grade.score,
      totalQuestions,
      updatedAt: (updatedAt ?? optionalTimestamp(body.updatedAt, `${name}.updatedAt`)).toISOString(),
    };
  }

  private upsertProgress(learnerId: string, record: LessonProgressRecord) {
    const data = {
      completed: record.completed,
      earnedXp: record.earnedXp,
      perfect: record.perfect,
      score: record.score,
      totalQuestions: record.totalQuestions,
      updatedAt: new Date(record.updatedAt),
    };

    return this.prisma.lessonProgress.upsert({
      create: { ...data, learnerId, lessonId: record.lessonId },
      update: data,
      where: { learnerId_lessonId: { learnerId, lessonId: record.lessonId } },
    });
  }

  private async recordXpGain(userId: string, lessonId: string, previousXp: number, nextXp: number, reason: string) {
    if (nextXp > previousXp) {
      await this.prisma.xPEvent.create({ data: { amount: nextXp - previousXp, lessonId, reason, userId } });
    }
  }

  private toLessonProgressRecord(record: {
    completed: boolean;
    earnedXp: number;
    lessonId: string;
    perfect: boolean;
    score: number;
    totalQuestions: number;
    updatedAt: Date;
  }): LessonProgressRecord {
    return {
      completed: record.completed,
      earnedXp: record.earnedXp,
      lessonId: record.lessonId,
      perfect: record.perfect,
      score: record.score,
      totalQuestions: record.totalQuestions,
      updatedAt: record.updatedAt.toISOString(),
    };
  }
}
