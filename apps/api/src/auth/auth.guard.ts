import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from "@nestjs/common";
import { TokenService } from "./token.service";

export interface AuthUser {
  userId: string;
  email: string;
}

/** Minimal shape we rely on, avoiding a hard dependency on express types. */
export interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthUser;
}

function extractToken(request: AuthenticatedRequest): string | null {
  const header = request.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }

  return header.slice("Bearer ".length).trim() || null;
}

/** Rejects the request unless a valid Bearer token is present. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractToken(request);

    if (!token) {
      throw new UnauthorizedException("Authentication required");
    }

    const payload = this.tokens.verify(token);
    request.user = { email: payload.email, userId: payload.sub };
    return true;
  }
}

/** Attaches the user when a valid token is present, but never blocks. */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractToken(request);

    if (token) {
      try {
        const payload = this.tokens.verify(token);
        request.user = { email: payload.email, userId: payload.sub };
      } catch {
        // Ignore invalid tokens in optional mode; treat as anonymous.
      }
    }

    return true;
  }
}

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser | undefined => {
  return context.switchToHttp().getRequest<AuthenticatedRequest>().user;
});
