import { Injectable } from "@nestjs/common";
import type { AchievementRecord, LearnerSummary, LearnerTotals } from "@software-learning/shared";
import { evaluateAchievements, getAchievementDefinition, summarizeLearner } from "@software-learning/shared";
import { ContentService } from "../content/content.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly content: ContentService,
  ) {}

  /**
   * XP, completion, and streak for a user, computed with the same shared rules
   * the browser uses: quiz XP plus challenge XP, and a lesson is complete once
   * its quiz is passed and every challenge is solved.
   */
  async totalsForUser(userId: string): Promise<LearnerTotals> {
    const [progress, challenges] = await Promise.all([
      this.prisma.lessonProgress.findMany({ where: { learnerId: userId } }),
      this.prisma.challengeCompletion.findMany({ where: { learnerId: userId } }),
    ]);

    return summarizeLearner(
      this.content.catalog(),
      progress.map((record) => ({
        completed: record.completed,
        earnedXp: record.earnedXp,
        lessonId: record.lessonId,
        perfect: record.perfect,
        score: record.score,
        totalQuestions: record.totalQuestions,
        updatedAt: record.updatedAt.toISOString(),
      })),
      challenges.map((challenge) => ({
        challengeId: challenge.challengeId,
        lessonId: challenge.lessonId,
        solvedAt: challenge.solvedAt.toISOString(),
      })),
    );
  }

  /** Recompute achievements for a user and persist any newly unlocked ones. */
  async syncForUser(userId: string, totals?: LearnerTotals): Promise<AchievementRecord[]> {
    const input = totals ?? (await this.totalsForUser(userId));
    const earnedCodes = evaluateAchievements(input);

    if (earnedCodes.length > 0) {
      await this.prisma.$transaction(
        earnedCodes.map((code) =>
          this.prisma.achievement.upsert({
            create: { code, userId },
            update: {},
            where: { userId_code: { code, userId } },
          }),
        ),
      );
    }

    return this.listForUser(userId);
  }

  async listForUser(userId: string): Promise<AchievementRecord[]> {
    const stored = await this.prisma.achievement.findMany({
      orderBy: { unlockedAt: "asc" },
      where: { userId },
    });

    return stored.flatMap((record) => {
      const definition = getAchievementDefinition(record.code);

      if (!definition) {
        return [];
      }

      return [
        {
          code: definition.code,
          description: definition.description,
          title: definition.title,
          unlockedAt: record.unlockedAt.toISOString(),
        },
      ];
    });
  }

  async summaryForUser(userId: string): Promise<LearnerSummary> {
    const totals = await this.totalsForUser(userId);

    return {
      achievements: await this.syncForUser(userId, totals),
      currentStreakDays: totals.currentStreakDays,
      lessonsCompleted: totals.lessonsCompleted,
      perfectLessons: totals.perfectLessons,
      totalXp: totals.totalXp,
    };
  }
}
