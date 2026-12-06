import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import type { ReviewItem } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { ReviewService, type RecordAnswersResponse } from "./review.service";

/** The missed-question review queue for the signed-in learner. */
@Controller("review")
@UseGuards(JwtAuthGuard)
export class ReviewController {
  constructor(private readonly review: ReviewService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser): Promise<ReviewItem[]> {
    return this.review.findAll(user.userId);
  }

  /** Body: `{ answers: [{ questionKey, choice }] }`. Graded on the server. */
  @Post("answers")
  recordAnswers(@Body() payload: unknown, @CurrentUser() user: AuthUser): Promise<RecordAnswersResponse> {
    return this.review.recordAnswers(user.userId, payload);
  }
}
