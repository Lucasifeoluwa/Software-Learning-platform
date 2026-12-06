import type { Lesson } from "@software-learning/shared";
import { code } from "./code.ts";

/* ------------------------------------------------------------------ */
/* Generics, part 2                                                    */
/* ------------------------------------------------------------------ */

export const genericTypes: Lesson = {
  slug: "generic-types",
  title: "Generic types, interfaces, and defaults",
  eyebrow: "Generics",
  durationMinutes: 20,
  xp: 160,
  status: "available",
  summary:
    "Generics aren't only for functions. Build reusable shapes like ApiResult<T> and Paginated<T>, give type parameters defaults, and write a generic class.",
  blocks: [
    {
      id: "generic-aliases",
      kind: "code",
      title: "Type aliases and interfaces can take parameters",
      body:
        "Any shape that wraps \"some other type\" is a candidate: API envelopes, paginated lists, form state. You write the wrapper once, and each use fills in T.",
      code: code`
interface Paginated<T> {
  items: T[];
  page: number;
  totalPages: number;
}

type LessonPage = Paginated<Lesson>; // items: Lesson[]
`
    },
    {
      id: "defaults",
      kind: "code",
      title: "Defaults for type parameters",
      body:
        "`E = string` means callers can leave E out. Defaults work like default function arguments: they make the common case short and still let you override it.",
      code: code`
type ApiResult<T, E = string> =
  | { ok: true; data: T }
  | { ok: false; error: E };

const a: ApiResult<number> = { ok: false, error: "nope" };      // E = string
const b: ApiResult<number, { code: 404 }> = { ok: false, error: { code: 404 } };
`
    },
    {
      id: "generic-class",
      kind: "code",
      title: "Generic classes",
      body:
        "A class can take type parameters too. Every method then shares them. NestJS repositories and caches are often written this way.",
      code: code`
class MemoryCache<K, V> {
  private entries = new Map<K, V>();
  get(key: K): V | undefined { return this.entries.get(key); }
  set(key: K, value: V): void { this.entries.set(key, value); }
}

const cache = new MemoryCache<string, Lesson>();
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "These shapes are hard-coded to lessons and strings. Make them generic so the same types work for any data, and give the error type a default.",
      interactive: {
        kind: "type-challenge",
        goal: "Make ApiResult and Paginated generic (with E defaulting to string), then type unwrap and mapPage generically.",
        prelude: code`
interface Lesson {
  slug: string;
  xp: number;
}
`,
        starter: code`
type ApiResult = { ok: true; data: Lesson } | { ok: false; error: string };

interface Paginated {
  items: Lesson[];
  page: number;
  totalPages: number;
}

// Return the data, or throw the error as an Error.
function unwrap(result: ApiResult): Lesson {
  if (result.ok) {
    return result.data;
  }
  throw new Error(String(result.error));
}

// Transform every item but keep the page info.
function mapPage(page: Paginated, transform: (item: Lesson) => string): Paginated {
  return { ...page, items: page.items.map(transform) };
}
`,
        checks: code`
type _1 = Expect<Equal<ApiResult<number>, { ok: true; data: number } | { ok: false; error: string }>>;
type _2 = Expect<Equal<ApiResult<number, 404>, { ok: true; data: number } | { ok: false; error: 404 }>>;
type _3 = Expect<Equal<Paginated<string>["items"], string[]>>;

const _count: number = unwrap({ ok: true, data: 3 } as ApiResult<number>);
const _slugs: Paginated<string> = mapPage({ items: [{ slug: "loops", xp: 1 }], page: 1, totalPages: 1 }, (lesson) => lesson.slug);
`,
        hints: [
          "`type ApiResult<T, E = string> = ...` and `interface Paginated<T> { items: T[]; ... }`.",
          "unwrap needs both type parameters: `function unwrap<T, E>(result: ApiResult<T, E>): T`.",
          "mapPage changes the item type, so it needs two: `<T, U>(page: Paginated<T>, transform: (item: T) => U): Paginated<U>`."
        ],
        solution: code`
type ApiResult<T, E = string> = { ok: true; data: T } | { ok: false; error: E };

interface Paginated<T> {
  items: T[];
  page: number;
  totalPages: number;
}

function unwrap<T, E>(result: ApiResult<T, E>): T {
  if (result.ok) {
    return result.data;
  }
  throw new Error(String(result.error));
}

function mapPage<T, U>(page: Paginated<T>, transform: (item: T) => U): Paginated<U> {
  return { ...page, items: page.items.map(transform) };
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What does the `= string` do in `type ApiResult<T, E = string>`?",
      choices: [
        "Forces E to always be string",
        "Makes E default to string when the caller leaves it out",
        "Converts E to a string at runtime",
        "Nothing; it's a comment"
      ],
      answer: "Makes E default to string when the caller leaves it out",
      explanation: "Type parameter defaults work like default arguments, and callers can still pass their own."
    },
    {
      id: "q2",
      prompt: "Why does `mapPage` need two type parameters?",
      choices: [
        "It doesn't, one is enough",
        "Because the items go in as one type (T) and come out as another (U)",
        "Classes require two",
        "To make it faster"
      ],
      answer: "Because the items go in as one type (T) and come out as another (U)",
      explanation: "Every independent type that can vary needs its own parameter."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Advanced types                                                      */
/* ------------------------------------------------------------------ */

export const mappedAndConditional: Lesson = {
  slug: "mapped-and-conditional-types",
  title: "Mapped, conditional, and template literal types",
  eyebrow: "Advanced types",
  durationMinutes: 30,
  xp: 200,
  status: "available",
  summary:
    "The machinery behind Partial, ReturnType, and typed routes. Loop over keys, branch on types, pull types apart with infer, and parse strings at the type level.",
  blocks: [
    {
      id: "mapped",
      kind: "code",
      title: "Mapped types loop over keys",
      body:
        "`{ [K in keyof T]: ... }` builds a new object type with one property per key of T. Modifiers like `?` and `readonly` can be added (or removed with `-`). This is exactly how `Partial` and `Readonly` are defined.",
      code: code`
type MyPartial<T> = { [K in keyof T]?: T[K] };
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type Nullable<T> = { [K in keyof T]: T[K] | null };
`
    },
    {
      id: "remap",
      kind: "code",
      title: "Key remapping with as and template literals",
      body:
        "Inside a mapped type, `as` renames each key. Template literal types build the new name from the old one. `Capitalize`, `Uppercase`, and friends are built in.",
      code: code`
type Getters<T> = {
  [K in keyof T & string as \`get\${Capitalize<K>}\`]: () => T[K];
};

type LessonGetters = Getters<{ title: string; xp: number }>;
// { getTitle: () => string; getXp: () => number }
`
    },
    {
      id: "conditional",
      kind: "code",
      title: "Conditional types branch, infer extracts",
      body:
        "`A extends B ? X : Y` picks a type based on a check. Inside the check, `infer R` captures part of the type so you can use it in the result. `ReturnType` and `Awaited` are written like this. When T is a union, the condition is applied to each member separately (distribution).",
      code: code`
type ElementType<T> = T extends (infer E)[] ? E : never;
type Unwrap<T> = T extends Promise<infer V> ? V : T;

type A = ElementType<string[]>;      // string
type B = Unwrap<Promise<number>>;    // number
type C = ElementType<string[] | number[]>; // string | number (distributes)
`
    },
    {
      id: "parse-strings",
      kind: "code",
      title: "Parsing strings at the type level",
      body:
        "Template literal types can also match strings, with `infer` capturing the pieces. A recursive conditional type can walk a route like `/lessons/:slug/:step` and collect its parameter names. Next.js uses the same trick to type `params` from your folder names.",
      code: code`
type RouteParams<Path extends string> =
  Path extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | RouteParams<Rest>
    : Path extends \`\${string}:\${infer Param}\`
      ? Param
      : never;

type P = RouteParams<"/lessons/:slug/steps/:step">; // "slug" | "step"
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Write four type-level utilities. Each one is a placeholder `never` right now, and the checks pin down exactly what each should produce.",
      interactive: {
        kind: "type-challenge",
        goal: "Implement Nullable, Getters, ElementType, and RouteParams so every check passes.",
        starter: code`
// Every property may also be null.
type Nullable<T> = never;

// { title: string } becomes { getTitle: () => string }
type Getters<T> = never;

// string[] becomes string. Non-arrays become never.
type ElementType<T> = never;

// "/lessons/:slug/steps/:step" becomes "slug" | "step"
type RouteParams<Path extends string> = never;
`,
        checks: code`
interface Lesson { title: string; xp: number }

type _1 = Expect<Equal<Nullable<Lesson>, { title: string | null; xp: number | null }>>;
type _2 = Expect<Equal<Getters<Lesson>, { getTitle: () => string; getXp: () => number }>>;
type _3 = Expect<Equal<ElementType<Lesson[]>, Lesson>>;
type _4 = Expect<Equal<ElementType<string>, never>>;
type _5 = Expect<Equal<RouteParams<"/lessons/:slug">, "slug">>;
type _6 = Expect<Equal<RouteParams<"/tracks/:track/lessons/:lesson">, "track" | "lesson">>;
type _7 = Expect<Equal<RouteParams<"/about">, never>>;
`,
        hints: [
          "Nullable is a mapped type: `{ [K in keyof T]: T[K] | null }`.",
          "Getters needs key remapping. `keyof T & string` keeps only string keys so `Capitalize<K>` works.",
          "ElementType: `T extends (infer E)[] ? E : never`.",
          "RouteParams is recursive: match `${string}:${infer Param}/${infer Rest}` first, then the last segment `${string}:${infer Param}`."
        ],
        solution: code`
type Nullable<T> = { [K in keyof T]: T[K] | null };

type Getters<T> = {
  [K in keyof T & string as \`get\${Capitalize<K>}\`]: () => T[K];
};

type ElementType<T> = T extends (infer E)[] ? E : never;

type RouteParams<Path extends string> =
  Path extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | RouteParams<Rest>
    : Path extends \`\${string}:\${infer Param}\`
      ? Param
      : never;
`
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What does `{ [K in keyof T]?: T[K] }` produce?",
      choices: ["Readonly<T>", "Partial<T>", "Required<T>", "keyof T"],
      answer: "Partial<T>",
      explanation: "It copies every key of T and marks it optional. That's the definition of Partial."
    },
    {
      id: "q2",
      prompt: "In `T extends Promise<infer V> ? V : T`, what is `infer V` for?",
      choices: [
        "It declares a runtime variable",
        "It captures the type inside the Promise so the true branch can use it",
        "It makes V optional",
        "It's required syntax for every conditional type"
      ],
      answer: "It captures the type inside the Promise so the true branch can use it",
      explanation: "`infer` introduces a type variable that the compiler fills in while matching the pattern."
    },
    {
      id: "q3",
      prompt: "What is `ElementType<string[] | number[]>` with `T extends (infer E)[] ? E : never`?",
      choices: ["never", "string[] | number[]", "string | number", "unknown"],
      answer: "string | number",
      explanation: "Conditional types distribute over unions: each member is checked separately and the results are joined."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Async TypeScript                                                    */
/* ------------------------------------------------------------------ */

export const typingAsync: Lesson = {
  slug: "typing-async-code",
  title: "Typing promises and async code",
  eyebrow: "Async",
  durationMinutes: 22,
  xp: 170,
  status: "available",
  summary:
    "Promise<T>, async return types, Awaited, typed Promise.all tuples, and catch blocks where the error is unknown. Async code shows up constantly in both Next.js and NestJS.",
  blocks: [
    {
      id: "promise-t",
      kind: "code",
      title: "An async function always returns Promise<T>",
      body:
        "Whatever you `return` inside an async function gets wrapped in a Promise. Annotate the return type as `Promise<T>`, and callers get T after `await`.",
      code: code`
async function getLesson(slug: string): Promise<Lesson> {
  const response = await fetchJson(\`/lessons/\${slug}\`);
  return parseLesson(response);
}

const lesson = await getLesson("loops"); // Lesson
`
    },
    {
      id: "all",
      kind: "code",
      title: "Promise.all keeps a typed tuple",
      body:
        "Awaiting independent requests one by one creates a waterfall. `Promise.all` runs them together, and TypeScript types the result as a tuple, with each position keeping its own type.",
      code: code`
// Slow: the second request waits for the first.
const lessons = await getLessons();
const user = await getUser(id);

// Fast: both run at once. Typed [Lesson[], User].
const [lessons2, user2] = await Promise.all([getLessons(), getUser(id)]);
`
    },
    {
      id: "catch-unknown",
      kind: "code",
      title: "Errors are unknown",
      body:
        "Under strict mode a `catch` variable is `unknown`, because anything can be thrown: an Error, a string, an object. Narrow it before reading `.message`.",
      code: code`
try {
  await saveProgress();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
}
`
    },
    {
      id: "awaited",
      kind: "concept",
      title: "Awaited<T> and ReturnType",
      body:
        "`Awaited<ReturnType<typeof getLesson>>` is the type you get after awaiting a function's result. It's useful when you want a function's result type without writing it out again."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This loader has an untyped return, reads `.message` from an unknown error, and awaits one request after another. Type it properly and run the two requests in parallel.",
      interactive: {
        kind: "type-challenge",
        goal: "Type loadDashboard as Promise<Dashboard>, run the requests with Promise.all, and handle the unknown error safely.",
        prelude: code`
interface Lesson { slug: string; xp: number }
interface User { id: string; name: string }
interface Dashboard { user: User; lessons: Lesson[]; totalXp: number }

declare function getUser(id: string): Promise<User>;
declare function getLessons(): Promise<Lesson[]>;
`,
        starter: code`
async function loadDashboard(userId: string) {
  const user = await getUser(userId);
  const lessons = await getLessons();
  const totalXp = lessons.reduce((sum, lesson) => sum + lesson.xp, 0);
  return { user, lessons, totalXp: String(totalXp) };
}

async function dashboardOrMessage(userId: string): Promise<Dashboard | string> {
  try {
    return await loadDashboard(userId);
  } catch (error) {
    return error.message;
  }
}
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<typeof loadDashboard>, Promise<Dashboard>>>;
type _2 = Expect<Equal<Awaited<ReturnType<typeof dashboardOrMessage>>, Dashboard | string>>;
`,
        hints: [
          "Annotate `loadDashboard(userId: string): Promise<Dashboard>`. Then the compiler will point at the String() call.",
          "`const [user, lessons] = await Promise.all([getUser(userId), getLessons()]);`",
          "In the catch: `error instanceof Error ? error.message : String(error)`."
        ],
        solution: code`
async function loadDashboard(userId: string): Promise<Dashboard> {
  const [user, lessons] = await Promise.all([getUser(userId), getLessons()]);
  const totalXp = lessons.reduce((sum, lesson) => sum + lesson.xp, 0);
  return { user, lessons, totalXp };
}

async function dashboardOrMessage(userId: string): Promise<Dashboard | string> {
  try {
    return await loadDashboard(userId);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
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
      prompt: "What does `async function f(): Promise<number>` give a caller who writes `await f()`?",
      choices: ["Promise<number>", "number", "unknown", "void"],
      answer: "number",
      explanation: "`await` unwraps the promise, leaving T."
    },
    {
      id: "q2",
      prompt: "What is the type of `error` in `catch (error)` under strict mode?",
      choices: ["Error", "any", "unknown", "string"],
      answer: "unknown",
      explanation: "Anything can be thrown, so strict mode (`useUnknownInCatchVariables`) makes it unknown."
    },
    {
      id: "q3",
      prompt: "Why prefer `Promise.all([a(), b()])` over awaiting a() then b()?",
      choices: [
        "It's required by TypeScript",
        "Independent requests run in parallel instead of in a waterfall",
        "It catches more errors",
        "It changes the return types to any"
      ],
      answer: "Independent requests run in parallel instead of in a waterfall",
      explanation: "Both promises start immediately. Total time is the slowest request, not the sum."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Modules, tsconfig, and declaration files                            */
/* ------------------------------------------------------------------ */

export const modulesAndTsconfig: Lesson = {
  slug: "modules-tsconfig-and-declarations",
  title: "Modules, tsconfig, and declaration files",
  eyebrow: "Project setup",
  durationMinutes: 24,
  xp: 170,
  status: "available",
  summary:
    "How files share types, the strict flags worth turning on, path aliases, and writing declarations for JavaScript that ships without types.",
  blocks: [
    {
      id: "modules",
      kind: "code",
      title: "import, export, and import type",
      body:
        "Any file with a top-level import or export is a module, with its own scope. `import type` brings in a type only. It's erased at build time, so it can never pull runtime code into a bundle (which matters for Next.js client components).",
      code: code`
// packages/shared/src/index.ts
export interface Lesson { slug: string; xp: number }
export function toLessonId(track: string, slug: string) { return \`\${track}:\${slug}\`; }

// apps/web/src/lib/progress.ts
import type { Lesson } from "@software-learning/shared";
import { toLessonId } from "@software-learning/shared";
`
    },
    {
      id: "tsconfig",
      kind: "concept",
      title: "The flags that matter",
      body:
        "`strict` turns on the core safety checks (no implicit any, strict null checks, and others). `noUncheckedIndexedAccess` makes `array[i]` and `record[key]` include `undefined`, which catches a whole class of crashes. `exactOptionalPropertyTypes` separates \"missing\" from \"set to undefined\". `paths` defines import aliases. This repo's tsconfig.base.json maps `@software-learning/*` to the workspace packages."
    },
    {
      id: "declarations",
      kind: "code",
      title: "Declaration files describe JavaScript",
      body:
        "A `.d.ts` file has types and no code. `declare` tells the compiler that something exists at runtime without implementing it. Use it for untyped packages (`declare module \"x\"`), globals injected by a bundler, or extending existing types.",
      code: code`
// types/slugify.d.ts
declare module "tiny-slugify" {
  export default function slugify(input: string, options?: { lower?: boolean }): string;
}

// types/globals.d.ts
declare const APP_VERSION: string;
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This challenge runs with `noUncheckedIndexedAccess` on, so every index lookup may be undefined. It also uses a JavaScript helper and a global that have no types yet. Declare them, then handle the possibly missing values.",
      interactive: {
        kind: "type-challenge",
        goal: "Declare slugify and APP_VERSION, then make the lookups safe under noUncheckedIndexedAccess.",
        prelude: code`
// Provided at runtime by plain JavaScript (no types):
//   slugify("Hello World", { lower: true })  returns "hello-world"
//   APP_VERSION                              a string injected at build time
`,
        starter: code`
const scores: Record<string, number> = { loops: 92, generics: 81 };
const topics = ["types", "loops", "generics"];

function scoreFor(slug: string): number {
  return scores[slug];
}

function firstTopic(): string {
  return topics[0];
}

const url = "/lessons/" + slugify("Generic Functions", { lower: true });
const footer = "v" + APP_VERSION;
`,
        checks: code`
type _1 = Expect<Equal<ReturnType<typeof slugify>, string>>;
type _2 = Expect<Equal<typeof APP_VERSION, string>>;
type _3 = Expect<Equal<ReturnType<typeof scoreFor>, number>>;

// @ts-expect-error: slugify only accepts strings
slugify(42);
`,
        hints: [
          "`declare function slugify(input: string, options?: { lower?: boolean }): string;` describes a function without implementing it.",
          "`declare const APP_VERSION: string;`",
          "With noUncheckedIndexedAccess, `scores[slug]` is `number | undefined`. Fall back with `?? 0`, and for topics use `?? \"\"` or throw."
        ],
        solution: code`
declare function slugify(input: string, options?: { lower?: boolean }): string;
declare const APP_VERSION: string;

const scores: Record<string, number> = { loops: 92, generics: 81 };
const topics = ["types", "loops", "generics"];

function scoreFor(slug: string): number {
  return scores[slug] ?? 0;
}

function firstTopic(): string {
  const topic = topics[0];
  if (topic === undefined) {
    throw new Error("No topics yet");
  }
  return topic;
}

const url = "/lessons/" + slugify("Generic Functions", { lower: true });
const footer = "v" + APP_VERSION;
`,
        compilerOptions: { noUncheckedIndexedAccess: true }
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What does `import type { Lesson } from \"...\"` guarantee?",
      choices: [
        "The import is erased at build time and never loads runtime code",
        "Lesson becomes a class",
        "The module is loaded twice",
        "Nothing different from a normal import"
      ],
      answer: "The import is erased at build time and never loads runtime code",
      explanation: "Type-only imports exist only for the checker."
    },
    {
      id: "q2",
      prompt: "With `noUncheckedIndexedAccess`, what is the type of `names[0]` when `names: string[]`?",
      choices: ["string", "string | undefined", "never", "unknown"],
      answer: "string | undefined",
      explanation: "The array might be empty, so the flag makes you handle undefined."
    },
    {
      id: "q3",
      prompt: "What does `declare const APP_VERSION: string;` do?",
      choices: [
        "Creates the variable with an empty string",
        "Tells the compiler the value exists at runtime without emitting any code",
        "Reads it from .env",
        "Exports it"
      ],
      answer: "Tells the compiler the value exists at runtime without emitting any code",
      explanation: "`declare` describes something that someone else provides."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Final                                                               */
/* ------------------------------------------------------------------ */

export const typescriptFinal: Lesson = {
  slug: "typed-api-client",
  title: "Final: a fully typed API client",
  eyebrow: "Final test",
  durationMinutes: 45,
  xp: 300,
  status: "available",
  summary:
    "Pull the whole track together. Build an API client where the route string alone decides the params, the body, and the response type, then pass the final quiz.",
  blocks: [
    {
      id: "brief",
      kind: "intro",
      title: "The brief",
      body:
        "A typed client means `api(\"GET /lessons/:slug\", { params: { slug } })` returns `Promise<Lesson>`. Leaving out `params`, sending the wrong body, or calling a route that doesn't exist should all be compile errors. You'll need generics, keyof, indexed access, conditional types, infer, and template literal types, so this is the whole track in one function."
    },
    {
      id: "plan",
      kind: "concept",
      title: "A plan",
      body:
        "1) A `Routes` interface maps each route string to its body and response. 2) `RouteParams<R>` pulls `:names` out of the path. 3) An `Options<R>` type requires `params` only when there are names, and `body` only when the route has one. 4) Rest-parameter tuples make the options argument optional when Options has no required keys. 5) The implementation fills in the path and sends the request. At that boundary one cast is acceptable, because the server's response is outside what the compiler can see."
    },
    {
      id: "tuple-trick",
      kind: "code",
      title: "Optional-or-required arguments",
      body:
        "A conditional rest tuple makes an argument required or optional depending on another type, and the caller just sees a normal signature.",
      code: code`
type Args<O> = {} extends O ? [options?: O] : [options: O];

function call<O>(...[options]: Args<O>) { /* ... */ }
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Final challenge",
      body:
        "`api` currently accepts any string and returns unknown. Make every check below compile. This one is meant to be hard: use the hints, and compare your answer with the solution when you're done.",
      interactive: {
        kind: "type-challenge",
        goal: "Type api() so the route alone decides params, body, and response type.",
        prelude: code`
interface Lesson { slug: string; title: string; xp: number }
interface ProgressInput { lessonId: string; score: number }
interface ProgressRecord extends ProgressInput { id: string; earnedXp: number }

interface Routes {
  "GET /lessons": { response: Lesson[] };
  "GET /lessons/:slug": { response: Lesson };
  "POST /progress": { body: ProgressInput; response: ProgressRecord };
}

// Sends the HTTP request. Returns whatever JSON the server sent.
declare function send(method: string, path: string, body?: unknown): Promise<unknown>;
`,
        starter: code`
async function api(
  route: string,
  options: { params?: Record<string, string>; body?: unknown } = {},
): Promise<unknown> {
  const [method = "GET", template = "/"] = route.split(" ");
  let path = template;
  for (const [name, value] of Object.entries(options.params ?? {})) {
    path = path.replace(":" + name, encodeURIComponent(value));
  }
  return send(method, path, options.body);
}
`,
        checks: code`
async function _usage() {
  const lessons = await api("GET /lessons");
  const one = await api("GET /lessons/:slug", { params: { slug: "loops" } });
  const saved = await api("POST /progress", { body: { lessonId: "typescript:generics", score: 3 } });

  type _1 = Expect<Equal<typeof lessons, Lesson[]>>;
  type _2 = Expect<Equal<typeof one, Lesson>>;
  type _3 = Expect<Equal<typeof saved, ProgressRecord>>;

  // @ts-expect-error: :slug needs params
  await api("GET /lessons/:slug");
  // @ts-expect-error: wrong param name
  await api("GET /lessons/:slug", { params: { id: "loops" } });
  // @ts-expect-error: body has the wrong shape
  await api("POST /progress", { body: { lessonId: 1 } });
  // @ts-expect-error: not a route
  await api("DELETE /everything");
}
`,
        hints: [
          "Make it generic over the route: `async function api<R extends keyof Routes>(route: R, ...): Promise<Routes[R][\"response\"]>`.",
          "Reuse RouteParams from the advanced types lesson, then build `Options<R>` from two parts joined with `&`: `[RouteParams<R>] extends [never] ? {} : { params: Record<RouteParams<R>, string> }` and `Routes[R] extends { body: infer B } ? { body: B } : {}`.",
          "Use the rest-tuple trick so options is optional only when `{} extends Options<R>`.",
          "Inside, widen once: `const opts: { params?: Record<string, string>; body?: unknown } = options ?? {};`. Then cast the send() result to the response type."
        ],
        solution: code`
type RouteParams<Path extends string> =
  Path extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | RouteParams<Rest>
    : Path extends \`\${string}:\${infer Param}\`
      ? Param
      : never;

type Options<R extends keyof Routes> =
  ([RouteParams<R>] extends [never] ? {} : { params: Record<RouteParams<R>, string> }) &
  (Routes[R] extends { body: infer B } ? { body: B } : {});

type Args<R extends keyof Routes> = {} extends Options<R> ? [options?: Options<R>] : [options: Options<R>];

async function api<R extends keyof Routes>(route: R, ...[options]: Args<R>): Promise<Routes[R]["response"]> {
  const opts: { params?: Record<string, string>; body?: unknown } = options ?? {};
  const [method = "GET", template = "/"] = route.split(" ");
  let path = template;
  for (const [name, value] of Object.entries(opts.params ?? {})) {
    path = path.replace(":" + name, encodeURIComponent(value));
  }
  // The one cast: the compiler can't see what the server sends back.
  return (await send(method, path, opts.body)) as Routes[R]["response"];
}
`
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Which is the safest type for JSON you just parsed from a network response?",
      choices: ["any", "unknown", "object", "Record<string, any>"],
      answer: "unknown",
      explanation: "Start at unknown and narrow (or validate) before use."
    },
    {
      id: "q2",
      prompt: "`type T = keyof { a: 1; b: 2 }` is…",
      choices: ["\"a\" | \"b\"", "1 | 2", "string", "{ a: 1; b: 2 }"],
      answer: "\"a\" | \"b\"",
      explanation: "keyof gives the union of property names."
    },
    {
      id: "q3",
      prompt: "In a switch over a discriminated union, how do you make the compiler flag a forgotten case?",
      choices: [
        "Add a default that returns null",
        "Pass the leftover value to a function that only accepts never",
        "Use any in the default",
        "You can't"
      ],
      answer: "Pass the leftover value to a function that only accepts never",
      explanation: "If a case is missing, the leftover isn't never and the call stops compiling."
    },
    {
      id: "q4",
      prompt: "What is `Awaited<ReturnType<() => Promise<string[]>>>`?",
      choices: ["Promise<string[]>", "string[]", "string", "unknown"],
      answer: "string[]",
      explanation: "ReturnType gives Promise<string[]>, and Awaited unwraps it."
    },
    {
      id: "q5",
      prompt: "Which flag makes `arr[0]` include undefined?",
      choices: ["strict", "noImplicitAny", "noUncheckedIndexedAccess", "isolatedModules"],
      answer: "noUncheckedIndexedAccess",
      explanation: "Even `strict` doesn't include it. Turn it on separately."
    },
    {
      id: "q6",
      prompt: "What does `constructor(private readonly repo: Repo) {}` declare?",
      choices: [
        "Nothing until assigned",
        "A private readonly field assigned from the argument",
        "A static property",
        "A getter"
      ],
      answer: "A private readonly field assigned from the argument",
      explanation: "That's a parameter property, the pattern NestJS uses for injection."
    }
  ]
};
