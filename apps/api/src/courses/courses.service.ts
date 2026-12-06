import { Injectable, NotFoundException } from "@nestjs/common";
import { courseTracks, getTrack } from "@software-learning/learning-content";
import type { TrackSlug } from "@software-learning/shared";

@Injectable()
export class CoursesService {
  findAll() {
    return courseTracks;
  }

  findOne(slug: TrackSlug) {
    const track = getTrack(slug);

    if (!track) {
      throw new NotFoundException(`Course track not found: ${slug}`);
    }

    return track;
  }
}
