import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import type { LearnerSnapshotResponse } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, OptionalJwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { ANONYMOUS_LEARNER_ID, ProgressService } from "./progress.service";

@Controller("progress")
@UseGuards(OptionalJwtAuthGuard)
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  findAll(@CurrentUser() user?: AuthUser) {
    return this.progressService.findAll(user?.userId ?? ANONYMOUS_LEARNER_ID);
  }

  /** Lesson progress, solved challenges, and review queue for the signed-in user. */
  @Get("snapshot")
  @UseGuards(JwtAuthGuard)
  snapshot(@CurrentUser() user: AuthUser): Promise<LearnerSnapshotResponse> {
    return this.progressService.snapshot(user.userId);
  }

  /** Merge browser-local progress into the account (called on sign-in). */
  @Post("import")
  @UseGuards(JwtAuthGuard)
  importSnapshot(@Body() payload: unknown, @CurrentUser() user: AuthUser): Promise<LearnerSnapshotResponse> {
    return this.progressService.importSnapshot(user.userId, payload);
  }

  @Get(":lessonId")
  findOne(@Param("lessonId") lessonId: string, @CurrentUser() user?: AuthUser) {
    return this.progressService.findOne(user?.userId ?? ANONYMOUS_LEARNER_ID, lessonId);
  }

  @Post()
  save(@Body() payload: unknown, @CurrentUser() user?: AuthUser) {
    return this.progressService.save(user?.userId ?? ANONYMOUS_LEARNER_ID, Boolean(user), payload);
  }
}
