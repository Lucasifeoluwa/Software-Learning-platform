import { Global, Module } from "@nestjs/common";
import { ContentService } from "./content.service";

/** Exposes the shared curriculum read-model to the content feature modules. */
@Global()
@Module({
  exports: [ContentService],
  providers: [ContentService],
})
export class ContentCoreModule {}
