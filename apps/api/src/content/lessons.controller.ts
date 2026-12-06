import { Controller, Get, Param } from "@nestjs/common";
import { ContentService } from "./content.service";

@Controller("lessons")
export class LessonsController {
  constructor(private readonly content: ContentService) {}

  @Get(":trackSlug/:moduleSlug")
  list(@Param("trackSlug") trackSlug: string, @Param("moduleSlug") moduleSlug: string) {
    return this.content.listLessons(trackSlug, moduleSlug);
  }

  @Get(":trackSlug/:moduleSlug/:lessonSlug")
  findOne(
    @Param("trackSlug") trackSlug: string,
    @Param("moduleSlug") moduleSlug: string,
    @Param("lessonSlug") lessonSlug: string,
  ) {
    return this.content.getLesson(trackSlug, moduleSlug, lessonSlug);
  }
}
