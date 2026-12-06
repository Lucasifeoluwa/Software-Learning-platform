import { Controller, Get, Param } from "@nestjs/common";
import { CoursesService } from "./courses.service";

@Controller("courses")
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  findAll() {
    return this.coursesService.findAll();
  }

  @Get(":slug")
  findOne(@Param("slug") slug: "typescript" | "nextjs" | "nestjs") {
    return this.coursesService.findOne(slug);
  }
}
