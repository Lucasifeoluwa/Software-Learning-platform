import type { Lesson } from "@software-learning/shared";
import { code } from "./code.ts";

/*
 * NestJS lessons. Challenges run with `experimentalDecorators` (the legacy
 * decorators Nest uses, including parameter decorators like @Body()), and
 * each prelude declares a trimmed-down version of the real Nest API.
 */

const NEST_DECORATORS = { experimentalDecorators: true } as const;

/* ------------------------------------------------------------------ */
/* DTOs and validation                                                 */
/* ------------------------------------------------------------------ */

export const dtosAndValidation: Lesson = {
  slug: "dtos-and-validation-pipe",
  title: "DTOs, class-validator, and ValidationPipe",
  eyebrow: "Validation",
  durationMinutes: 24,
  xp: 170,
  status: "available",
  summary:
    "Describe request bodies with DTO classes, validate them with decorators before your handler runs, and derive PATCH and partial DTOs instead of copying fields.",
  blocks: [
    {
      id: "why-classes",
      kind: "concept",
      title: "Why DTOs are classes, not interfaces",
      body:
        "Interfaces disappear when TypeScript compiles. Classes still exist at runtime, so validation decorators can attach rules to them and Nest can read those rules. That's why every request body type in Nest is a class: it's both the TypeScript type and the runtime validation schema."
    },
    {
      id: "dto",
      kind: "code",
      title: "Decorate each field with its rules",
      body:
        "`class-validator` decorators describe what's allowed. The `!` (definite assignment) tells strict TypeScript that Nest fills these fields in, not a constructor. This repo's auth DTOs use the same `!` pattern.",
      code: code`
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class CreateProgressDto {
  @IsString()
  lessonId!: string;

  @IsInt()
  @Min(0)
  @Max(100)
  score!: number;

  @IsOptional()
  @IsString()
  note?: string;
}
`
    },
    {
      id: "pipe",
      kind: "code",
      title: "Turn validation on globally",
      body:
        "`ValidationPipe` checks every incoming body against its DTO. `whitelist` strips unknown properties, `forbidNonWhitelisted` rejects them with a 400, and `transform` turns the plain JSON into a real DTO instance, converting strings like \"3\" into numbers where the types say so.",
      code: code`
// main.ts
app.useGlobalPipes(
  new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
);
`
    },
    {
      id: "mapped",
      kind: "code",
      title: "Derive DTOs with mapped types",
      body:
        "`@nestjs/mapped-types` has PartialType, PickType, OmitType, and IntersectionType. They're the class versions of the utility types you already know, and they copy the validation rules too.",
      code: code`
export class UpdateProgressDto extends PartialType(CreateProgressDto) {}
export class ResubmitScoreDto extends PickType(CreateProgressDto, ["score"] as const) {}
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "The fields fail strict property initialization, `note` should be optional, and the two derived DTOs are copies instead of mapped types.",
      interactive: {
        kind: "type-challenge",
        goal: "Fix CreateProgressDto, then derive UpdateProgressDto with PartialType and ResubmitScoreDto with PickType.",
        prelude: code`
declare function IsString(): PropertyDecorator;
declare function IsInt(): PropertyDecorator;
declare function Min(value: number): PropertyDecorator;
declare function IsOptional(): PropertyDecorator;

// @nestjs/mapped-types (simplified)
declare function PartialType<T>(classRef: new () => T): new () => Partial<T>;
declare function PickType<T, K extends keyof T>(classRef: new () => T, keys: readonly K[]): new () => Pick<T, K>;
`,
        starter: code`
class CreateProgressDto {
  @IsString()
  lessonId: string;

  @IsInt()
  @Min(0)
  score: number;

  // Optional free-text note.
  @IsOptional()
  @IsString()
  note: string;
}

// PATCH body: every field optional.
class UpdateProgressDto extends CreateProgressDto {}

// Only the score may be re-submitted.
class ResubmitScoreDto {}
`,
        checks: code`
const _create: CreateProgressDto = { lessonId: "typescript:generics", score: 3 };
type _1 = Expect<Equal<CreateProgressDto["note"], string | undefined>>;
type _2 = Expect<Equal<UpdateProgressDto["score"], number | undefined>>;
type _3 = Expect<Equal<keyof ResubmitScoreDto, "score">>;
`,
        hints: [
          "Use definite assignment: `lessonId!: string;`. Make the optional field `note?: string;`.",
          "`class UpdateProgressDto extends PartialType(CreateProgressDto) {}`",
          "`class ResubmitScoreDto extends PickType(CreateProgressDto, [\"score\"]) {}`"
        ],
        solution: code`
class CreateProgressDto {
  @IsString()
  lessonId!: string;

  @IsInt()
  @Min(0)
  score!: number;

  @IsOptional()
  @IsString()
  note?: string;
}

class UpdateProgressDto extends PartialType(CreateProgressDto) {}

class ResubmitScoreDto extends PickType(CreateProgressDto, ["score"]) {}
`,
        compilerOptions: NEST_DECORATORS
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why are Nest DTOs classes rather than interfaces?",
      choices: [
        "Interfaces are slower",
        "Classes exist at runtime, so validation decorators and metadata can attach to them",
        "Nest doesn't support interfaces at all",
        "Classes are shorter"
      ],
      answer: "Classes exist at runtime, so validation decorators and metadata can attach to them",
      explanation: "Interfaces are erased at compile time and leave nothing to validate against."
    },
    {
      id: "q2",
      prompt: "What does ValidationPipe's `whitelist: true` do?",
      choices: [
        "Allows any IP address",
        "Strips properties that have no validation decorator",
        "Disables validation",
        "Caches the DTO"
      ],
      answer: "Strips properties that have no validation decorator",
      explanation: "Add `forbidNonWhitelisted` to reject them with a 400 instead."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Request lifecycle                                                   */
/* ------------------------------------------------------------------ */

export const requestLifecycle: Lesson = {
  slug: "guards-pipes-interceptors-filters",
  title: "Guards, pipes, interceptors, and filters",
  eyebrow: "Request lifecycle",
  durationMinutes: 26,
  xp: 190,
  status: "available",
  summary:
    "Learn the order everything runs in for a request, which building block to use for each job, and how to write a guard and a pipe with correct types.",
  blocks: [
    {
      id: "order",
      kind: "visual",
      title: "The order of a request",
      body: "Step through the path a request takes through a Nest app. Each stage has one job.",
      visual: {
        kind: "loop-flow",
        caption: "middleware › guards › interceptors › pipes › handler › interceptors › filters",
        steps: [
          { label: "Middleware", detail: "Plain request/response work like logging, CORS, or cookies. Runs first and doesn't know which handler will run." },
          { label: "Guards", detail: "May this request continue? Auth and roles. Return false (or throw) to stop with a 403." },
          { label: "Interceptors (before)", detail: "Wrap the handler: timing, caching, reshaping the request." },
          { label: "Pipes", detail: "Validate and transform arguments: ValidationPipe, ParseIntPipe, your own." },
          { label: "Handler", detail: "Your controller method finally runs." },
          { label: "Interceptors (after)", detail: "Transform or map the response (e.g. wrap it in { data })." },
          { label: "Exception filters", detail: "If anything above threw, a filter turns the error into an HTTP response." }
        ]
      }
    },
    {
      id: "guard",
      kind: "code",
      title: "A guard answers yes or no",
      body:
        "A guard implements `CanActivate`. It gets the `ExecutionContext`, which wraps the request, and returns a boolean (or a Promise of one). Apply it with `@UseGuards()` on a controller or method, or globally.",
      code: code`
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    return request.user?.role === "admin";
  }
}
`
    },
    {
      id: "pipe",
      kind: "code",
      title: "A pipe transforms one argument",
      body:
        "A pipe implements `PipeTransform<In, Out>`. It either returns the transformed value or throws (usually a BadRequestException) to reject the request.",
      code: code`
@Get(":id")
find(@Param("id", ParseIntPipe) id: number) { /* id is a real number */ }
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "RolesGuard is untyped and accepts any role string. SlugPipe claims to transform strings but declares a number parameter. Type both properly against the Nest interfaces.",
      interactive: {
        kind: "type-challenge",
        goal: "Make RolesGuard implement CanActivate with a typed Role, and fix SlugPipe's types.",
        prelude: code`
type Role = "learner" | "admin";
interface AuthUser { id: string; role: Role }
interface HttpRequest { headers: Record<string, string | undefined>; user?: AuthUser }
interface ExecutionContext { switchToHttp(): { getRequest(): HttpRequest } }
interface CanActivate { canActivate(context: ExecutionContext): boolean | Promise<boolean> }
interface PipeTransform<T = unknown, R = unknown> { transform(value: T): R }
declare class BadRequestException extends Error { constructor(message?: string); }
`,
        starter: code`
// Lets the request through only if the signed-in user has the required role.
class RolesGuard {
  constructor(required) {}

  canActivate(context) {
    const user = context.switchToHttp().getRequest().user;
    return user.role === this.required;
  }
}

// Turns "  Generics " into "generics" and rejects empty slugs.
class SlugPipe implements PipeTransform<string, string> {
  transform(value: number) {
    const slug = value.trim().toLowerCase();
    if (!slug) {
      throw new BadRequestException("A slug is required");
    }
    return slug;
  }
}
`,
        checks: code`
const _guard: CanActivate = new RolesGuard("admin");
type _1 = Expect<Equal<ReturnType<SlugPipe["transform"]>, string>>;

// @ts-expect-error: only real roles are allowed
new RolesGuard("superuser");
`,
        hints: [
          "Use a parameter property: `constructor(private readonly required: Role) {}`.",
          "Add `implements CanActivate` and type the context as ExecutionContext. The user may be missing, so use `user?.role`.",
          "SlugPipe's transform receives a string: `transform(value: string): string`."
        ],
        solution: code`
class RolesGuard implements CanActivate {
  constructor(private readonly required: Role) {}

  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user;
    return user?.role === this.required;
  }
}

class SlugPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const slug = value.trim().toLowerCase();
    if (!slug) {
      throw new BadRequestException("A slug is required");
    }
    return slug;
  }
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Which runs first for a request?",
      choices: ["Pipes", "Guards", "Interceptors", "Exception filters"],
      answer: "Guards",
      explanation: "Middleware, then guards, then interceptors, then pipes, then the handler."
    },
    {
      id: "q2",
      prompt: "You want to turn the :id route param into a number and reject non-numbers. What do you use?",
      choices: ["A guard", "A pipe (ParseIntPipe)", "An exception filter", "Middleware"],
      answer: "A pipe (ParseIntPipe)",
      explanation: "Pipes validate and transform handler arguments."
    },
    {
      id: "q3",
      prompt: "Which building block can transform the response after the handler returns?",
      choices: ["Guard", "Pipe", "Interceptor", "Middleware"],
      answer: "Interceptor",
      explanation: "Interceptors wrap the handler, so they run both before and after it."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const jwtAuth: Lesson = {
  slug: "jwt-guard-and-current-user",
  title: "A JWT guard and @CurrentUser()",
  eyebrow: "Authentication",
  durationMinutes: 26,
  xp: 190,
  status: "available",
  summary:
    "Hash passwords, issue tokens, guard routes with a Bearer-token guard, and inject the signed-in user with a custom parameter decorator. This is the pattern this platform's API uses.",
  blocks: [
    {
      id: "flow",
      kind: "concept",
      title: "The flow",
      body:
        "Register: hash the password (this repo uses Node's scrypt) and store only the hash. Login: compare the hashes, then sign a token whose `sub` is the user id. Each request after that sends `Authorization: Bearer <token>`. A guard verifies it and attaches `request.user`, and handlers read the user through `@CurrentUser()`. See apps/api/src/auth."
    },
    {
      id: "guard",
      kind: "code",
      title: "The guard",
      body:
        "The guard pulls the token out of the header, verifies it (an invalid or expired token throws), and attaches a small, typed user object. It throws UnauthorizedException (401) instead of returning false (403), because the problem is a missing login, not missing permission.",
      code: code`
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractToken(request);
    if (!token) throw new UnauthorizedException("Authentication required");
    const payload = this.tokens.verify(token);
    request.user = { userId: payload.sub, email: payload.email };
    return true;
  }
}
`
    },
    {
      id: "decorator",
      kind: "code",
      title: "A custom parameter decorator",
      body:
        "`createParamDecorator` builds a decorator from a function that takes the context and returns a value. Nest calls it for each request and passes the result as the argument.",
      code: code`
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);

@UseGuards(JwtAuthGuard)
@Get("me")
me(@CurrentUser() user: AuthUser) { return user; }
`
    },
    {
      id: "public",
      kind: "concept",
      title: "Secure by default",
      body:
        "On larger APIs, register the guard globally (APP_GUARD) and mark the exceptions with a `@Public()` decorator built from `SetMetadata`. The guard reads that flag with `Reflector`. Then forgetting `@UseGuards` on a new route can't leave it open by accident."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "extractToken crashes without a header, the guard attaches the raw token payload instead of an AuthUser, and the user factory claims to always return a user. Fix all three. The checks use your decorator on a real handler parameter.",
      interactive: {
        kind: "type-challenge",
        goal: "Make extractToken return string | null, attach a proper AuthUser, and make the factory guarantee a user.",
        prelude: code`
interface AuthUser { userId: string; email: string }
interface AuthenticatedRequest { headers: { authorization?: string }; user?: AuthUser }
interface ExecutionContext { switchToHttp(): { getRequest(): AuthenticatedRequest } }
interface CanActivate { canActivate(context: ExecutionContext): boolean }
declare class UnauthorizedException extends Error { constructor(message?: string); }

interface TokenPayload { sub: string; email: string }
// Throws if the token is invalid or expired.
declare class TokenService { verify(token: string): TokenPayload; }
declare function createParamDecorator<R>(factory: (data: unknown, context: ExecutionContext) => R): () => ParameterDecorator;
declare function Get(path?: string): MethodDecorator;
`,
        starter: code`
function extractToken(request: AuthenticatedRequest) {
  return request.headers.authorization.slice("Bearer ".length);
}

class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const payload = this.tokens.verify(extractToken(request));
    request.user = payload;
    return true;
  }
}

// For routes behind JwtAuthGuard. There must always be a user here.
function currentUserFactory(_data: unknown, context: ExecutionContext): AuthUser {
  return context.switchToHttp().getRequest().user;
}

const CurrentUser = createParamDecorator(currentUserFactory);
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<typeof extractToken>, string | null>>;
type _2 = Expect<Equal<ReturnType<typeof currentUserFactory>, AuthUser>>;

class _ProfileController {
  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return user.email;
  }
}
`,
        hints: [
          "Return null when the header is missing or doesn't start with \"Bearer \". Annotate `: string | null`.",
          "In the guard, throw UnauthorizedException when there's no token, and map the payload: `{ userId: payload.sub, email: payload.email }`.",
          "In the factory, read the user, throw UnauthorizedException if it's missing, then return it."
        ],
        solution: code`
function extractToken(request: AuthenticatedRequest): string | null {
  const header = request.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }
  return header.slice("Bearer ".length).trim() || null;
}

class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = extractToken(request);
    if (!token) {
      throw new UnauthorizedException("Authentication required");
    }
    const payload = this.tokens.verify(token);
    request.user = { userId: payload.sub, email: payload.email };
    return true;
  }
}

function currentUserFactory(_data: unknown, context: ExecutionContext): AuthUser {
  const user = context.switchToHttp().getRequest().user;
  if (!user) {
    throw new UnauthorizedException();
  }
  return user;
}

const CurrentUser = createParamDecorator(currentUserFactory);
`,
        banned: ["any", "ts-ignore", "type-assertion"],
        compilerOptions: NEST_DECORATORS
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What should the server store for a user's password?",
      choices: ["The password", "An encrypted password", "A salted hash (scrypt, bcrypt, argon2)", "Nothing"],
      answer: "A salted hash (scrypt, bcrypt, argon2)",
      explanation: "Hashes can't be reversed. On login, hash the attempt and compare."
    },
    {
      id: "q2",
      prompt: "Missing token: which status fits best?",
      choices: ["400", "401 Unauthorized", "403 Forbidden", "404"],
      answer: "401 Unauthorized",
      explanation: "401 means \"who are you?\". 403 means \"I know who you are, and the answer is no.\""
    },
    {
      id: "q3",
      prompt: "What does createParamDecorator let you do?",
      choices: [
        "Validate DTOs",
        "Build decorators like @CurrentUser() that inject a value computed from the request",
        "Create modules",
        "Define routes"
      ],
      answer: "Build decorators like @CurrentUser() that inject a value computed from the request",
      explanation: "Your factory runs per request, and its return value becomes the argument."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

export const typedConfiguration: Lesson = {
  slug: "typed-configuration",
  title: "ConfigModule, validation, and dynamic modules",
  eyebrow: "Configuration",
  durationMinutes: 22,
  xp: 170,
  status: "available",
  summary:
    "Load environment variables once, validate them at startup, and read them through a typed service. Along the way, see how forRoot() dynamic modules work.",
  blocks: [
    {
      id: "config-module",
      kind: "code",
      title: "ConfigModule.forRoot",
      body:
        "`ConfigModule.forRoot()` reads .env files and process.env. `isGlobal` makes ConfigService injectable everywhere, and `validate` runs once at boot. If validation throws, the app refuses to start, which is what you want when a secret is missing.",
      code: code`
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })],
})
export class AppModule {}
`
    },
    {
      id: "dynamic",
      kind: "code",
      title: "Dynamic modules: forRoot and forRootAsync",
      body:
        "A static `forRoot(options)` method that returns `{ module, providers, exports }` is a dynamic module: a module configured by its caller. `forRootAsync` does the same with `useFactory` and `inject`, so the options can come from other providers like ConfigService.",
      code: code`
@Module({})
export class MailModule {
  static forRootAsync(): DynamicModule {
    return {
      module: MailModule,
      providers: [{
        provide: MAIL_OPTIONS,
        useFactory: (config: ConfigService) => ({ apiKey: config.getOrThrow("MAIL_KEY") }),
        inject: [ConfigService],
      }, MailService],
      exports: [MailService],
    };
  }
}
`
    },
    {
      id: "typed",
      kind: "concept",
      title: "Make config typed",
      body:
        "`config.get(\"PORT\")` returns a loosely typed value by default. Have `validate` return a typed object, then read through a small wrapper (or `ConfigService<AppConfig, true>`) so `get(\"port\")` is a number and a typo in a key is a compile error."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "validateEnv passes unknown values through unchecked, and the service's `get` accepts any string. Validate every value into an AppConfig, and make `get` generic over the config's keys.",
      interactive: {
        kind: "type-challenge",
        goal: "Return a real AppConfig from validateEnv and make get<K extends keyof AppConfig> return AppConfig[K].",
        prelude: code`
interface AppConfig {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  corsOrigins: string[];
}
`,
        starter: code`
// Passed to ConfigModule.forRoot({ validate: validateEnv }).
function validateEnv(raw: Record<string, unknown>) {
  return {
    port: raw.PORT,
    databaseUrl: raw.DATABASE_URL,
    jwtSecret: raw.JWT_SECRET,
    corsOrigins: raw.CORS_ORIGINS.split(","),
  };
}

class TypedConfigService {
  constructor(private readonly config: AppConfig) {}

  get(key: string) {
    return this.config[key];
  }
}
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<typeof validateEnv>, AppConfig>>;

declare const _service: TypedConfigService;
const _port: number = _service.get("port");
const _origins: string[] = _service.get("corsOrigins");

// @ts-expect-error: unknown keys are rejected
_service.get("nope");
`,
        hints: [
          "Write a helper `requireString(raw, key): string` that throws when `typeof raw[key] !== \"string\"`.",
          "PORT is optional: `Number(raw.PORT ?? 3000)`. CORS_ORIGINS can default to an empty list.",
          "`get<K extends keyof AppConfig>(key: K): AppConfig[K]`"
        ],
        solution: code`
function requireString(raw: Record<string, unknown>, key: string): string {
  const value = raw[key];
  if (typeof value !== "string" || value === "") {
    throw new Error(\`Missing or invalid env var \${key}\`);
  }
  return value;
}

function validateEnv(raw: Record<string, unknown>): AppConfig {
  const origins = raw.CORS_ORIGINS;
  return {
    port: Number(raw.PORT ?? 3000),
    databaseUrl: requireString(raw, "DATABASE_URL"),
    jwtSecret: requireString(raw, "JWT_SECRET"),
    corsOrigins: typeof origins === "string" ? origins.split(",") : [],
  };
}

class TypedConfigService {
  constructor(private readonly config: AppConfig) {}

  get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config[key];
  }
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why validate env vars in ConfigModule's validate function?",
      choices: [
        "To make startup slower",
        "So a missing or malformed value stops the app at boot instead of failing later",
        "Validation is only for DTOs",
        "To hide them from logs"
      ],
      answer: "So a missing or malformed value stops the app at boot instead of failing later",
      explanation: "Fail fast, with a clear message."
    },
    {
      id: "q2",
      prompt: "What makes a module \"dynamic\"?",
      choices: [
        "It's loaded lazily",
        "A static method (like forRoot) returns its configuration, providers, and exports",
        "It has no providers",
        "It uses async imports"
      ],
      answer: "A static method (like forRoot) returns its configuration, providers, and exports",
      explanation: "The caller passes options, and the module builds its providers from them."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Database                                                            */
/* ------------------------------------------------------------------ */

export const prismaInNest: Lesson = {
  slug: "prisma-in-nest",
  title: "Prisma in NestJS: services, relations, transactions",
  eyebrow: "Database",
  durationMinutes: 26,
  xp: 190,
  status: "available",
  summary:
    "Wrap PrismaClient in an injectable service, write typed queries, keep related writes consistent with transactions, and know which migration command to run where.",
  blocks: [
    {
      id: "service",
      kind: "code",
      title: "PrismaService is a provider",
      body:
        "Extend PrismaClient, connect when the module starts, and export it from a module. Every service that needs the database injects it, the same way this repo's progress and achievements services do.",
      code: code`
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
`
    },
    {
      id: "typed-queries",
      kind: "code",
      title: "Queries are typed from your schema",
      body:
        "Prisma generates types from schema.prisma. `select` and `include` change the result type, so you only get back (and only expose) the fields you asked for. Never return a user row that still has `passwordHash` on it.",
      code: code`
const user = await this.prisma.user.findUnique({
  where: { id },
  select: { id: true, email: true, displayName: true },
});
// user: { id: string; email: string; displayName: string } | null
`
    },
    {
      id: "transactions",
      kind: "code",
      title: "Transactions keep related writes together",
      body:
        "When two writes must both happen or neither, like saving progress and recording the XP it earned, run them in `$transaction`. If anything throws inside, Prisma rolls everything back.",
      code: code`
await this.prisma.$transaction(async (tx) => {
  await tx.lessonProgress.upsert({ /* ... */ });
  await tx.xpEvent.create({ data: { userId, amount: xp, reason: lessonId } });
});
`
    },
    {
      id: "migrations",
      kind: "concept",
      title: "migrate dev vs migrate deploy",
      body:
        "`prisma migrate dev` is for your machine: it diffs the schema, writes a new migration file, and applies it. `prisma migrate deploy` is for production: it only applies migration files that already exist. Commit the migrations folder (this repo's first one is 20261001200415_init)."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "complete() trusts that the lesson exists, writes outside a transaction, and forgets a required field. In this challenge's PrismaService, writes are only available on the transaction client, so the types force you into `$transaction`.",
      interactive: {
        kind: "type-challenge",
        goal: "Handle a missing lesson with NotFoundException and do both writes in one $transaction.",
        prelude: code`
interface LessonRow { slug: string; xp: number }
interface ProgressRow { id: string; userId: string; lessonSlug: string; earnedXp: number }

// The transaction client: the only place writes are allowed in this challenge.
interface TxClient {
  progress: {
    upsert(args: {
      where: { userId_lessonSlug: { userId: string; lessonSlug: string } };
      create: Omit<ProgressRow, "id">;
      update: { earnedXp: number };
    }): Promise<ProgressRow>;
  };
  xpEvent: { create(args: { data: { userId: string; amount: number; reason: string } }): Promise<{ id: string }> };
}

interface PrismaService {
  lesson: { findUnique(args: { where: { slug: string } }): Promise<LessonRow | null> };
  $transaction<T>(work: (tx: TxClient) => Promise<T>): Promise<T>;
}

declare class NotFoundException extends Error { constructor(message?: string); }
`,
        starter: code`
class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  // Records a completed lesson and the XP it earned. Both writes or neither.
  async complete(userId: string, lessonSlug: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { slug: lessonSlug } });

    const progress = await this.prisma.progress.upsert({
      where: { userId_lessonSlug: { userId, lessonSlug } },
      create: { userId, lessonSlug, earnedXp: lesson.xp },
      update: { earnedXp: lesson.xp },
    });
    await this.prisma.xpEvent.create({ data: { userId, amount: lesson.xp } });

    return { progressId: progress.id, xpAwarded: lesson.xp };
  }
}
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<ProgressService["complete"]>, Promise<{ progressId: string; xpAwarded: number }>>>;
`,
        hints: [
          "After findUnique, `if (!lesson) throw new NotFoundException(...)` narrows lesson.",
          "Wrap both writes: `return this.prisma.$transaction(async (tx) => { ... })` and use `tx.progress` and `tx.xpEvent`.",
          "xpEvent.create needs a `reason`. The lesson slug works."
        ],
        solution: code`
class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async complete(userId: string, lessonSlug: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { slug: lessonSlug } });
    if (!lesson) {
      throw new NotFoundException(\`Lesson \${lessonSlug} not found\`);
    }

    return this.prisma.$transaction(async (tx) => {
      const progress = await tx.progress.upsert({
        where: { userId_lessonSlug: { userId, lessonSlug } },
        create: { userId, lessonSlug, earnedXp: lesson.xp },
        update: { earnedXp: lesson.xp },
      });
      await tx.xpEvent.create({ data: { userId, amount: lesson.xp, reason: lessonSlug } });
      return { progressId: progress.id, xpAwarded: lesson.xp };
    });
  }
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Which command applies existing migrations in production?",
      choices: ["prisma migrate dev", "prisma migrate deploy", "prisma db push", "prisma generate"],
      answer: "prisma migrate deploy",
      explanation: "`migrate dev` creates new migrations and is for development only."
    },
    {
      id: "q2",
      prompt: "Inside $transaction, the second write throws. What happens to the first?",
      choices: ["It stays", "It's rolled back", "It's retried", "It becomes a draft"],
      answer: "It's rolled back",
      explanation: "A transaction is all or nothing."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Testing                                                             */
/* ------------------------------------------------------------------ */

export const testingLesson: Lesson = {
  slug: "unit-and-e2e-tests",
  title: "Unit tests with mocked providers, and e2e tests",
  eyebrow: "Testing",
  durationMinutes: 26,
  xp: 190,
  status: "available",
  summary:
    "Use Nest's testing module to swap real dependencies for mocks, type those mocks properly, and test whole HTTP flows end to end with supertest.",
  blocks: [
    {
      id: "testing-module",
      kind: "code",
      title: "Test.createTestingModule",
      body:
        "Build a small module just for the test. Register the real class under test and replace its dependencies with `useValue` mocks. Dependency injection is what makes the swap easy.",
      code: code`
const moduleRef = await Test.createTestingModule({
  providers: [
    LessonsService,
    { provide: LessonsRepository, useValue: repositoryMock },
  ],
}).compile();

const service = moduleRef.get(LessonsService);
`
    },
    {
      id: "unit",
      kind: "code",
      title: "Arrange, act, assert",
      body:
        "Tell the mock what to return, call the method, then assert on the result and on how the mock was called. Test behaviour (what goes in and what comes out), not private details.",
      code: code`
it("returns 0 XP for an unknown lesson", async () => {
  repositoryMock.findBySlug.mockResolvedValue(null);
  await expect(service.xpFor("nope")).resolves.toBe(0);
  expect(repositoryMock.findBySlug).toHaveBeenCalledWith("nope");
});
`
    },
    {
      id: "e2e",
      kind: "code",
      title: "End-to-end with supertest",
      body:
        "An e2e test boots the real app (often with a test database) and sends HTTP requests to it. You can still swap pieces, for example `overrideGuard(JwtAuthGuard)` to fake a signed-in user.",
      code: code`
const app = moduleRef.createNestApplication();
await app.init();

await request(app.getHttpServer())
  .get("/lessons/loops")
  .expect(200)
  .expect(({ body }) => expect(body.slug).toBe("loops"));
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "`Mocked<T>` is a placeholder, so the mock has no `mockReturnValue` or `calls`. Write it as a mapped type that turns every method into a MockFn with the same arguments and result. This is the same idea as jest's `jest.Mocked<T>`.",
      interactive: {
        kind: "type-challenge",
        goal: "Implement Mocked<T> with a mapped + conditional type so the test code compiles.",
        prelude: code`
interface Lesson { slug: string; xp: number }

interface MockFn<Args extends unknown[], Result> {
  (...args: Args): Result;
  calls: Args[];
  mockReturnValue(value: Result): void;
}
declare function fn<Args extends unknown[], Result>(): MockFn<Args, Result>;

interface LessonsRepository {
  findBySlug(slug: string): Promise<Lesson | null>;
  save(lesson: Lesson): Promise<void>;
}

class LessonsService {
  constructor(private readonly repo: LessonsRepository) {}

  async xpFor(slug: string): Promise<number> {
    const lesson = await this.repo.findBySlug(slug);
    return lesson?.xp ?? 0;
  }
}
`,
        starter: code`
// Every method of T becomes a MockFn with the same arguments and result.
type Mocked<T> = T;

function createRepositoryMock(): Mocked<LessonsRepository> {
  return { findBySlug: fn(), save: fn() };
}

// Arrange
const repo = createRepositoryMock();
repo.findBySlug.mockReturnValue(Promise.resolve({ slug: "loops", xp: 120 }));
const service = new LessonsService(repo);

// Assert on how the mock was called
const firstCall = repo.findBySlug.calls[0];
`,
        checks: code`
type _1 = Expect<Equal<Mocked<LessonsRepository>["save"], MockFn<[lesson: Lesson], Promise<void>>>>;
type _2 = Expect<Equal<typeof firstCall, [slug: string]>>;
`,
        hints: [
          "Start with a mapped type: `{ [K in keyof T]: ... }`.",
          "For each property, check whether it's a function and capture its parts: `T[K] extends (...args: infer A) => infer R ? MockFn<A, R> : T[K]`."
        ],
        solution: code`
type Mocked<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => infer R ? MockFn<A, R> : T[K];
};

function createRepositoryMock(): Mocked<LessonsRepository> {
  return { findBySlug: fn(), save: fn() };
}

const repo = createRepositoryMock();
repo.findBySlug.mockReturnValue(Promise.resolve({ slug: "loops", xp: 120 }));
const service = new LessonsService(repo);

const firstCall = repo.findBySlug.calls[0];
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "How do you replace a real repository with a mock in a Nest unit test?",
      choices: [
        "Edit the service to accept a flag",
        "Register `{ provide: LessonsRepository, useValue: mock }` in Test.createTestingModule",
        "Monkey-patch the class prototype",
        "You can't"
      ],
      answer: "Register `{ provide: LessonsRepository, useValue: mock }` in Test.createTestingModule",
      explanation: "DI resolves the token to whatever you provide."
    },
    {
      id: "q2",
      prompt: "What does an e2e test cover that a unit test doesn't?",
      choices: [
        "Nothing",
        "The whole HTTP path: routing, guards, pipes, serialization, and handlers together",
        "Only database speed",
        "TypeScript types"
      ],
      answer: "The whole HTTP path: routing, guards, pipes, serialization, and handlers together",
      explanation: "It catches wiring mistakes that unit tests can't see."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Production                                                          */
/* ------------------------------------------------------------------ */

export const productionLesson: Lesson = {
  slug: "swagger-logging-and-hardening",
  title: "OpenAPI docs, logging, and hardening",
  eyebrow: "Production",
  durationMinutes: 22,
  xp: 170,
  status: "available",
  summary:
    "Generate API docs from your DTOs, log usefully, lock down CORS, rate-limit, and shut down cleanly: what changes between \"works on my machine\" and production.",
  blocks: [
    {
      id: "swagger",
      kind: "code",
      title: "OpenAPI from your code",
      body:
        "`@nestjs/swagger` builds an OpenAPI document from your controllers and DTOs (with `@ApiProperty`, or automatically with its CLI plugin) and serves interactive docs. Frontends can generate typed clients from it.",
      code: code`
const document = SwaggerModule.createDocument(
  app,
  new DocumentBuilder().setTitle("Learning API").addBearerAuth().build(),
);
SwaggerModule.setup("docs", app, document);
`
    },
    {
      id: "logging",
      kind: "code",
      title: "Logger with context and levels",
      body:
        "Create one `new Logger(ServiceName.name)` per class so every line says where it came from. Set the log levels per environment, and never log passwords or tokens.",
      code: code`
const app = await NestFactory.create(AppModule, {
  logger: process.env.NODE_ENV === "production" ? ["log", "warn", "error"] : ["log", "warn", "error", "debug", "verbose"],
});
`
    },
    {
      id: "hardening",
      kind: "concept",
      title: "Hardening checklist",
      body:
        "CORS: allow a list of known origins. This repo's `enableCors({ origin: true })` reflects any origin, which is fine for local development but not for production. Rate limiting: ThrottlerModule (`{ ttl: 60_000, limit: 100 }`) on auth routes at least. Security headers with helmet. `app.enableShutdownHooks()` so Prisma disconnects cleanly when the container stops. A health endpoint so the platform knows the app is up."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "The CORS config allows every origin, the log levels include names Nest doesn't have, and the throttle TTL is a string. Fix all three, using an explicit origin allowlist.",
      interactive: {
        kind: "type-challenge",
        goal: "Write isAllowedOrigin, use it in the CORS callback, and fix the log levels and throttle config.",
        prelude: code`
type LogLevel = "log" | "error" | "warn" | "debug" | "verbose" | "fatal";
type CorsCallback = (error: Error | null, allow?: boolean) => void;
interface CorsOptions {
  origin: (origin: string | undefined, callback: CorsCallback) => void;
  credentials: boolean;
}
interface ThrottlerOptions { ttl: number; limit: number }
`,
        starter: code`
const allowedOrigins = ["https://learn.example.com", "http://localhost:3000"];

const cors: CorsOptions = {
  origin: true,
  credentials: true,
};

// Quieter logs in production.
function logLevelsFor(env: string): LogLevel[] {
  return env === "production" ? ["log", "warning", "error"] : ["log", "warn", "error", "debug", "trace"];
}

// 100 requests per minute.
const throttle: ThrottlerOptions[] = [{ ttl: "60s", limit: 100 }];
`,
        checks: code`
type _1 = Expect<Equal<typeof isAllowedOrigin, (origin: string | undefined) => boolean>>;
`,
        hints: [
          "Requests with no Origin header come from servers, curl, or the same origin. Allow those: `origin === undefined || allowedOrigins.includes(origin)`.",
          "`origin: (origin, callback) => callback(null, isAllowedOrigin(origin))`",
          "Nest's levels are log, error, warn, debug, verbose, and fatal. TTL is in milliseconds: 60_000."
        ],
        solution: code`
const allowedOrigins = ["https://learn.example.com", "http://localhost:3000"];

function isAllowedOrigin(origin: string | undefined): boolean {
  return origin === undefined || allowedOrigins.includes(origin);
}

const cors: CorsOptions = {
  origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  credentials: true,
};

function logLevelsFor(env: string): LogLevel[] {
  return env === "production" ? ["log", "warn", "error"] : ["log", "warn", "error", "debug", "verbose"];
}

const throttle: ThrottlerOptions[] = [{ ttl: 60_000, limit: 100 }];
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why is `enableCors({ origin: true })` risky in production?",
      choices: [
        "It disables HTTPS",
        "It reflects any origin, so any website can make credentialed requests to your API",
        "It blocks all requests",
        "It's deprecated"
      ],
      answer: "It reflects any origin, so any website can make credentialed requests to your API",
      explanation: "Use an explicit allowlist in production."
    },
    {
      id: "q2",
      prompt: "What does app.enableShutdownHooks() help with?",
      choices: [
        "Faster startup",
        "Running cleanup (like closing DB connections) when the process is told to stop",
        "Logging",
        "Hot reload"
      ],
      answer: "Running cleanup (like closing DB connections) when the process is told to stop",
      explanation: "Containers send SIGTERM before killing a process, and hooks let you shut down cleanly."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Final                                                               */
/* ------------------------------------------------------------------ */

export const nestjsFinal: Lesson = {
  slug: "nestjs-final",
  title: "Final: a notes module, end to end",
  eyebrow: "Final test",
  durationMinutes: 45,
  xp: 300,
  status: "available",
  summary:
    "Build a complete feature module with a validated DTO, an injectable service, a guarded controller, and the signed-in user, then pass the final quiz.",
  blocks: [
    {
      id: "brief",
      kind: "intro",
      title: "The brief",
      body:
        "A notes feature: `GET /lessons/:slug/notes` lists notes, and `POST /lessons/:slug/notes` (signed-in only) creates one authored by the current user. Everything is declared in the prelude with the real decorator types, so the code reads like a real Nest feature."
    },
    {
      id: "checklist",
      kind: "concept",
      title: "Checklist",
      body:
        "DTO fields use definite assignment · the guard returns a boolean · the service maps DTO fields to the table's shape · the controller injects the service with a parameter property · the author comes from @CurrentUser(), never from the request body · the module registers its providers."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Final challenge",
      body: "Fix the module until the compiler and the checks are satisfied.",
      interactive: {
        kind: "type-challenge",
        goal: "Make the notes module compile with correct DTO, guard, service, and controller types.",
        prelude: code`
declare function Controller(prefix?: string): ClassDecorator;
declare function Injectable(): ClassDecorator;
declare function Module(metadata: { controllers?: Function[]; providers?: Function[] }): ClassDecorator;
declare function Get(path?: string): MethodDecorator;
declare function Post(path?: string): MethodDecorator;
declare function UseGuards(...guards: Function[]): MethodDecorator;
declare function Body(): ParameterDecorator;
declare function Param(name: string): ParameterDecorator;
declare function CurrentUser(): ParameterDecorator;
declare function IsString(): PropertyDecorator;

interface AuthUser { userId: string }
interface ExecutionContext { switchToHttp(): { getRequest(): { user?: AuthUser } } }
interface CanActivate { canActivate(context: ExecutionContext): boolean }

interface Note { id: string; lessonSlug: string; body: string; authorId: string }
declare const notesTable: {
  findByLesson(slug: string): Promise<Note[]>;
  insert(note: Omit<Note, "id">): Promise<Note>;
};
`,
        starter: code`
class CreateNoteDto {
  @IsString()
  body: string;
}

class SignedInGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    return context.switchToHttp().getRequest().user;
  }
}

@Injectable()
class NotesService {
  list(lessonSlug: string) {
    return notesTable.findByLesson(lessonSlug);
  }

  create(lessonSlug: string, authorId: string, dto: CreateNoteDto) {
    return notesTable.insert({ lessonSlug, authorId, text: dto.body });
  }
}

@Controller("lessons/:slug/notes")
class NotesController {
  constructor(notes: NotesService) {}

  @Get()
  list(@Param("slug") slug: string) {
    return this.notes.list(slug);
  }

  @Post()
  @UseGuards(SignedInGuard)
  create(@Param("slug") slug: string, @Body() dto: CreateNoteDto) {
    return this.notes.create(slug, dto);
  }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
class NotesModule {}
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<SignedInGuard["canActivate"]>, boolean>>;
type _2 = Expect<Equal<ReturnType<NotesController["list"]>, Promise<Note[]>>>;
type _3 = Expect<Equal<ReturnType<NotesController["create"]>, Promise<Note>>>;
type _4 = Expect<Equal<Parameters<NotesController["create"]>, [slug: string, user: AuthUser, dto: CreateNoteDto]>>;
`,
        hints: [
          "`body!: string;` in the DTO, and `return context.switchToHttp().getRequest().user !== undefined;` in the guard.",
          "The table column is `body`, not `text`.",
          "Inject with `constructor(private readonly notes: NotesService) {}`, and add `@CurrentUser() user: AuthUser` as create's second parameter."
        ],
        solution: code`
class CreateNoteDto {
  @IsString()
  body!: string;
}

class SignedInGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    return context.switchToHttp().getRequest().user !== undefined;
  }
}

@Injectable()
class NotesService {
  list(lessonSlug: string) {
    return notesTable.findByLesson(lessonSlug);
  }

  create(lessonSlug: string, authorId: string, dto: CreateNoteDto) {
    return notesTable.insert({ lessonSlug, authorId, body: dto.body });
  }
}

@Controller("lessons/:slug/notes")
class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  list(@Param("slug") slug: string) {
    return this.notes.list(slug);
  }

  @Post()
  @UseGuards(SignedInGuard)
  create(@Param("slug") slug: string, @CurrentUser() user: AuthUser, @Body() dto: CreateNoteDto) {
    return this.notes.create(slug, user.userId, dto);
  }
}

@Module({ controllers: [NotesController], providers: [NotesService] })
class NotesModule {}
`,
        compilerOptions: NEST_DECORATORS
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "A service is injected into a controller, but Nest says it can't resolve the dependency. What's the most likely cause?",
      choices: [
        "The controller isn't async",
        "The service isn't listed in the module's providers (or imported from a module that exports it)",
        "The DTO is missing",
        "The route path is wrong"
      ],
      answer: "The service isn't listed in the module's providers (or imported from a module that exports it)",
      explanation: "DI only knows about providers registered in the module scope."
    },
    {
      id: "q2",
      prompt: "Where should the note's author id come from?",
      choices: [
        "The request body",
        "The authenticated user (e.g. via @CurrentUser())",
        "A query parameter",
        "A random UUID"
      ],
      answer: "The authenticated user (e.g. via @CurrentUser())",
      explanation: "Anything in the body can be forged by the client."
    },
    {
      id: "q3",
      prompt: "In what order do guards and pipes run?",
      choices: ["Pipes, then guards", "Guards, then pipes", "At the same time", "Only one runs"],
      answer: "Guards, then pipes",
      explanation: "Don't bother validating a body for a request you're going to reject."
    },
    {
      id: "q4",
      prompt: "What is the role of a module's `exports` array?",
      choices: [
        "It lists the routes",
        "It makes those providers available to modules that import this one",
        "It exports TypeScript types",
        "It's for Swagger"
      ],
      answer: "It makes those providers available to modules that import this one",
      explanation: "Providers are private to their module unless exported."
    },
    {
      id: "q5",
      prompt: "Which tool rejects a body with an unexpected extra property?",
      choices: [
        "A guard",
        "ValidationPipe with whitelist + forbidNonWhitelisted",
        "An interceptor",
        "Prisma"
      ],
      answer: "ValidationPipe with whitelist + forbidNonWhitelisted",
      explanation: "whitelist strips unknown properties, and forbidNonWhitelisted turns that into a 400."
    },
    {
      id: "q6",
      prompt: "How do you swap a real database repository for a fake in a unit test?",
      choices: [
        "Change production code",
        "Provide the same token with useValue in Test.createTestingModule",
        "Use a different Node version",
        "Delete the provider"
      ],
      answer: "Provide the same token with useValue in Test.createTestingModule",
      explanation: "That's what dependency injection is for."
    }
  ]
};
