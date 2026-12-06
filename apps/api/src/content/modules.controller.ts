import { Controller, Get, Param } from "@nestjs/common";
import { ContentService } from "./content.service";

@Controller("modules")
export class ModulesController {
  constructor(private readonly content: ContentService) {}

  @Get(":trackSlug")
  list(@Param("trackSlug") trackSlug: string) {
    return this.content.listModules(trackSlug);
  }

  @Get(":trackSlug/:moduleSlug")
  findOne(@Param("trackSlug") trackSlug: string, @Param("moduleSlug") moduleSlug: string) {
    return this.content.getModule(trackSlug, moduleSlug);
  }
}
