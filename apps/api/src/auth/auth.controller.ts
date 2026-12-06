import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { AuthResponse } from "@software-learning/shared";
import { AuthService } from "./auth.service";
import { LoginDto, RegisterDto } from "./dto/auth.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  register(@Body() payload: RegisterDto): Promise<AuthResponse> {
    return this.auth.register(payload);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body() payload: LoginDto): Promise<AuthResponse> {
    return this.auth.login(payload);
  }
}
