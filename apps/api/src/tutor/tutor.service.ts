import { BadRequestException, Injectable } from "@nestjs/common";
import { getAllTutorSkills } from "@software-learning/learning-content";
import { emptyTutorState, mergeTutorStates, parseTutorState, type TutorState } from "@software-learning/shared";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Stores each learner's tutor state as one document. The browser runs the
 * tutor; the API validates uploads and merges devices, latest answer per
 * question winning.
 */
@Injectable()
export class TutorService {
  constructor(private readonly prisma: PrismaService) {}

  async find(userId: string): Promise<TutorState> {
    const row = await this.prisma.tutorProgress.findUnique({ where: { learnerId: userId } });
    return (row && parseTutorState(row.data, getAllTutorSkills())) ?? emptyTutorState();
  }

  async merge(userId: string, payload: unknown): Promise<TutorState> {
    const upload = parseTutorState(payload, getAllTutorSkills());

    if (!upload) {
      throw new BadRequestException("body must be tutor state");
    }

    const merged = mergeTutorStates(await this.find(userId), upload);
    // Round-trip so Prisma gets plain JSON.
    const data = JSON.parse(JSON.stringify(merged));

    await this.prisma.tutorProgress.upsert({
      create: { data, learnerId: userId },
      update: { data },
      where: { learnerId: userId },
    });

    return merged;
  }
}
