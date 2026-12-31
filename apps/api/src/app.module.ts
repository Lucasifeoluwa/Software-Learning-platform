import { Module } from "@nestjs/common";
import { AchievementsModule } from "./achievements/achievements.module";
import { AuthCoreModule } from "./auth/auth-core.module";
import { AuthModule } from "./auth/auth.module";
import { ChallengesModule } from "./challenges/challenges.module";
import { ContentCoreModule } from "./content/content-core.module";
import { LessonsModule } from "./content/lessons.module";
import { ModulesModule } from "./content/modules.module";
import { QuestionsModule } from "./content/questions.module";
import { QuizzesModule } from "./content/quizzes.module";
import { CoursesModule } from "./courses/courses.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProgressModule } from "./progress/progress.module";
import { ReviewModule } from "./review/review.module";
import { TutorModule } from "./tutor/tutor.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    PrismaModule,
    AuthCoreModule,
    ContentCoreModule,
    CoursesModule,
    ModulesModule,
    LessonsModule,
    QuizzesModule,
    QuestionsModule,
    ProgressModule,
    AuthModule,
    UsersModule,
    AchievementsModule,
    ChallengesModule,
    ReviewModule,
    TutorModule,
  ]
})
export class AppModule {}
