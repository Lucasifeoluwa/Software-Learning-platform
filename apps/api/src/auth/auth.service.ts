import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { AuthResponse } from "@software-learning/shared";
import { UsersService } from "../users/users.service";
import { LoginDto, RegisterDto } from "./dto/auth.dto";
import { PasswordService } from "./password.service";
import { TokenService } from "./token.service";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {}

  async register(payload: RegisterDto): Promise<AuthResponse> {
    const email = this.requireEmail(payload.email);
    const displayName = (payload.displayName ?? "").trim();

    if (displayName.length < 2) {
      throw new BadRequestException("Display name must be at least 2 characters");
    }

    this.requirePassword(payload.password);

    if (await this.users.findByEmail(email)) {
      throw new ConflictException("An account with that email already exists");
    }

    const passwordHash = await this.passwords.hash(payload.password);
    const user = await this.users.create({ displayName, email, passwordHash });

    return this.toAuthResponse(user.id, user.email, user);
  }

  async login(payload: LoginDto): Promise<AuthResponse> {
    const email = this.requireEmail(payload.email);
    const user = await this.users.findByEmail(email);

    // Verify even when the user is missing to keep timing uniform.
    const valid = user
      ? await this.passwords.verify(payload.password ?? "", user.passwordHash)
      : await this.passwords.verify(payload.password ?? "", "scrypt$0$0");

    if (!user || !valid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.toAuthResponse(user.id, user.email, user);
  }

  private toAuthResponse(
    id: string,
    email: string,
    user: Parameters<UsersService["toPublicUser"]>[0],
  ): AuthResponse {
    return {
      token: this.tokens.sign({ email, sub: id }),
      user: this.users.toPublicUser(user),
    };
  }

  private requireEmail(email: string): string {
    const normalized = (email ?? "").trim().toLowerCase();

    if (!EMAIL_PATTERN.test(normalized)) {
      throw new BadRequestException("A valid email is required");
    }

    return normalized;
  }

  private requirePassword(password: string): void {
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
  }
}
