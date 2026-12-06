import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import type { ChallengeRecord } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { ChallengesService, type SaveChallengeResponse } from "./challenges.service";

/** Solved type challenges. Signed-in only: anonymous solves stay in the browser until sign-in. */
@Controller("challenges")
@UseGuards(JwtAuthGuard)
export class ChallengesController {
  constructor(private readonly challenges: ChallengesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser): Promise<ChallengeRecord[]> {
    return this.challenges.findAll(user.userId);
  }

  @Post()
  save(@Body() payload: unknown, @CurrentUser() user: AuthUser): Promise<SaveChallengeResponse> {
    return this.challenges.save(user.userId, payload);
  }
}
