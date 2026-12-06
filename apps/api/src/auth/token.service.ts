import { createHmac, timingSafeEqual } from "node:crypto";
import { Injectable, UnauthorizedException } from "@nestjs/common";

export interface TokenPayload {
  sub: string;
  email: string;
  /** Issued-at and expiry, seconds since epoch. */
  iat: number;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

/**
 * Minimal HS256 JWT signer/verifier built on node:crypto. Keeps the API
 * self-contained — no @nestjs/jwt or passport dependency.
 */
@Injectable()
export class TokenService {
  private readonly secret = process.env.JWT_SECRET ?? "dev-insecure-secret-change-me";

  sign(claims: { sub: string; email: string }, ttlSeconds = DEFAULT_TTL_SECONDS): string {
    const now = Math.floor(Date.now() / 1000);
    const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload: TokenPayload = { email: claims.email, exp: now + ttlSeconds, iat: now, sub: claims.sub };
    const body = base64url(JSON.stringify(payload));
    const signature = this.signature(`${header}.${body}`);
    return `${header}.${body}.${signature}`;
  }

  verify(token: string): TokenPayload {
    const parts = token.split(".");

    if (parts.length !== 3) {
      throw new UnauthorizedException("Malformed token");
    }

    const [header, body, signature] = parts;
    const expected = this.signature(`${header}.${body}`);
    const providedSig = fromBase64url(signature);
    const expectedSig = fromBase64url(expected);

    if (providedSig.length !== expectedSig.length || !timingSafeEqual(providedSig, expectedSig)) {
      throw new UnauthorizedException("Invalid token signature");
    }

    let payload: TokenPayload;

    try {
      payload = JSON.parse(fromBase64url(body).toString("utf8")) as TokenPayload;
    } catch {
      throw new UnauthorizedException("Invalid token payload");
    }

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException("Token expired");
    }

    return payload;
  }

  private signature(data: string): string {
    return base64url(createHmac("sha256", this.secret).update(data).digest());
  }
}
