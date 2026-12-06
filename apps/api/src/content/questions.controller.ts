import { Controller, Get, Param } from "@nestjs/common";
import { ContentService } from "./content.service";

@Controller("questions")
export class QuestionsController {
  constructor(private readonly content: ContentService) {}

  @Get(":trackSlug/:moduleSlug/:lessonSlug/:questionId")
  findOne(
    @Param("trackSlug") trackSlug: string,
    @Param("moduleSlug") moduleSlug: string,
    @Param("lessonSlug") lessonSlug: string,
    @Param("questionId") questionId: string,
  ) {
    return this.content.getQuestion(trackSlug, moduleSlug, lessonSlug, questionId);
  }
}
