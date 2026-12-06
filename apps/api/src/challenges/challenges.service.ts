import { BadRequestException, Injectable } from "@nestjs/common";
import type { AchievementRecord, ChallengeRecord } from "@software-learning/shared";
import { challengeXp, lessonIdFromChallengeId } from "@software-learning/shared";
import { AchievementsService } from "../achievements/achievements.service";
import { optionalTimestamp, requireObject, requireString } from "../common/validate";
import { ContentService } from "../content/content.service";
import { PrismaService } from "../prisma/prisma.service";

export interface SaveChallengeResponse {
  challenge: ChallengeRecord;
  /** True when this request was the first solve (and so awarded XP). */
  firstSolve: boolean;
  achievements: AchievementRecord[];
}

@Injectable()
export class ChallengesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly content: ContentService,
    private readonly achievements: AchievementsService,
  ) {}

  async findAll(userId: string): Promise<ChallengeRecord[]> {
    const rows = await this.prisma.challengeCompletion.findMany({
      orderBy: { solvedAt: "asc" },
      where: { learnerId: userId },
    });

    return rows.map((row) => this.toRecord(row));
  }

  /** Validate a client-sent challenge solve against the curriculum. */
  parse(payload: unknown): ChallengeRecord {
    const body = requireObject(payload, "challenge");
    const challengeId = requireString(body.challengeId, "challengeId");
    const lessonId = lessonIdFromChallengeId(challengeId);

    if (!this.content.isChallenge(challengeId, lessonId)) {
      throw new BadRequestException(`Unknown challenge: ${challengeId}`);
    }

    return { challengeId, lessonId, solvedAt: optionalTimestamp(body.solvedAt, "solvedAt").toISOString() };
  }

  async save(userId: string, payload: unknown): Promise<SaveChallengeResponse> {
    const record = this.parse(payload);
    const { challenge, firstSolve } = await this.record(userId, record);

    return { achievements: await this.achievements.syncForUser(userId), challenge, firstSolve };
  }

  /**
   * Store a solve. The first solve of a challenge writes an XP ledger entry;
   * repeats keep the earliest solve time and award nothing.
   */
  async record(userId: string, record: ChallengeRecord): Promise<{ challenge: ChallengeRecord; firstSolve: boolean }> {
    const existing = await this.prisma.challengeCompletion.findUnique({
      where: { learnerId_challengeId: { challengeId: record.challengeId, learnerId: userId } },
    });

    if (existing) {
      if (new Date(record.solvedAt) < existing.solvedAt) {
        const updated = await this.prisma.challengeCompletion.update({
          data: { solvedAt: new Date(record.solvedAt) },
          where: { id: existing.id },
        });
        return { challenge: this.toRecord(updated), firstSolve: false };
      }

      return { challenge: this.toRecord(existing), firstSolve: false };
    }

    const entry = this.content.catalog()[record.lessonId];
    const amount = entry ? challengeXp(entry.xp, entry.challengeIds.length) : 0;

    const [created] = await this.prisma.$transaction([
      this.prisma.challengeCompletion.create({
        data: {
          challengeId: record.challengeId,
          learnerId: userId,
          lessonId: record.lessonId,
          solvedAt: new Date(record.solvedAt),
        },
      }),
      ...(amount > 0
        ? [
            this.prisma.xPEvent.create({
              data: { amount, lessonId: record.lessonId, reason: "type-challenge", userId },
            }),
          ]
        : []),
    ]);

    return { challenge: this.toRecord(created), firstSolve: true };
  }

  private toRecord(row: { challengeId: string; lessonId: string; solvedAt: Date }): ChallengeRecord {
    return { challengeId: row.challengeId, lessonId: row.lessonId, solvedAt: row.solvedAt.toISOString() };
  }
}
