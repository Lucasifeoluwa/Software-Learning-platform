import type { LearningModule, Lesson } from "@software-learning/shared";
import {
  genericTypes,
  mappedAndConditional,
  modulesAndTsconfig,
  typescriptFinal,
  typingAsync,
} from "./typescript-advanced-lessons.ts";

/*
 * TypeScript lessons past the foundations. Every lesson ends in a
 * "type-challenge" block: real code the learner must make compile under
 * strict mode. `pnpm --filter @software-learning/learning-content
 * verify:challenges` proves each starter fails and each solution passes.
 */

/* ------------------------------------------------------------------ */
/* Narrowing                                                           */
/* ------------------------------------------------------------------ */

const unionsAndNarrowing: Lesson = {
  slug: "unions-and-narrowing",
  title: "Unions and narrowing",
  eyebrow: "Narrowing",
  durationMinutes: 20,
  xp: 140,
  status: "available",
  summary:
    "Describe values that can be one of several types, then prove to the compiler which one you have before you use it.",
  blocks: [
    {
      id: "unions",
      kind: "intro",
      title: "A union says \"one of these\"",
      body:
        "`string | number` means the value is a string or a number. You don't know which yet. TypeScript only lets you do things that are safe for every member of the union until you check.",
      code:
        "type Status = \"available\" | \"locked\" | \"complete\"; // literal union\n\nfunction label(id: string | number) {\n  // id.toUpperCase(); // error: numbers don't have toUpperCase\n  return String(id);\n}"
    },
    {
      id: "typeof-in",
      kind: "code",
      title: "Narrow with typeof, in, and Array.isArray",
      body:
        "A runtime check inside an if (or a ternary, or an early return) narrows the type in that branch. The compiler follows your control flow.",
      code:
        "function formatXp(xp: number | string) {\n  if (typeof xp === \"string\") {\n    return xp.trim();        // xp: string here\n  }\n  return xp.toFixed(0);      // xp: number here\n}\n\ntype Video = { url: string };\ntype Article = { body: string };\n\nfunction preview(item: Video | Article) {\n  return \"url\" in item ? item.url : item.body.slice(0, 80);\n}"
    },
    {
      id: "unknown",
      kind: "concept",
      title: "unknown is the safe version of any",
      body:
        "`any` switches type checking off. `unknown` means \"I don't know yet\". You can store anything in it, but you can't use it until you narrow it. Data from JSON, fetch, or localStorage should start as `unknown`."
    },
    {
      id: "type-guards",
      kind: "code",
      title: "Write your own type guard",
      body:
        "When a check is too complex for an inline if, move it into a function whose return type is a type predicate: `value is Lesson`. Callers get narrowing for free.",
      code:
        "interface Lesson { slug: string; xp: number }\n\nfunction isLesson(value: unknown): value is Lesson {\n  return typeof value === \"object\" && value !== null && \"slug\" in value && \"xp\" in value;\n}\n\nconst data: unknown = JSON.parse(raw);\nif (isLesson(data)) {\n  data.slug; // Lesson\n}"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Two functions trust their input too much. Narrow the union in `formatXp`, and turn `isLesson` into a real type guard so `lessonXp` can read `.xp`. Casting with `as` is switched off, so you have to prove the types.",
      interactive: {
        kind: "type-challenge",
        goal: "Fix both functions so the file compiles with zero errors, without `any`, `as`, or `!`.",
        prelude: "interface Lesson {\n  slug: string;\n  xp: number;\n}",
        starter:
          "// XP can arrive as a number (120) or as a string (\"120\").\nfunction formatXp(value: number | string): string {\n  return value.toFixed(0) + \" XP\";\n}\n\n// Data from an API is `unknown` until you prove its shape.\nfunction isLesson(value: unknown): boolean {\n  return typeof value === \"object\" && value !== null && \"slug\" in value && \"xp\" in value;\n}\n\nfunction lessonXp(payload: unknown): number {\n  if (isLesson(payload)) {\n    return payload.xp;\n  }\n  return 0;\n}\n",
        checks:
          "type _1 = Expect<Equal<Parameters<typeof formatXp>[0], number | string>>;\ntype _2 = Expect<Equal<ReturnType<typeof formatXp>, string>>;\n\nconst _payload: unknown = { slug: \"loops\", xp: 120 };\nif (isLesson(_payload)) {\n  const _xp: number = _payload.xp;\n}",
        hints: [
          "`typeof value === \"string\"` narrows the union. Convert strings with `Number(value)` before calling `toFixed`.",
          "A boolean return type tells callers nothing. Change `isLesson`'s return type to the predicate `value is Lesson`."
        ],
        solution:
          "function formatXp(value: number | string): string {\n  const amount = typeof value === \"string\" ? Number(value) : value;\n  return amount.toFixed(0) + \" XP\";\n}\n\nfunction isLesson(value: unknown): value is Lesson {\n  return typeof value === \"object\" && value !== null && \"slug\" in value && \"xp\" in value;\n}\n\nfunction lessonXp(payload: unknown): number {\n  if (isLesson(payload)) {\n    return payload.xp;\n  }\n  return 0;\n}",
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Inside `if (typeof x === \"string\") { ... }`, where `x: string | number`, what is the type of x?",
      choices: ["string | number", "string", "number", "unknown"],
      answer: "string",
      explanation: "The typeof check narrows the union, so only `string` is left in that branch."
    },
    {
      id: "q2",
      prompt: "What is the key difference between `unknown` and `any`?",
      choices: [
        "There is none",
        "`unknown` must be narrowed before use; `any` skips checking entirely",
        "`any` is safer",
        "`unknown` only works with strings"
      ],
      answer: "`unknown` must be narrowed before use; `any` skips checking entirely",
      explanation: "`unknown` keeps the checker on. You have to prove the type before using the value."
    },
    {
      id: "q3",
      prompt: "What does the return type `value is Lesson` do?",
      choices: [
        "Converts value into a Lesson at runtime",
        "Narrows value to Lesson wherever the function returns true",
        "Throws if value isn't a Lesson",
        "Nothing, it's a comment"
      ],
      answer: "Narrows value to Lesson wherever the function returns true",
      explanation: "A type predicate tells the compiler what a `true` result proves about the argument."
    }
  ]
};

const discriminatedUnions: Lesson = {
  slug: "discriminated-unions",
  title: "Discriminated unions",
  eyebrow: "Narrowing",
  durationMinutes: 20,
  xp: 150,
  status: "available",
  summary:
    "Use a shared literal field to model states that can't be mixed up, and have the compiler point out every case you forgot to handle.",
  blocks: [
    {
      id: "problem",
      kind: "intro",
      title: "Optional fields let impossible states in",
      body:
        "`{ status: string; data?: T; error?: string }` allows `status: \"success\"` with no data, or data and an error together. Every reader has to defend against states that should never exist."
    },
    {
      id: "pattern",
      kind: "code",
      title: "One literal field tells the variants apart",
      body:
        "Give each variant the same property with a different literal value. Checking that property narrows to exactly one variant, along with the fields that belong to it.",
      code:
        "type RequestState<T> =\n  | { status: \"loading\" }\n  | { status: \"success\"; data: T }\n  | { status: \"error\"; message: string };\n\nfunction render(state: RequestState<string[]>) {\n  if (state.status === \"success\") {\n    return state.data.join(\", \"); // data exists here, guaranteed\n  }\n}"
    },
    {
      id: "exhaustive",
      kind: "code",
      title: "Exhaustive checks with never",
      body:
        "After every case has been handled, the leftover type is `never`. If you pass it to a function that only accepts `never`, adding a new variant later becomes a compile error in every switch that forgot it.",
      code:
        "function assertNever(value: never): never {\n  throw new Error(`Unhandled: ${JSON.stringify(value)}`);\n}\n\nswitch (state.status) {\n  case \"loading\": return \"…\";\n  case \"success\": return state.data.length;\n  case \"error\":   return state.message;\n  default:        return assertNever(state);\n}"
    },
    {
      id: "in-this-repo",
      kind: "concept",
      title: "You've already seen this",
      body:
        "This platform's lesson blocks use the same idea: `interactive.kind` is `\"loop-runner\"` or `\"type-challenge\"`, and the renderer checks `kind` before reading the fields that belong to each one."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "The `RequestState` type is a bag of optional fields, so the switch can't trust anything. Rewrite it as a discriminated union. Once the variants are modelled properly, the switch and the `assertNever` call will compile without any changes.",
      interactive: {
        kind: "type-challenge",
        goal: "Model RequestState as a discriminated union on `status`. The function body shouldn't need to change.",
        starter:
          "// Three states:\n//   \"loading\": no extra data\n//   \"success\": data: string[]\n//   \"error\":   message: string\ntype RequestState = {\n  status: string;\n  data?: string[];\n  message?: string;\n};\n\nfunction describe(state: RequestState): string {\n  switch (state.status) {\n    case \"loading\":\n      return \"Loading…\";\n    case \"success\":\n      return `${state.data.length} lessons`;\n    case \"error\":\n      return `Failed: ${state.message.toUpperCase()}`;\n    default:\n      return assertNever(state);\n  }\n}\n\nfunction assertNever(value: never): never {\n  throw new Error(`Unhandled state: ${JSON.stringify(value)}`);\n}\n",
        checks:
          "type _1 = Expect<Equal<RequestState[\"status\"], \"loading\" | \"success\" | \"error\">>;\ntype _2 = Expect<Equal<Extract<RequestState, { status: \"loading\" }>, { status: \"loading\" }>>;\ntype _3 = Expect<Equal<Extract<RequestState, { status: \"success\" }>, { status: \"success\"; data: string[] }>>;\ntype _4 = Expect<Equal<Extract<RequestState, { status: \"error\" }>, { status: \"error\"; message: string }>>;",
        hints: [
          "Write three object types joined with `|`, one per state.",
          "Each variant's `status` must be a literal such as `\"success\"`, not `string`. Only put the fields each state actually has."
        ],
        solution:
          "type RequestState =\n  | { status: \"loading\" }\n  | { status: \"success\"; data: string[] }\n  | { status: \"error\"; message: string };\n\n// describe() and assertNever() stay exactly as they were.",
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What makes a union \"discriminated\"?",
      choices: [
        "Every member has a shared property with a distinct literal type",
        "It has more than two members",
        "It uses interfaces instead of types",
        "It is exported"
      ],
      answer: "Every member has a shared property with a distinct literal type",
      explanation: "The shared literal field (often `kind`, `type`, or `status`) is what lets a check narrow to one variant."
    },
    {
      id: "q2",
      prompt: "In an exhaustive switch, what type reaches the default branch when every case has been handled?",
      choices: ["unknown", "any", "never", "undefined"],
      answer: "never",
      explanation: "Each case removes a variant. When none are left, the type is `never`."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Types from types                                                    */
/* ------------------------------------------------------------------ */

const keyofAndTypeof: Lesson = {
  slug: "keyof-and-typeof",
  title: "keyof, typeof, and as const",
  eyebrow: "Types from types",
  durationMinutes: 20,
  xp: 150,
  status: "available",
  summary:
    "Derive types from values and from other types, so there's one source of truth and the types can't drift away from the data.",
  blocks: [
    {
      id: "typeof",
      kind: "code",
      title: "typeof turns a value into a type",
      body:
        "In a type position, `typeof config` means \"the type of this value\". Write the object once and let the type follow it.",
      code:
        "const config = { retries: 3, baseUrl: \"/api\" };\ntype Config = typeof config; // { retries: number; baseUrl: string }"
    },
    {
      id: "keyof",
      kind: "code",
      title: "keyof lists the keys, T[K] reads a property type",
      body:
        "`keyof T` is the union of T's property names. Indexed access `T[\"key\"]` gets the type of one property. Together they make lookups the compiler can check.",
      code:
        "type ConfigKey = keyof Config;          // \"retries\" | \"baseUrl\"\ntype Retries = Config[\"retries\"];       // number\n\nfunction read(key: keyof Config) {\n  return config[key]; // checked, no implicit any\n}"
    },
    {
      id: "as-const",
      kind: "code",
      title: "as const keeps the literals",
      body:
        "Normally `[\"a\", \"b\"]` widens to `string[]`. With `as const` it becomes a readonly tuple of literals, and `(typeof X)[number]` turns it into a union.",
      code:
        "const ROLES = [\"learner\", \"admin\"] as const;\ntype Role = (typeof ROLES)[number]; // \"learner\" | \"admin\""
    },
    {
      id: "satisfies",
      kind: "code",
      title: "satisfies checks without widening",
      body:
        "A type annotation replaces the inferred type. `satisfies` checks the value against a type but keeps the precise inferred type, so you get validation and autocomplete together.",
      code:
        "const colors = {\n  typescript: \"#3178c6\",\n  nextjs: \"#000000\",\n} satisfies Record<string, `#${string}`>;\n\ncolors.typescript; // still known to exist"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "`TrackSlug` is hand-written as `string` and `colorFor` will take any string at all. Derive the union from the `TRACKS` array, and restrict `colorFor` to keys that really exist.",
      interactive: {
        kind: "type-challenge",
        goal: "Derive TrackSlug from TRACKS and make colorFor reject unknown tracks.",
        starter:
          "const TRACKS = [\"typescript\", \"nextjs\", \"nestjs\"];\n\n// Should be \"typescript\" | \"nextjs\" | \"nestjs\", derived from TRACKS.\ntype TrackSlug = string;\n\nconst trackColors = {\n  typescript: \"#3178c6\",\n  nextjs: \"#000000\",\n  nestjs: \"#e0234e\",\n};\n\n// Should only accept keys that exist on trackColors.\nfunction colorFor(track: string): string {\n  return trackColors[track];\n}\n",
        checks:
          "type _1 = Expect<Equal<typeof TRACKS, readonly [\"typescript\", \"nextjs\", \"nestjs\"]>>;\ntype _2 = Expect<Equal<TrackSlug, \"typescript\" | \"nextjs\" | \"nestjs\">>;\ntype _3 = Expect<Equal<Parameters<typeof colorFor>[0], keyof typeof trackColors>>;\n\n// @ts-expect-error: unknown tracks must be rejected\ncolorFor(\"rust\");",
        hints: [
          "Add `as const` to the TRACKS array so its type keeps the three literals.",
          "Indexing a tuple type with `number` gives you a union of its elements: `(typeof TRACKS)[number]`.",
          "Type the parameter as `keyof typeof trackColors`."
        ],
        solution:
          "const TRACKS = [\"typescript\", \"nextjs\", \"nestjs\"] as const;\n\ntype TrackSlug = (typeof TRACKS)[number];\n\nconst trackColors = {\n  typescript: \"#3178c6\",\n  nextjs: \"#000000\",\n  nestjs: \"#e0234e\",\n};\n\nfunction colorFor(track: keyof typeof trackColors): string {\n  return trackColors[track];\n}"
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Given `const user = { name: \"Ada\", age: 36 }`, what is `keyof typeof user`?",
      choices: ["string", "\"name\" | \"age\"", "{ name: string; age: number }", "never"],
      answer: "\"name\" | \"age\"",
      explanation: "`typeof user` gets the object type, and `keyof` gives the union of its property names."
    },
    {
      id: "q2",
      prompt: "What does `satisfies` do that a type annotation doesn't?",
      choices: [
        "It converts the value at runtime",
        "It checks the value against a type but keeps the narrower inferred type",
        "It disables excess property checks",
        "It makes the object readonly"
      ],
      answer: "It checks the value against a type but keeps the narrower inferred type",
      explanation: "An annotation replaces the inferred type. `satisfies` validates and keeps the precise type."
    }
  ]
};

const utilityTypes: Lesson = {
  slug: "utility-types",
  title: "Utility types",
  eyebrow: "Types from types",
  durationMinutes: 18,
  xp: 140,
  status: "available",
  summary:
    "Use Partial, Pick, Omit, Record, and friends to build new types from one source of truth instead of copying fields around.",
  blocks: [
    {
      id: "why",
      kind: "intro",
      title: "Don't copy-paste types",
      body:
        "When `CreateUserDto`, `PublicUser`, and `User` each list the same fields by hand, they drift apart. Utility types derive the variations from one definition, so a change happens in one place."
    },
    {
      id: "catalog",
      kind: "code",
      title: "The ones you'll use every week",
      body: "Each of these is an ordinary generic type built into TypeScript. They're written with the mapped and conditional types you'll learn later.",
      code:
        "Partial<User>               // every field optional (PATCH bodies)\nRequired<User>              // every field required\nReadonly<User>              // no reassignment\nPick<User, \"id\" | \"email\">  // keep only these keys\nOmit<User, \"passwordHash\">  // drop these keys\nRecord<string, User>        // object map: key type -> value type\nReturnType<typeof fn>       // what a function returns\nAwaited<Promise<User>>      // unwrap a promise: User"
    },
    {
      id: "compose",
      kind: "code",
      title: "Compose them",
      body: "Utility types nest. This is how NestJS DTOs and API response types are usually built.",
      code:
        "type UpdateUserDto = Partial<Pick<User, \"displayName\" | \"email\">>;\ntype UserResponse = Omit<User, \"passwordHash\">;"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Three types are lazily aliased to `User` (or `User[]`), so the code that uses them doesn't fit. Rewrite each one with utility types.",
      interactive: {
        kind: "type-challenge",
        goal: "Derive PublicUser, UpdateProfile, and UserIndex from User using utility types.",
        prelude:
          "interface User {\n  id: string;\n  email: string;\n  passwordHash: string;\n  displayName: string;\n  createdAt: Date;\n}",
        starter:
          "// What the API may send to the browser: everything except passwordHash.\ntype PublicUser = User;\n\n// A profile update: only displayName and email, and both optional.\ntype UpdateProfile = User;\n\n// Users looked up by id.\ntype UserIndex = User[];\n\nfunction toPublic(user: User): PublicUser {\n  return { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt };\n}\n\nconst patch: UpdateProfile = { displayName: \"Ada\" };\nconst index: UserIndex = {};\n",
        checks:
          "type _1 = Expect<Equal<PublicUser, Omit<User, \"passwordHash\">>>;\ntype _2 = Expect<Equal<UpdateProfile, Partial<Pick<User, \"displayName\" | \"email\">>>>;\ntype _3 = Expect<Equal<UserIndex, Record<string, User>>>;",
        hints: [
          "`Omit<User, \"passwordHash\">` drops one key.",
          "Pick the two keys first, then wrap that in `Partial<...>`.",
          "A map from string ids to users is `Record<string, User>`."
        ],
        solution:
          "type PublicUser = Omit<User, \"passwordHash\">;\ntype UpdateProfile = Partial<Pick<User, \"displayName\" | \"email\">>;\ntype UserIndex = Record<string, User>;\n\nfunction toPublic(user: User): PublicUser {\n  return { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt };\n}\n\nconst patch: UpdateProfile = { displayName: \"Ada\" };\nconst index: UserIndex = {};"
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Which type suits a PATCH request body where every field is optional?",
      choices: ["Required<User>", "Partial<User>", "Readonly<User>", "Record<User, string>"],
      answer: "Partial<User>",
      explanation: "`Partial` makes every property optional."
    },
    {
      id: "q2",
      prompt: "What's the difference between Pick and Omit?",
      choices: [
        "Pick keeps the listed keys; Omit removes them",
        "They're identical",
        "Omit only works on classes",
        "Pick makes keys optional"
      ],
      answer: "Pick keeps the listed keys; Omit removes them",
      explanation: "They are opposites. Use whichever key list is shorter."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Generics                                                            */
/* ------------------------------------------------------------------ */

const genericFunctions: Lesson = {
  slug: "generic-functions",
  title: "Generic functions and constraints",
  eyebrow: "Generics",
  durationMinutes: 24,
  xp: 170,
  status: "available",
  summary:
    "Write one function that works with many types and still gives callers back exactly the type they passed in.",
  blocks: [
    {
      id: "problem",
      kind: "intro",
      title: "unknown in, unknown out",
      body:
        "`function first(list: unknown[]): unknown` works for every list, but callers lose their types and have to narrow or cast the result. Generics keep the connection between what goes in and what comes out."
    },
    {
      id: "type-parameter",
      kind: "code",
      title: "A type parameter is a variable for a type",
      body:
        "`<T>` declares a type parameter. TypeScript infers it from the arguments at each call site, so you rarely write it out yourself.",
      code:
        "function first<T>(list: T[]): T | undefined {\n  return list[0];\n}\n\nconst n = first([1, 2, 3]);       // number | undefined\nconst s = first([\"a\", \"b\"]);     // string | undefined"
    },
    {
      id: "constraints",
      kind: "code",
      title: "Constraints: T extends something",
      body:
        "`T extends { id: string }` means \"any type, as long as it has an id\". Inside the function you can use `.id`, and callers still get their full type back.",
      code:
        "function byId<T extends { id: string }>(items: T[], id: string): T | undefined {\n  return items.find((item) => item.id === id);\n}"
    },
    {
      id: "keyof-constraint",
      kind: "code",
      title: "K extends keyof T",
      body:
        "Two type parameters can depend on each other. Here `K` has to be a real key of `T`, and the return type is exactly that property's type.",
      code:
        "function pluck<T, K extends keyof T>(item: T, key: K): T[K] {\n  return item[key];\n}\n\npluck({ xp: 120, title: \"Loops\" }, \"xp\"); // number"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "These helpers take `unknown`, `object`, and `string`, so callers lose their types and `pluck` doesn't compile. Make all three generic. The checks look at the types callers get back.",
      interactive: {
        kind: "type-challenge",
        goal: "Make first, indexById, and pluck generic so the call sites keep precise types.",
        starter:
          "// Returns the first item, or undefined for an empty list.\nfunction first(list: unknown[]): unknown {\n  return list[0];\n}\n\n// Builds a lookup table from anything that has an `id`.\nfunction indexById(items: { id: string }[]): Record<string, { id: string }> {\n  const index: Record<string, { id: string }> = {};\n  for (const item of items) {\n    index[item.id] = item;\n  }\n  return index;\n}\n\n// Reads one property. `key` must be a real key of `item`.\nfunction pluck(item: object, key: string): unknown {\n  return item[key];\n}\n\nconst lessons = [\n  { id: \"loops\", title: \"Loops\", xp: 120 },\n  { id: \"generics\", title: \"Generics\", xp: 170 },\n];\n\nconst firstLesson = first(lessons);\nconst byId = indexById(lessons);\nconst xp = pluck(lessons[0], \"xp\");\n",
        checks:
          "type LessonItem = (typeof lessons)[number];\ntype _1 = Expect<Equal<typeof firstLesson, LessonItem | undefined>>;\ntype _2 = Expect<Equal<typeof byId, Record<string, LessonItem>>>;\ntype _3 = Expect<Equal<typeof xp, number>>;\n\n// @ts-expect-error: \"nope\" is not a key of a lesson\npluck(lessons[0], \"nope\");",
        hints: [
          "`first<T>(list: T[]): T | undefined`",
          "For indexById, constrain the parameter: `<T extends { id: string }>`, then use T everywhere you wrote `{ id: string }`.",
          "pluck needs two type parameters: `<T, K extends keyof T>`, returning `T[K]`."
        ],
        solution:
          "function first<T>(list: T[]): T | undefined {\n  return list[0];\n}\n\nfunction indexById<T extends { id: string }>(items: T[]): Record<string, T> {\n  const index: Record<string, T> = {};\n  for (const item of items) {\n    index[item.id] = item;\n  }\n  return index;\n}\n\nfunction pluck<T, K extends keyof T>(item: T, key: K): T[K] {\n  return item[key];\n}\n\nconst lessons = [\n  { id: \"loops\", title: \"Loops\", xp: 120 },\n  { id: \"generics\", title: \"Generics\", xp: 170 },\n];\n\nconst firstLesson = first(lessons);\nconst byId = indexById(lessons);\nconst xp = pluck(lessons[0], \"xp\");",
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "In `function wrap<T>(value: T): T[]`, what is T when you call `wrap(\"hi\")`?",
      choices: ["unknown", "any", "string", "T"],
      answer: "string",
      explanation: "TypeScript infers T from the argument at each call site."
    },
    {
      id: "q2",
      prompt: "What does `<T extends { id: string }>` mean?",
      choices: [
        "T must be exactly `{ id: string }`",
        "T can be any type that has at least an `id: string`",
        "T inherits from a class",
        "T is optional"
      ],
      answer: "T can be any type that has at least an `id: string`",
      explanation: "A constraint sets a minimum shape. Callers keep their full, more specific type."
    },
    {
      id: "q3",
      prompt: "What is the return type of `pluck<T, K extends keyof T>(item: T, key: K)` if it returns `item[key]`?",
      choices: ["unknown", "T", "K", "T[K]"],
      answer: "T[K]",
      explanation: "Indexed access `T[K]` is the type of the property named by K."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Classes and decorators (the bridge to NestJS)                       */
/* ------------------------------------------------------------------ */

const classes: Lesson = {
  slug: "classes",
  title: "Classes, interfaces, and access modifiers",
  eyebrow: "Classes",
  durationMinutes: 22,
  xp: 160,
  status: "available",
  summary:
    "Write classes the way NestJS expects: private state, readonly dependencies injected through the constructor, and interfaces as contracts.",
  blocks: [
    {
      id: "why",
      kind: "intro",
      title: "Why classes matter for NestJS",
      body:
        "Every Nest controller, service, guard, and pipe is a class. Nest builds the instances itself and hands each one its dependencies through the constructor. Reading Nest code means reading TypeScript classes fluently."
    },
    {
      id: "modifiers",
      kind: "code",
      title: "private, protected, readonly",
      body:
        "`private` members can only be used inside the class. `protected` also allows subclasses. `readonly` can only be assigned once, in the declaration or the constructor. These are compile-time checks. For runtime privacy, JavaScript has `#field`.",
      code:
        "class Counter {\n  private count = 0;\n  readonly label: string;\n\n  constructor(label: string) {\n    this.label = label;\n  }\n\n  increment() {\n    this.count += 1;\n    return this.count;\n  }\n}"
    },
    {
      id: "parameter-properties",
      kind: "code",
      title: "Parameter properties: Nest's favourite shorthand",
      body:
        "Putting a modifier on a constructor parameter declares and assigns the field in one step. This is the line you'll see in almost every Nest service.",
      code:
        "class LessonsService {\n  constructor(private readonly prisma: PrismaService) {}\n  //          ^ declares this.prisma and assigns it\n}"
    },
    {
      id: "implements",
      kind: "code",
      title: "implements and abstract classes",
      body:
        "`implements` checks that a class meets an interface. An `abstract` class is a base class that can't be instantiated and can leave methods for subclasses to fill in. Nest's `CanActivate` and `PipeTransform` are interfaces you implement.",
      code:
        "interface CanActivate {\n  canActivate(request: Request): boolean;\n}\n\nclass AdminGuard implements CanActivate {\n  canActivate(request: Request) {\n    return request.headers.get(\"x-role\") === \"admin\";\n  }\n}"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This is a small repository/service pair, the same shape as a Nest service backed by a database. Make the repository satisfy its interface, keep the storage private, and inject the repository with a parameter property.",
      interactive: {
        kind: "type-challenge",
        goal: "Implement Repository<Lesson>, hide the storage, and use a private readonly parameter property.",
        prelude:
          "interface Repository<T> {\n  findById(id: string): T | undefined;\n  save(item: T): void;\n}\n\ninterface Lesson {\n  id: string;\n  title: string;\n}",
        starter:
          "class InMemoryLessonRepository {\n  items = new Map<string, Lesson>();\n\n  findById(id: string) {\n    return this.items.get(id);\n  }\n}\n\nclass LessonsService {\n  constructor(repo: Repository<Lesson>) {}\n\n  rename(id: string, title: string): Lesson {\n    const lesson = this.repo.findById(id);\n    if (!lesson) {\n      throw new Error(`Lesson ${id} not found`);\n    }\n    const updated = { ...lesson, title };\n    this.repo.save(updated);\n    return updated;\n  }\n}\n\nconst service = new LessonsService(new InMemoryLessonRepository());\n",
        checks:
          "const _repo: Repository<Lesson> = new InMemoryLessonRepository();\n\n// @ts-expect-error: storage must be private\nnew InMemoryLessonRepository().items;\n\n// @ts-expect-error: the injected repo must be private\nservice.repo;",
        hints: [
          "Add `implements Repository<Lesson>` to the class. The error then tells you exactly which method is missing.",
          "`save(item: Lesson): void { this.items.set(item.id, item); }`",
          "Write the constructor as `constructor(private readonly repo: Repository<Lesson>) {}`."
        ],
        solution:
          "class InMemoryLessonRepository implements Repository<Lesson> {\n  private items = new Map<string, Lesson>();\n\n  findById(id: string) {\n    return this.items.get(id);\n  }\n\n  save(item: Lesson): void {\n    this.items.set(item.id, item);\n  }\n}\n\nclass LessonsService {\n  constructor(private readonly repo: Repository<Lesson>) {}\n\n  rename(id: string, title: string): Lesson {\n    const lesson = this.repo.findById(id);\n    if (!lesson) {\n      throw new Error(\`Lesson \${id} not found\`);\n    }\n    const updated = { ...lesson, title };\n    this.repo.save(updated);\n    return updated;\n  }\n}\n\nconst service = new LessonsService(new InMemoryLessonRepository());"
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What does `constructor(private readonly repo: Repo) {}` do?",
      choices: [
        "Nothing until you assign this.repo",
        "Declares a private readonly field `repo` and assigns the argument to it",
        "Makes the constructor private",
        "Creates a static property"
      ],
      answer: "Declares a private readonly field `repo` and assigns the argument to it",
      explanation: "That's a parameter property. Nest uses this pattern for dependency injection."
    },
    {
      id: "q2",
      prompt: "What does `class A implements B` guarantee?",
      choices: [
        "A inherits B's code",
        "The compiler checks that A has every member B requires",
        "A and B are the same type at runtime",
        "B becomes abstract"
      ],
      answer: "The compiler checks that A has every member B requires",
      explanation: "`implements` is a compile-time contract. It doesn't add any code to A."
    }
  ]
};

const decorators: Lesson = {
  slug: "decorators",
  title: "Decorators: how @Controller and @Get work",
  eyebrow: "Classes",
  durationMinutes: 24,
  xp: 180,
  status: "available",
  summary:
    "A decorator is just a function that receives the thing it decorates. See what Nest's @Injectable, @Controller, and @Get really do, then write and type your own.",
  blocks: [
    {
      id: "what",
      kind: "intro",
      title: "A decorator is a function",
      body:
        "`@Timed` above a method calls `Timed(method, context)` when the class is defined. A decorator can record metadata about the method, or return a replacement function that wraps it."
    },
    {
      id: "factory",
      kind: "code",
      title: "Decorator factories take arguments",
      body:
        "`@Get(\"/lessons\")` is a function call that returns the real decorator. That's how Nest decorators accept paths, options, and roles.",
      code:
        "function Route(path: string) {\n  return function (target: Function, context: ClassMethodDecoratorContext) {\n    routes.push({ path, handler: String(context.name) });\n  };\n}\n\nclass LessonsController {\n  @Route(\"/lessons\")\n  list() { /* ... */ }\n}"
    },
    {
      id: "nest-metadata",
      kind: "concept",
      title: "What Nest does with them",
      body:
        "Nest's decorators mostly store metadata. `@Controller(\"lessons\")` and `@Get()` record route information on the class, and at startup Nest reads it back to build the router. `@Injectable()` marks a class for the DI container. Nest reads each constructor's parameter types from the metadata the compiler emits, which is why constructor injection works without any wiring code."
    },
    {
      id: "two-flavours",
      kind: "concept",
      title: "Two kinds of decorators",
      body:
        "TypeScript 5 supports standard (TC39) decorators, which receive `(value, context)`. Nest still uses the older `experimentalDecorators` mode, where a method decorator receives `(target, propertyKey, descriptor)`, and it relies on `emitDecoratorMetadata`. Check this repo's api tsconfig and you'll find both flags turned on. The idea is the same in both modes; only the signatures differ. This challenge uses standard decorators."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "`Timed` wraps a method to measure how long it takes, but none of its parameters are typed. Type it so it works on any method and returns a replacement with the same signature. Typing it as `(...args: unknown[]) => unknown` won't work, because the replacement has to keep the method's real return type.",
      interactive: {
        kind: "type-challenge",
        goal: "Type the Timed decorator generically so it can decorate any method.",
        starter:
          "const routes: { path: string; handler: string }[] = [];\n\nfunction Route(path: string) {\n  return function (target: Function, context: ClassMethodDecoratorContext) {\n    routes.push({ path, handler: String(context.name) });\n  };\n}\n\n// Measures how long the decorated method takes.\nfunction Timed(target, context) {\n  return function (this, ...args) {\n    const started = Date.now();\n    const result = target.apply(this, args);\n    console.log(`${String(context.name)} took ${Date.now() - started}ms`);\n    return result;\n  };\n}\n\nclass LessonsController {\n  @Route(\"/lessons\")\n  @Timed\n  list(): string[] {\n    return [\"loops\", \"generics\"];\n  }\n\n  @Timed\n  find(slug: string): string | undefined {\n    return slug === \"loops\" ? \"Loops\" : undefined;\n  }\n}\n",
        checks:
          "const _controller = new LessonsController();\ntype _1 = Expect<Equal<ReturnType<typeof _controller.list>, string[]>>;\ntype _2 = Expect<Equal<Parameters<typeof _controller.find>, [slug: string]>>;",
        hints: [
          "Give Timed three type parameters: `<This, Args extends unknown[], Return>`.",
          "The target is `(this: This, ...args: Args) => Return`, and the context is `ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>`.",
          "Type the replacement the same way: `function (this: This, ...args: Args): Return { ... }`."
        ],
        solution:
          "function Timed<This, Args extends unknown[], Return>(\n  target: (this: This, ...args: Args) => Return,\n  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,\n) {\n  return function (this: This, ...args: Args): Return {\n    const started = Date.now();\n    const result = target.apply(this, args);\n    console.log(`${String(context.name)} took ${Date.now() - started}ms`);\n    return result;\n  };\n}\n\nconst routes: { path: string; handler: string }[] = [];\n\nfunction Route(path: string) {\n  return function (target: Function, context: ClassMethodDecoratorContext) {\n    routes.push({ path, handler: String(context.name) });\n  };\n}\n\nclass LessonsController {\n  @Route(\"/lessons\")\n  @Timed\n  list(): string[] {\n    return [\"loops\", \"generics\"];\n  }\n\n  @Timed\n  find(slug: string): string | undefined {\n    return slug === \"loops\" ? \"Loops\" : undefined;\n  }\n}"
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What is `@Get(\"/lessons\")` in NestJS?",
      choices: [
        "A special keyword handled by Node",
        "A decorator factory: a function call that returns a decorator",
        "A comment",
        "An HTTP request"
      ],
      answer: "A decorator factory: a function call that returns a decorator",
      explanation: "The call runs first with your arguments and returns the decorator that's applied to the method."
    },
    {
      id: "q2",
      prompt: "How does Nest know which dependencies to pass to a service's constructor?",
      choices: [
        "It guesses from parameter names",
        "It reads constructor parameter types from metadata the compiler emits",
        "You list them in package.json",
        "It creates every class in the project"
      ],
      answer: "It reads constructor parameter types from metadata the compiler emits",
      explanation: "With `emitDecoratorMetadata`, the compiler records parameter types on decorated classes, and Nest's injector reads them."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Modules                                                             */
/* ------------------------------------------------------------------ */

export const typescriptMasteryModules: LearningModule[] = [
  {
    slug: "narrowing",
    title: "Unions and narrowing",
    summary: "Model \"one of these\", then prove which one you have. This is the core skill of everyday TypeScript.",
    status: "available",
    lessons: [unionsAndNarrowing, discriminatedUnions]
  },
  {
    slug: "type-operators",
    title: "Types from types",
    summary: "keyof, typeof, indexed access, as const, satisfies, and the built-in utility types.",
    status: "available",
    lessons: [keyofAndTypeof, utilityTypes]
  },
  {
    slug: "generics",
    title: "Generics",
    summary: "Reusable functions and types that keep callers' types precise.",
    status: "available",
    lessons: [genericFunctions, genericTypes]
  },
  {
    slug: "advanced-types",
    title: "Advanced types",
    summary: "Mapped types, conditional types, infer, and template literal types: how utility types are built.",
    status: "available",
    lessons: [mappedAndConditional]
  },
  {
    slug: "classes-and-decorators",
    title: "Classes and decorators",
    summary: "Access modifiers, parameter properties, implements, and decorators: the TypeScript NestJS is built on.",
    status: "available",
    lessons: [classes, decorators]
  },
  {
    slug: "async",
    title: "Async TypeScript",
    summary: "Typing promises, async/await, Awaited, error handling with unknown, and Promise.all tuples.",
    status: "available",
    lessons: [typingAsync]
  },
  {
    slug: "modules-and-config",
    title: "Modules, tsconfig, and declaration files",
    summary: "import/export, strict flags that matter, path aliases, and reading .d.ts files.",
    status: "available",
    lessons: [modulesAndTsconfig]
  },
  {
    slug: "final",
    title: "Mini project and final test",
    summary: "Build a fully typed API client end to end, then pass the final quiz.",
    status: "available",
    lessons: [typescriptFinal]
  }
];
