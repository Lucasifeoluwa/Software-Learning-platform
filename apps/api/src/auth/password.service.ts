import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Injectable } from "@nestjs/common";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

/**
 * Password hashing with Node's built-in scrypt. Stored format:
 * `scrypt$<saltHex>$<derivedKeyHex>`. No external dependency required.
 */
@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString("hex")}`;
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [scheme, salt, hashHex] = stored.split("$");

    if (scheme !== "scrypt" || !salt || !hashHex) {
      return false;
    }

    const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    const expected = Buffer.from(hashHex, "hex");

    if (expected.length !== derived.length) {
      return false;
    }

    return timingSafeEqual(expected, derived);
  }
}
