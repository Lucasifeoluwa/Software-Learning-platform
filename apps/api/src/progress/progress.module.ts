import { Module } from "@nestjs/common";
import { AchievementsModule } from "../achievements/achievements.module";
import { ChallengesModule } from "../challenges/challenges.module";
import { ReviewModule } from "../review/review.module";
import { ProgressController } from "./progress.controller";
import { ProgressService } from "./progress.service";

@Module({
  controllers: [ProgressController],
  imports: [AchievementsModule, ChallengesModule, ReviewModule],
  providers: [ProgressService]
})
export class ProgressModule {}
