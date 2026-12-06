import { Controller, Get, NotFoundException, UseGuards } from "@nestjs/common";
import type { PublicUser } from "@software-learning/shared";
import { CurrentUser, JwtAuthGuard, type AuthUser } from "../auth/auth.guard";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("me")
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() authUser: AuthUser): Promise<PublicUser> {
    const user = await this.users.findById(authUser.userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return this.users.toPublicUser(user);
  }
}
