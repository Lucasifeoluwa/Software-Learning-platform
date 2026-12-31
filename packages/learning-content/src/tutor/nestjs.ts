import { type ChapterQuestions, objection, probe } from "./build.ts";

export const nestjsTutor: Record<string, ChapterQuestions> = {
  "building-blocks": {
    warmUp: {
      prompt: "A controller method calculates XP, checks streaks and writes to the database. What should move?",
      options: [
        "All of it, to a service. The controller only handles HTTP",
        "Only the database write. Calculations belong in controllers",
        "Nothing, as long as it's one method",
        "All of it, to the module class",
      ],
      why: "A controller translates HTTP into calls and back. Rules in a service can be reused by other callers and tested without a request.",
      probe: probe(
        "A nightly job also needs to calculate XP. There's no HTTP request. Can it use the controller method?",
        ["Not sensibly", "Yes, by faking a request", "Yes, controllers run on a schedule"],
        "So the rules are in the wrong place. Which parts would the job need?",
      ),
    },
    apply: {
      prompt: "`LessonsService` needs `AuthService`, which is provided in `AuthModule`. `LessonsModule` imports `AuthModule`, but Nest still can't resolve it. What's missing?",
      options: [
        "`AuthModule` doesn't list `AuthService` in `exports`",
        "`LessonsModule` must list `AuthService` in `controllers`",
        "`AuthService` needs a public constructor",
        "`AuthModule` must import `LessonsModule` back",
      ],
      why: "Providers are private to their module. Importing a module gives you only what it exports.",
      probe: probe(
        "Is a provider visible outside its own module by default?",
        ["No", "Yes, everywhere", "Yes, to modules in the same folder"],
        "It's private by default. Which side has to open the door?",
      ),
    },
    recall: {
      prompt: "Type the decorator that marks a class as something Nest can inject.",
      answer: "@Injectable()",
      accept: ["@Injectable", "Injectable", "Injectable()"],
      why: "It also makes TypeScript record the constructor's parameter types, which Nest reads to know what to pass in.",
      probe: probe(
        "You want Nest to be able to inject it. What adjective describes that?",
        ["Injectable", "Importable", "Exportable"],
        "Write it as a decorator.",
      ),
    },
    edge: {
      prompt: "`CounterService` holds `count = 0` and is injected into two controllers. Each calls `increment()` once. What is `count`?",
      options: [
        "2. Both share one instance",
        "1 in each. Every controller gets its own",
        "0. State is reset after each request",
        "It depends on which request came first",
      ],
      why: "Providers are singletons by default: one instance per module's provider for the life of the app. That's why per-user data must never be kept in a service field.",
      probe: probe(
        "By default, how often does Nest construct a service?",
        ["Once, when the app starts", "Once per request", "Once per class that injects it"],
        "Once. So what are the two controllers holding?",
      ),
      objection: objection("\"What if two modules both list `CounterService` in `providers`?\"", [
        "Then each module gets its own instance, and the count isn't shared",
        "Nothing changes. Nest matches them by class name and keeps one instance",
        "Nest refuses to start",
      ]),
    },
  },

  "dtos-and-validation": {
    warmUp: {
      prompt: "You turn `class CreateNoteDto` into an `interface` and validation stops working. Why?",
      options: [
        "Interfaces don't exist at runtime, so there's nothing to read rules from",
        "Interfaces can't have string properties",
        "`ValidationPipe` only checks classes and interfaces that are default exports",
        "Interfaces are slower to check",
      ],
      why: "Decorators attach rules to a real class. An interface is erased by the compiler, so the pipe has nothing to look at.",
      probe: probe(
        "Where could `@IsString()` store its rule, if the thing it's attached to is erased?",
        ["Nowhere", "In the request", "In `tsconfig.json`"],
        "Nowhere. What survives compilation that it could be attached to?",
      ),
    },
    apply: {
      prompt: "A client sends `{ \"title\": \"Hi\", \"isAdmin\": true }`. The DTO only has `title`. With `whitelist: true`, what does your handler get?",
      options: [
        "`{ title: \"Hi\" }`",
        "The whole body",
        "Nothing. The client gets a 400",
        "`{ title: \"Hi\", isAdmin: undefined }`",
      ],
      why: "`whitelist` quietly strips properties with no rules. To reject the request instead, add `forbidNonWhitelisted: true`.",
      probe: probe(
        "A whitelist is a list of what's allowed. Which properties are on this one?",
        ["Only `title`", "`title` and `isAdmin`", "Whatever the client sends"],
        "Only `title`. Does the option's name say anything about rejecting the request?",
      ),
    },
    recall: {
      prompt: "`UpdateNoteDto` should have every field of `CreateNoteDto`, all optional, with the same rules. Type what it extends.",
      answer: "PartialType(CreateNoteDto)",
      accept: ["PartialType", "extends PartialType(CreateNoteDto)"],
      why: "`PartialType` is the class version of `Partial<T>`. It makes a real class, so the validation rules come along.",
      probe: probe(
        "Which utility type makes every property optional?",
        ["`Partial`", "`Pick`", "`Omit`"],
        "Nest's class version adds one word to that name.",
      ),
    },
    edge: {
      prompt: "`GET /lessons?page=2` reaches this handler, and there's no `transform` option. What does it log?",
      code: `class PageDto {
  @IsNumberString() page!: number;
}

@Get()
list(@Query() query: PageDto) {
  console.log(typeof query.page);
}`,
      options: ["`string`", "`number`", "`object`", "`undefined`"],
      why: "Everything in a URL is text, and `page!: number` is only a claim. Without `transform` the DTO's types aren't applied, so `query.page + 1` gives \"21\".",
      probe: probe(
        "What type does a value from a query string start as?",
        ["A string", "A number, if it looks like one", "`unknown`"],
        "It starts as text. Has anything here converted it?",
      ),
      objection: objection("\"But the DTO says `number`, and TypeScript would have complained.\" Why didn't it?", [
        "TypeScript checks your code, not the data that arrives at runtime",
        "Because `strict` must be off",
        "Because decorators turn type checking off for the property below them",
      ]),
    },
  },

  "request-lifecycle": {
    warmUp: {
      prompt: "You need to answer \"may this user call this route?\" before the handler runs. What do you write?",
      options: ["A guard", "A pipe", "An interceptor", "An exception filter"],
      why: "A guard returns yes or no, and it knows which handler is about to run.",
      probe: probe(
        "What kind of answer does this question have?",
        ["Yes or no", "A transformed value", "A changed response"],
        "Yes or no. Which building block's only job is that?",
      ),
    },
    apply: {
      prompt: "The body is invalid and the user isn't signed in. The route has a JWT guard and a `ValidationPipe`. What does the client get?",
      options: [
        "401, because guards run before pipes",
        "400, because the body is read before anything else",
        "Both errors in one response",
        "500, because two things failed",
      ],
      why: "Guards come first, so a stranger learns nothing about your validation rules and you don't spend work on their body.",
      probe: probe(
        "Is it worth checking the details of a request from someone who isn't allowed in?",
        ["No", "Yes, always", "Only for GET requests"],
        "Nest agrees. So which stage gets to answer first?",
      ),
    },
    recall: {
      prompt: "Type the built-in pipe that turns the `:id` param into a number and answers 400 if it can't.",
      answer: "ParseIntPipe",
      accept: ["new ParseIntPipe()", "ParseIntPipe()"],
      why: "Use it as `@Param(\"id\", ParseIntPipe) id: number`.",
      probe: probe(
        "Which JavaScript function turns \"42\" into 42?",
        ["`parseInt`", "`toFixed`", "`JSON.stringify`"],
        "Nest names the pipe after it.",
      ),
    },
    edge: {
      prompt: "You want to log how long each handler took. Why won't middleware do as well as an interceptor?",
      options: [
        "An interceptor wraps the handler, so it runs code both before and after it",
        "Middleware can't read the request, so it wouldn't know what it is timing",
        "Middleware runs after the handler",
        "Interceptors run first, so they time everything",
      ],
      why: "`intercept` calls `next.handle()` and can act on the result. Middleware runs before guards and doesn't know which handler was chosen, so it would also count time spent in guards and pipes.",
      probe: probe(
        "To measure a duration around the handler, at how many points must your code run?",
        ["Two, before and after", "One, before", "One, after"],
        "Two. Which building block has the handler in the middle?",
      ),
      objection: objection("\"A guard rejected the request. My interceptor will log it anyway.\" Will it?", [
        "No. Guards run before interceptors, so it never starts",
        "Yes. Interceptors wrap the guards",
        "Yes, with a duration of 0, because the handler didn't run",
      ]),
    },
  },

  auth: {
    warmUp: {
      prompt: "Your user table leaks. Why is a salted, slow hash better than encrypting the passwords?",
      options: [
        "A hash can't be reversed, and there's no key to steal",
        "Hashes are shorter to store",
        "Encryption doesn't work on short text",
        "A hash can be decrypted only by the server that made it",
      ],
      why: "Encryption is made to be undone by whoever has the key. A password never needs undoing: you hash the attempt and compare.",
      probe: probe(
        "At login, do you ever need to know the original password?",
        ["No, only whether the attempt matches", "Yes, to compare the text", "Yes, to email it"],
        "You don't. Then why store something that can be turned back?",
      ),
    },
    apply: {
      prompt: "This handler creates a note. What can a signed-in user do with it?",
      code: `@Post()
create(@Body() body: { authorId: string; text: string }) {
  return this.notes.create(body.authorId, body.text);
}`,
      options: [
        "Create notes in someone else's name",
        "Nothing wrong. They're signed in",
        "Read other people's notes",
        "Create notes without a token",
      ],
      why: "The client controls the whole body. Take the id from the verified token, through `@CurrentUser()`, never from input.",
      probe: probe(
        "Who decides what `body.authorId` contains?",
        ["Whoever sends the request", "The JWT guard", "The database"],
        "The sender does. What does the server know that the sender can't change?",
      ),
    },
    recall: {
      prompt: "The user is signed in but isn't allowed to delete this lesson. Type the HTTP status code.",
      answer: "403",
      accept: ["403 Forbidden", "Forbidden"],
      why: "401 means \"I don't know who you are\". 403 means \"I know, and the answer is no\".",
      probe: probe(
        "Would signing in again help this user?",
        ["No", "Yes", "Only with a new password"],
        "It wouldn't, so 401 is wrong. Which code says \"known, but not allowed\"?",
      ),
    },
    edge: {
      prompt: "You decode the token's payload to read `sub`, but skip checking the signature. What can an attacker do?",
      options: [
        "Write a payload with any user's id, and you'd accept it",
        "Nothing. The payload is encrypted",
        "Read the signing secret",
        "Only reuse their own token after it has expired or been revoked",
      ],
      why: "A JWT's payload is only encoded, not encrypted. Anyone can read or write one. The signature is the only thing proving that your server issued it.",
      probe: probe(
        "Can someone without your secret create text that looks like a JWT payload?",
        ["Yes, it's just encoded JSON", "No, it needs the secret", "No, only servers can"],
        "They can. What part couldn't they produce?",
      ),
      objection: objection("\"Then we should never put the user id in a JWT.\" Is that right?", [
        "No. An id is fine if you verify the signature. Just don't put secrets in it",
        "Yes. Any data in a token is unsafe",
        "Yes. Any id in a token can be changed, even when you verify the signature",
      ]),
    },
  },

  config: {
    warmUp: {
      prompt: "`JWT_SECRET` is missing in production. When do you want to find out?",
      options: [
        "At startup, with the app refusing to run",
        "When the first user signs in",
        "When someone reads the logs",
        "Never. Fall back to a default secret",
      ],
      why: "A failed start is loud and safe, and the previous version keeps serving. A default secret would let anyone who has read your code sign valid tokens.",
      probe: probe(
        "The app starts without it. Who discovers the problem first?",
        ["A user", "Your deploy", "The compiler"],
        "A user does. How could the deploy find it instead?",
      ),
    },
    apply: {
      prompt: "`.env` has `PORT=3000`. What does `config.get(\"PORT\") + 1` give, with no validation or conversion?",
      options: ["`\"30001\"`", "`3001`", "`NaN`", "A compile error"],
      why: "Environment variables are always strings. Convert them once in `validate`, and return a typed object.",
      probe: probe(
        "What type is every value in `process.env`?",
        ["A string", "Whatever it looks like", "A number, for ports"],
        "It's a string. What does `+` do with one?",
      ),
    },
    recall: {
      prompt: "`ConfigService` should be injectable in every module, without importing `ConfigModule` each time. Type the `forRoot` option you set to true.",
      answer: "isGlobal",
      accept: ["isGlobal: true"],
      why: "`ConfigModule.forRoot({ isGlobal: true })` in the root module is enough.",
      probe: probe(
        "Available everywhere, in one word?",
        ["Global", "Static", "Shared"],
        "It's a true or false option, so its name starts with `is`.",
      ),
    },
    edge: {
      prompt: "A mail module's API key comes from `ConfigService`. Why doesn't this work?",
      code: `@Module({
  imports: [
    MailModule.forRoot({ apiKey: config.get("MAIL_KEY") }),
  ],
})
export class AppModule {
  constructor(private config: ConfigService) {}
}`,
      options: [
        "The decorator runs when the class is defined, before any service exists",
        "`forRoot` can't take an object",
        "`config` must be a public property before a decorator is allowed to use it",
        "`MailModule` has to be listed after `ConfigModule`",
      ],
      why: "Decorator arguments are evaluated while the file loads, long before Nest creates `ConfigService`. `forRootAsync({ inject: [ConfigService], useFactory: … })` hands Nest a function to call later.",
      probe: probe(
        "When is the object inside `@Module({…})` built?",
        ["As the file loads", "When the first request arrives", "After every service is ready"],
        "As the file loads. Does a `ConfigService` instance exist yet?",
      ),
      objection: objection("\"Using `process.env.MAIL_KEY` there works, so `forRootAsync` is pointless.\" What do you lose?", [
        "The validation and types you set up. It could be `undefined`, unnoticed",
        "Nothing",
        "The safety of the key. Values read from `process.env` are sent to the browser",
      ]),
    },
  },

  database: {
    warmUp: {
      prompt: "`GET /users/me` returns the row from `prisma.user.findUnique(...)` as it is. What's the problem?",
      options: [
        "It includes `passwordHash`",
        "Prisma rows can't be turned into JSON",
        "It returns every user",
        "It locks the row until the response is sent",
      ],
      why: "By default you get every scalar column. Use `select` to name the fields you mean to expose.",
      probe: probe(
        "With no `select`, which columns come back?",
        ["All the plain ones", "Only the id", "Only the public ones"],
        "All of them. Read down the `User` model: is each one safe to send?",
      ),
    },
    apply: {
      prompt: "The second line throws. What's in the database?",
      code: `await prisma.lessonProgress.create({ data: progress });
await prisma.xPEvent.create({ data: xp });`,
      options: [
        "The progress, but no XP",
        "Neither. Prisma rolls back",
        "Both. The error comes after the write",
        "The XP, but no progress",
      ],
      why: "These are two separate writes. To get both or neither, put them in `prisma.$transaction([...])`.",
      probe: probe(
        "By the time the second line runs, is the first write finished?",
        ["Yes, it was awaited", "No, it's waiting for the second", "Only in development"],
        "It's done and saved. Did anything tie the two together?",
      ),
    },
    recall: {
      prompt: "Type the Prisma command that applies existing migration files in production and never creates new ones.",
      answer: "prisma migrate deploy",
      accept: ["npx prisma migrate deploy", "pnpm prisma migrate deploy", "pnpm exec prisma migrate deploy", "migrate deploy"],
      why: "`migrate dev` compares schemas, writes files and may offer to reset the database. Keep that one on your own machine.",
      probe: probe(
        "`prisma migrate dev` is for your machine. What are you doing when you send code to production?",
        ["Deploying", "Developing", "Resetting"],
        "Swap that word in.",
      ),
    },
    edge: {
      prompt: "What's wrong with this, for 100 lessons?",
      code: `const lessons = await prisma.lesson.findMany();
for (const lesson of lessons) {
  lesson.notes = await prisma.note.findMany({ where: { lessonId: lesson.id } });
}`,
      options: [
        "It makes 101 queries, where `include` needs one or two",
        "It only loads notes for the last lesson",
        "`findMany` can't be called in a loop, only inside a transaction",
        "Nothing. The awaits run in parallel",
      ],
      why: "This is the N+1 problem: one query for the list, plus one per row. `include: { notes: true }` lets Prisma load them together.",
      probe: probe(
        "How many times does the body of the loop run?",
        ["100", "1", "It depends on the notes"],
        "100 times, with a query each. Plus the one before it.",
      ),
      objection: objection("\"Wrap the loop in `Promise.all` and it's fixed.\" Is it?", [
        "No. It's still 101 queries, now all fighting for connections at once",
        "Yes. Parallel queries count as one",
        "Yes. Prisma joins queries that start together into a single round trip",
      ]),
    },
  },

  testing: {
    warmUp: {
      prompt: "You unit test `LessonsService`. Why replace its repository with a mock?",
      options: [
        "To test the service's own logic, without a real database",
        "Because Nest can only inject mocks inside a testing module",
        "To check that the repository works",
        "To make the test cover more code",
      ],
      why: "If a unit test fails, you want the reason to be the unit. A mock also lets you set up rare cases, like an empty result.",
      probe: probe(
        "The test fails because the database is down. Did you learn anything about `LessonsService`?",
        ["No", "Yes, it has a bug", "Yes, it's slow"],
        "Nothing. So what should be taken out of the picture?",
      ),
    },
    apply: {
      prompt: "All your unit tests pass, but every route returns 404 in production. Which kind of test would have caught it?",
      options: [
        "An e2e test that sends real HTTP requests to the app",
        "More unit tests on the service",
        "A unit test of the controller class with a mocked service",
        "A snapshot test of the DTOs",
      ],
      why: "Routes, guards, pipes and module wiring only come together when the app boots. Unit tests skip all of that.",
      probe: probe(
        "Your test calls `controller.findAll()` directly. Did it use the route path?",
        ["No", "Yes, through the decorator", "Yes, Nest adds it"],
        "It bypassed routing. What has to be running for a path to matter?",
      ),
    },
    recall: {
      prompt: "In `Test.createTestingModule({ providers: [{ provide: LessonsRepo, ____: fakeRepo }] })`, type the missing key.",
      answer: "useValue",
      accept: ["useValue: fakeRepo"],
      why: "`useValue` gives Nest a ready-made object. `useClass` and `useFactory` are the alternatives.",
      probe: probe(
        "`fakeRepo` is already an object, not a class to construct. So you're giving Nest a…",
        ["value", "class", "factory"],
        "The key starts with `use`.",
      ),
    },
    edge: {
      prompt: "This test passes. What has it proved about `NotesService`?",
      code: `const service = { find: jest.fn().mockResolvedValue({ id: "1" }) };

it("finds a note", async () => {
  expect(await service.find("1")).toEqual({ id: "1" });
});`,
      options: [
        "Nothing. It only tests the mock",
        "That `find` returns the right note",
        "That `find` calls the database",
        "That the return type is correct",
      ],
      why: "The thing under test was itself replaced. Mock what the service depends on, never the service you're testing.",
      probe: probe(
        "Delete the real `NotesService` file. Does this test still pass?",
        ["Yes", "No", "Only with TypeScript off"],
        "It still passes. So what can it say about that file?",
      ),
      objection: objection("\"Coverage is at 90%, so tests like this do no harm.\" What's the harm?", [
        "They pass whatever the real code does, so they give false confidence",
        "They slow production down",
        "They count as failures in CI as soon as the real service changes",
      ]),
    },
  },

  production: {
    warmUp: {
      prompt: "What does a CORS rule on your API actually protect against?",
      options: [
        "Scripts on other websites reading your API's responses in a visitor's browser",
        "Anyone calling your API with `curl`, a server or a mobile app without permission",
        "Attackers guessing passwords",
        "Requests without a token",
      ],
      why: "Browsers enforce CORS. `curl`, servers and mobile apps ignore it, so it never replaces authentication.",
      probe: probe(
        "Which program reads the CORS headers and decides what to do?",
        ["The browser", "Your server's firewall", "`curl`"],
        "The browser. So who isn't affected by them at all?",
      ),
    },
    apply: {
      prompt: "Someone tries thousands of passwords against `/auth/login`. Which change helps most directly?",
      options: [
        "Rate limiting on the auth routes",
        "A stricter CORS origin list",
        "Turning off Swagger",
        "Logging each attempt's password",
      ],
      why: "Throttling makes guessing slow. A script isn't a browser, so CORS doesn't stop it. And passwords must never be logged.",
      probe: probe(
        "What does the attacker need that a normal user doesn't?",
        ["A huge number of attempts", "A different browser", "The API docs"],
        "Volume. What limits volume?",
      ),
    },
    recall: {
      prompt: "Type the method you call on `app` so `onModuleDestroy` runs when the container is told to stop.",
      answer: "enableShutdownHooks",
      accept: ["enableShutdownHooks()", "app.enableShutdownHooks()", "app.enableShutdownHooks"],
      why: "It listens for signals like SIGTERM. Without it, connections such as Prisma's aren't closed cleanly.",
      probe: probe(
        "Nest calls these callbacks lifecycle hooks. Which moment in the app's life is this?",
        ["Shutdown", "Startup", "Hot reload"],
        "They're off by default, so the method enables them.",
      ),
    },
    edge: {
      prompt: "Your health endpoint returns 200 as soon as the process is up, but the database is unreachable. What happens during a deploy?",
      options: [
        "Traffic goes to an app that fails every request needing data",
        "Nothing. The platform checks the database itself",
        "The deploy stops, because the app is unhealthy",
        "The old version keeps serving until the database is back",
      ],
      why: "The platform believes your endpoint. A readiness check should test what the app needs to do its job.",
      probe: probe(
        "What does the platform use to decide that the new version can take traffic?",
        ["The health endpoint's answer", "The logs", "A test sign-in"],
        "It trusts that answer. Is the answer true here?",
      ),
      objection: objection("\"So the check that restarts dead containers should test the database too.\" Should it?", [
        "No. Restarting the app can't fix a database outage, and every copy would restart at once",
        "Yes. The two checks should always match, or the platform can't tell which one to believe",
        "Yes, but only once an hour",
      ]),
    },
  },
};
