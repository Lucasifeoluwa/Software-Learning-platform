import { Controller, Get, UseGuards } from "@nestjs/common";
import type { LearnerSummary } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { AchievementsService } from "./achievements.service";

@Controller("achievements")
export class AchievementsController {
  constructor(private readonly achievements: AchievementsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  summary(@CurrentUser() user: AuthUser): Promise<LearnerSummary> {
    return this.achievements.summaryForUser(user.userId);
  }
}
