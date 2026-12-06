import { Injectable } from "@nestjs/common";
import type { User } from "@prisma/client";
import type { PublicUser } from "@software-learning/shared";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(input: { email: string; displayName: string; passwordHash: string }): Promise<User> {
    return this.prisma.user.create({
      data: {
        displayName: input.displayName,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
      },
    });
  }

  toPublicUser(user: User): PublicUser {
    return {
      createdAt: user.createdAt.toISOString(),
      displayName: user.displayName,
      email: user.email,
      id: user.id,
    };
  }
}
