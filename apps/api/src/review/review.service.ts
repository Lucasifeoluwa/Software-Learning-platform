import { BadRequestException, Injectable } from "@nestjs/common";
import type { ReviewAnswer, ReviewItem } from "@software-learning/shared";
import { applyReviewAnswer, mergeReviewItems, parseQuestionKey } from "@software-learning/shared";
import { optionalTimestamp, requireArray, requireInt, requireObject, requireString } from "../common/validate";
import { ContentService } from "../content/content.service";
import { PrismaService } from "../prisma/prisma.service";

const MAX_ANSWERS = 100;

export interface ReviewAnswerResult {
  questionKey: string;
  correct: boolean;
}

export interface RecordAnswersResponse {
  results: ReviewAnswerResult[];
  items: ReviewItem[];
}

interface ReviewRow {
  questionKey: string;
  lessonId: string;
  misses: number;
  correctStreak: number;
  lastSeenAt: Date;
}

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly content: ContentService,
  ) {}

  async findAll(userId: string): Promise<ReviewItem[]> {
    const rows = await this.prisma.reviewItem.findMany({ orderBy: { lastSeenAt: "asc" }, where: { learnerId: userId } });
    return rows.map((row) => this.toItem(row));
  }

  /**
   * Grade answers server-side against the curriculum and update the queue:
   * misses enter it, correct answers move existing items toward cleared.
   */
  async recordAnswers(userId: string, payload: unknown): Promise<RecordAnswersResponse> {
    const body = requireObject(payload, "body");
    const answers = requireArray(body.answers, "answers", MAX_ANSWERS).map((raw, index) =>
      this.parseAnswer(raw, `answers[${index}]`),
    );
    const at = new Date().toISOString();
    const results: ReviewAnswerResult[] = [];

    for (const answer of answers) {
      const question = this.content.findQuestionByKey(answer.questionKey);

      if (!question) {
        throw new BadRequestException(`Unknown question: ${answer.questionKey}`);
      }

      const correct = question.answer === answer.choice;
      results.push({ correct, questionKey: answer.questionKey });

      const existing = await this.findOne(userId, answer.questionKey);
      const next = applyReviewAnswer(existing, answer.questionKey, correct, at);

      if (next) {
        await this.upsert(userId, next);
      }
    }

    return { items: await this.findAll(userId), results };
  }

  /** Validate an uploaded review item (from browser storage) against the curriculum. */
  parseItem(raw: unknown, name: string): ReviewItem {
    const item = requireObject(raw, name);
    const questionKey = requireString(item.questionKey, `${name}.questionKey`);

    if (!this.content.findQuestionByKey(questionKey)) {
      throw new BadRequestException(`Unknown question: ${questionKey}`);
    }

    return {
      correctStreak: requireInt(item.correctStreak, `${name}.correctStreak`),
      lastSeenAt: optionalTimestamp(item.lastSeenAt, `${name}.lastSeenAt`).toISOString(),
      lessonId: parseQuestionKey(questionKey)?.lessonId ?? "",
      misses: requireInt(item.misses, `${name}.misses`, 1),
      questionKey,
    };
  }

  /** Merge an uploaded item with the stored one (most recently seen wins). */
  async merge(userId: string, item: ReviewItem): Promise<void> {
    await this.upsert(userId, mergeReviewItems(await this.findOne(userId, item.questionKey), item));
  }

  private parseAnswer(raw: unknown, name: string): ReviewAnswer {
    const answer = requireObject(raw, name);
    return {
      choice: requireString(answer.choice, `${name}.choice`),
      questionKey: requireString(answer.questionKey, `${name}.questionKey`),
    };
  }

  private async findOne(userId: string, questionKey: string): Promise<ReviewItem | undefined> {
    const row = await this.prisma.reviewItem.findUnique({
      where: { learnerId_questionKey: { learnerId: userId, questionKey } },
    });
    return row ? this.toItem(row) : undefined;
  }

  private async upsert(userId: string, item: ReviewItem): Promise<void> {
    const data = {
      correctStreak: item.correctStreak,
      lastSeenAt: new Date(item.lastSeenAt),
      lessonId: item.lessonId,
      misses: item.misses,
    };

    await this.prisma.reviewItem.upsert({
      create: { ...data, learnerId: userId, questionKey: item.questionKey },
      update: data,
      where: { learnerId_questionKey: { learnerId: userId, questionKey: item.questionKey } },
    });
  }

  private toItem(row: ReviewRow): ReviewItem {
    return {
      correctStreak: row.correctStreak,
      lastSeenAt: row.lastSeenAt.toISOString(),
      lessonId: row.lessonId,
      misses: row.misses,
      questionKey: row.questionKey,
    };
  }
}
