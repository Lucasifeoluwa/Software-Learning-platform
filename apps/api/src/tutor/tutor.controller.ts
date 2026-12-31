import { Body, Controller, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import type { TutorState } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { TutorService } from "./tutor.service";

/** The signed-in learner's tutor levels, so they follow them across devices. */
@Controller("tutor")
@UseGuards(JwtAuthGuard)
export class TutorController {
  constructor(private readonly tutor: TutorService) {}

  @Get()
  find(@CurrentUser() user: AuthUser): Promise<TutorState> {
    return this.tutor.find(user.userId);
  }

  /** Body: the browser's whole tutor state. Returns the merged state. */
  @Post()
  @HttpCode(200)
  merge(@Body() payload: unknown, @CurrentUser() user: AuthUser): Promise<TutorState> {
    return this.tutor.merge(user.userId, payload);
  }
}
