import { Controller, Get, Param } from "@nestjs/common";
import { ContentService } from "./content.service";

@Controller("quizzes")
export class QuizzesController {
  constructor(private readonly content: ContentService) {}

  @Get(":trackSlug/:moduleSlug/:lessonSlug")
  findForLesson(
    @Param("trackSlug") trackSlug: string,
    @Param("moduleSlug") moduleSlug: string,
    @Param("lessonSlug") lessonSlug: string,
  ) {
    return this.content.getQuiz(trackSlug, moduleSlug, lessonSlug);
  }
}
