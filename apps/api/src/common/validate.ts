import { BadRequestException } from "@nestjs/common";

/**
 * Small hand-rolled request checks, matching the dependency-free style of the
 * auth DTO validation. Each throws a 400 with a readable message.
 */

export function requireObject(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new BadRequestException(`${name} must be an object`);
  }

  return value as Record<string, unknown>;
}

export function requireString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException(`${name} must be a non-empty string`);
  }

  return value;
}

export function requireInt(value: unknown, name: string, min = 0): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    throw new BadRequestException(`${name} must be an integer >= ${min}`);
  }

  return value;
}

export function requireArray(value: unknown, name: string, maxLength: number): unknown[] {
  if (!Array.isArray(value)) {
    throw new BadRequestException(`${name} must be an array`);
  }

  if (value.length > maxLength) {
    throw new BadRequestException(`${name} may hold at most ${maxLength} items`);
  }

  return value;
}

/** An ISO timestamp, or `fallback` when absent. Future times are clamped to now. */
export function optionalTimestamp(value: unknown, name: string, fallback: Date = new Date()): Date {
  if (value === undefined || value === null) {
    return fallback;
  }

  const parsed = typeof value === "string" ? new Date(value) : new Date(Number.NaN);

  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`${name} must be an ISO timestamp`);
  }

  const now = new Date();
  return parsed > now ? now : parsed;
}
