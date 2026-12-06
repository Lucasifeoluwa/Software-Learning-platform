import { Global, Module } from "@nestjs/common";
import { PasswordService } from "./password.service";
import { TokenService } from "./token.service";

/**
 * Global module exposing the stateless crypto services. Making them global lets
 * guards (JwtAuthGuard / OptionalJwtAuthGuard) resolve TokenService from any
 * feature module without creating circular module dependencies.
 */
@Global()
@Module({
  exports: [PasswordService, TokenService],
  providers: [PasswordService, TokenService],
})
export class AuthCoreModule {}
