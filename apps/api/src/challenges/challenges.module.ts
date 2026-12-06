import { Module } from "@nestjs/common";
import { AchievementsModule } from "../achievements/achievements.module";
import { ChallengesController } from "./challenges.controller";
import { ChallengesService } from "./challenges.service";

@Module({
  controllers: [ChallengesController],
  exports: [ChallengesService],
  imports: [AchievementsModule],
  providers: [ChallengesService],
})
export class ChallengesModule {}
