import type {
  CourseTrack,
  Lesson,
  LearningModule,
  LessonCatalog,
  LessonLocation,
  ProjectPath,
  QuizQuestion,
  TrackSlug,
  TutorSkill,
} from "@software-learning/shared";
import { challengeXp, parseQuestionKey, toChallengeId, toLessonId } from "@software-learning/shared";
import { code } from "./code.ts";
import { dockerLessons } from "./docker-lessons.ts";
import { cachingLesson, deployment, fetchingAndStreaming, layoutsAndSpecialFiles, metadataAndAssets, nextjsFinal, routeHandlersAndProxy, serverActions, serverSideAuth } from "./nextjs-lessons.ts";
import { dtosAndValidation, jwtAuth, nestjsFinal, prismaInNest, productionLesson, requestLifecycle, testingLesson, typedConfiguration } from "./nestjs-lessons.ts";
import { buildSkills } from "./tutor/index.ts";
import { typescriptMasteryModules } from "./typescript-lessons.ts";

/* ------------------------------------------------------------------ */
/* TypeScript track                                                    */
/* ------------------------------------------------------------------ */

export const typescriptTrack: CourseTrack = {
  slug: "typescript",
  title: "TypeScript",
  level: "Foundation",
  summary:
    "From your first annotation to generics, narrowing, and decorators. Every lesson ends with code you have to get past a strict-mode compiler.",
  modules: [
    {
      slug: "foundations",
      title: "Language foundations",
      summary: "Start with the TypeScript ideas that make every framework easier to understand.",
      status: "available",
      lessons: [
        {
          slug: "introduction",
          title: "Why TypeScript",
          eyebrow: "Getting started",
          durationMinutes: 10,
          xp: 80,
          status: "available",
          summary:
            "Understand what TypeScript adds on top of JavaScript and why types catch bugs before your users do.",
          blocks: [
            {
              id: "what-is-ts",
              kind: "intro",
              title: "TypeScript is JavaScript with a safety net",
              body:
                "Every valid JavaScript program is already valid TypeScript. What TypeScript adds is a description of the shapes your data is allowed to take. The compiler checks those shapes before the code ever runs."
            },
            {
              id: "first-annotation",
              kind: "code",
              title: "Your first type annotation",
              body:
                "A colon after a name tells TypeScript what kind of value belongs there. If you break the promise, you get an error at build time instead of a crash in production.",
              code:
                "let lessonsCompleted: number = 0;\n\nlessonsCompleted = lessonsCompleted + 1; // fine\n// lessonsCompleted = \"two\";          // compile error"
            },
            {
              id: "why-it-helps",
              kind: "concept",
              title: "Why this matters",
              body:
                "Types are living documentation. Editors use them for autocomplete, refactors become safe, and whole classes of typos simply stop reaching your users."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "This editor runs the real TypeScript compiler in strict mode. Each annotation below promises one thing while the value says another. Fix the values so every annotation is true. The checks underneath stop you from simply changing the types.",
              interactive: {
                kind: "type-challenge",
                goal: "Fix the values, not the annotations, until the compiler reports zero errors.",
                starter:
                  "let trackName: string = 42;\nlet lessonsCompleted: number = \"3\";\nconst isPremium: boolean = \"false\";\nconst topics: string[] = [\"types\", 2, \"generics\"];\n",
                checks:
                  "type _1 = Expect<Equal<typeof trackName, string>>;\ntype _2 = Expect<Equal<typeof lessonsCompleted, number>>;\ntype _3 = Expect<Equal<typeof isPremium, boolean>>;\ntype _4 = Expect<Equal<typeof topics, string[]>>;",
                hints: [
                  "Read each error: it names the type it expected and the type it got.",
                  "\"3\" in quotes is a string. 3 without quotes is a number. The same goes for \"false\" and false."
                ],
                solution:
                  "let trackName: string = \"TypeScript\";\nlet lessonsCompleted: number = 3;\nconst isPremium: boolean = false;\nconst topics: string[] = [\"types\", \"loops\", \"generics\"];"
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What is the relationship between JavaScript and TypeScript?",
              choices: [
                "They are unrelated languages",
                "Every valid JavaScript program is valid TypeScript",
                "TypeScript replaces JavaScript at runtime",
                "TypeScript only runs in the browser"
              ],
              answer: "Every valid JavaScript program is valid TypeScript",
              explanation:
                "TypeScript is a superset of JavaScript. It adds optional type information that is erased before the code runs."
            },
            {
              id: "q2",
              prompt: "When does TypeScript report a type error?",
              choices: ["Never", "At build time, before the code runs", "Only in production", "Only on Fridays"],
              answer: "At build time, before the code runs",
              explanation: "The type checker runs ahead of time, which is what lets it catch mistakes early."
            }
          ]
        },
        {
          slug: "loops",
          title: "Loops without confusion",
          eyebrow: "Control flow",
          durationMinutes: 18,
          xp: 120,
          status: "available",
          summary:
            "Learn when to use for, while, and for...of loops by thinking about repetition, stopping points, and readable intent.",
          blocks: [
            {
              id: "why-loops",
              kind: "intro",
              title: "Why loops exist",
              body:
                "A loop repeats work while the data or condition keeps asking for it. Instead of writing the same line ten times, you describe the pattern once and let the program move through it."
            },
            {
              id: "loop-visual",
              kind: "visual",
              title: "Watch a loop walk the list",
              body:
                "A loop has three moving parts: where it starts, the check that decides whether to keep going, and the step that moves it forward. Walk through them below.",
              visual: {
                kind: "loop-flow",
                caption: "for (let i = 0; i < list.length; i += 1)",
                steps: [
                  { label: "Start", detail: "i = 0 — the counter begins at the first index." },
                  { label: "Check", detail: "i < list.length? If true, run the body. If false, stop." },
                  { label: "Body", detail: "Do the work for list[i] — here, read the current item." },
                  { label: "Step", detail: "i += 1 moves to the next index, then we check again." },
                  { label: "Stop", detail: "When the check is false the loop ends and code continues below." }
                ]
              }
            },
            {
              id: "for-loop",
              kind: "code",
              title: "Use a for loop when you need the index",
              body:
                "A classic for loop is best when the position matters, like counting rounds, reading neighboring items, or stopping at a precise number.",
              code:
                "const scores = [72, 88, 94];\n\nfor (let index = 0; index < scores.length; index += 1) {\n  console.log(`Round ${index + 1}: ${scores[index]}`);\n}"
            },
            {
              id: "for-of-loop",
              kind: "code",
              title: "Use for...of when you only need each value",
              body:
                "When the index is not important, for...of is usually easier to read. It says: give me each item in this list.",
              code:
                "const topics = [\"types\", \"loops\", \"functions\"];\n\nfor (const topic of topics) {\n  console.log(`Practice ${topic}`);\n}"
            },
            {
              id: "loop-runner",
              kind: "practice",
              title: "Run it yourself",
              body:
                "Step through a for...of loop one iteration at a time and watch the current value and the output grow.",
              interactive: {
                kind: "loop-runner",
                loopType: "for-of",
                collection: ["types", "loops", "functions", "generics"],
                intro: "for (const topic of topics) { console.log(topic); }"
              }
            },
            {
              id: "while-loop",
              kind: "concept",
              title: "Use while when the ending depends on a condition",
              body:
                "A while loop keeps going until its condition becomes false. It is useful when you do not know the number of repeats upfront, but you must be careful to update the condition."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "A classic mix-up: `for...in` loops over the *keys* (as strings), while `for...of` loops over the *values*. This loop uses the wrong one, and some lessons have no XP yet (`null`). Fix the loop so the total is a real number.",
              interactive: {
                kind: "type-challenge",
                goal: "Sum the XP with the right loop, skipping lessons whose XP is null.",
                starter: code`
const xpByLesson: (number | null)[] = [120, null, 110, 170, null];

let total = 0;
for (const xp in xpByLesson) {
  total += xp;
}
`,
                checks: code`
const _total: number = total;
type _1 = Expect<Equal<typeof xpByLesson, (number | null)[]>>;
`,
                hints: [
                  "Hover the error: with for...in, `xp` is a string key like \"0\". Switch to `for (const xp of xpByLesson)`.",
                  "Now xp is `number | null`. Skip nulls first: `if (xp === null) continue;` (or `total += xp ?? 0`)."
                ],
                solution: code`
const xpByLesson: (number | null)[] = [120, null, 110, 170, null];

let total = 0;
for (const xp of xpByLesson) {
  if (xp === null) {
    continue;
  }
  total += xp;
}
`,
                banned: ["any", "ts-ignore", "type-assertion"]
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "Which loop is usually best when you need the current index?",
              choices: ["for", "for...of", "while", "map only"],
              answer: "for",
              explanation: "A classic for loop gives you direct control over the index, start point, stop point, and step."
            },
            {
              id: "q2",
              prompt: "What is the biggest risk with a while loop?",
              choices: [
                "It cannot read arrays",
                "It always skips the first item",
                "It can run forever if the condition never changes",
                "It removes TypeScript types"
              ],
              answer: "It can run forever if the condition never changes",
              explanation: "A while loop needs a condition that eventually becomes false. Otherwise the loop does not stop."
            },
            {
              id: "q3",
              prompt: "When is for...of the most readable choice?",
              choices: [
                "When you need to mutate indexes",
                "When you only need each value, not its position",
                "When you must count backwards",
                "When there is no array at all"
              ],
              answer: "When you only need each value, not its position",
              explanation: "for...of hands you each item directly, so it reads cleanly when the index does not matter."
            }
          ]
        },
        {
          slug: "arrays-and-objects",
          title: "Arrays and objects",
          eyebrow: "Data shapes",
          durationMinutes: 16,
          xp: 110,
          status: "available",
          summary: "Model lists and records with precise types so the compiler understands your data.",
          blocks: [
            {
              id: "arrays",
              kind: "code",
              title: "Typed arrays",
              body: "An array type says what every element must be. Mixing in the wrong type is an immediate error.",
              code:
                "const scores: number[] = [72, 88, 94];\nconst topics: string[] = [\"types\", \"loops\"];\n\nscores.push(100); // ok\n// scores.push(\"nope\"); // error"
            },
            {
              id: "objects",
              kind: "code",
              title: "Object shapes",
              body: "Describe a record with an inline object type. Each key gets its own type.",
              code:
                "const lesson: { title: string; xp: number; done: boolean } = {\n  title: \"Loops\",\n  xp: 120,\n  done: false\n};"
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "Some lessons don't have an XP value yet. Make `xp` optional with `?`, then fix the loop so a missing value counts as 0.",
              interactive: {
                kind: "type-challenge",
                goal: "Make xp optional and total it safely.",
                starter:
                  "type Lesson = { title: string; xp: number; done: boolean };\n\nconst lessons: Lesson[] = [\n  { title: \"Loops\", xp: 120, done: true },\n  { title: \"Generics\", xp: 170, done: false },\n  { title: \"Classes\", done: false }, // XP not decided yet\n];\n\nlet totalXp: number = 0;\nfor (const lesson of lessons) {\n  totalXp += lesson.xp;\n}\n",
                checks:
                  "type _1 = Expect<Equal<Lesson[\"xp\"], number | undefined>>;\ntype _2 = Expect<Equal<typeof lessons, Lesson[]>>;\nconst _total: number = totalXp;",
                hints: [
                  "Writing `xp?: number` makes the property optional, so its type becomes `number | undefined`.",
                  "Use `lesson.xp ?? 0` to fall back to 0 when the value is undefined."
                ],
                solution:
                  "type Lesson = { title: string; xp?: number; done: boolean };\n\nconst lessons: Lesson[] = [\n  { title: \"Loops\", xp: 120, done: true },\n  { title: \"Generics\", xp: 170, done: false },\n  { title: \"Classes\", done: false },\n];\n\nlet totalXp: number = 0;\nfor (const lesson of lessons) {\n  totalXp += lesson.xp ?? 0;\n}"
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What does the type `number[]` describe?",
              choices: ["A single number", "An array where every element is a number", "A function", "An object"],
              answer: "An array where every element is a number",
              explanation: "The `[]` suffix means an array of the element type on its left."
            },
            {
              id: "q2",
              prompt: "How do you require a `title` string on an object?",
              choices: ["title: string", "string title", "title = string", "title => string"],
              answer: "title: string",
              explanation: "Inside an object type, each property is written as `name: Type`."
            }
          ]
        }
      ]
    },
    {
      slug: "types-and-functions",
      title: "Types and functions",
      summary: "Use annotations, return types, and reusable function shapes with confidence.",
      status: "available",
      lessons: [
        {
          slug: "functions",
          title: "Functions and return types",
          eyebrow: "Reuse",
          durationMinutes: 15,
          xp: 110,
          status: "available",
          summary: "Type the inputs and outputs of a function so callers cannot misuse it.",
          blocks: [
            {
              id: "params",
              kind: "code",
              title: "Type the parameters",
              body: "Each parameter gets a type. The compiler rejects calls that pass the wrong kind of value.",
              code:
                "function totalXp(base: number, bonus: number): number {\n  return base + bonus;\n}\n\ntotalXp(120, 30); // 150"
            },
            {
              id: "return",
              kind: "concept",
              title: "Return types document intent",
              body:
                "Annotating the return type makes the function's promise explicit and catches accidental changes to what it gives back."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "`greet` has an untyped parameter, and `averageScore` returns two different types depending on its input. Type both functions so every caller gets a single predictable type back.",
              interactive: {
                kind: "type-challenge",
                goal: "Annotate the parameters and make averageScore always return a number.",
                starter:
                  "function greet(name) {\n  return `Welcome, ${name}!`;\n}\n\nfunction averageScore(scores: number[]) {\n  let total = 0;\n  for (const score of scores) {\n    total += score;\n  }\n  return scores.length === 0 ? \"no scores\" : total / scores.length;\n}\n\nconst message: string = greet(\"Ada\");\nconst average: number = averageScore([72, 88, 94]);\n",
                checks:
                  "type _1 = Expect<Equal<typeof greet, (name: string) => string>>;\ntype _2 = Expect<Equal<typeof averageScore, (scores: number[]) => number>>;",
                hints: [
                  "Under strict mode an unannotated parameter is an error (implicit any). Give `name` a type.",
                  "Return 0 instead of the \"no scores\" string, and add `: number` after the parameter list to lock that in."
                ],
                solution:
                  "function greet(name: string): string {\n  return `Welcome, ${name}!`;\n}\n\nfunction averageScore(scores: number[]): number {\n  let total = 0;\n  for (const score of scores) {\n    total += score;\n  }\n  return scores.length === 0 ? 0 : total / scores.length;\n}"
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "Where does the return type go in `function f(x: number): string`?",
              choices: ["Before the name", "After the parameter list", "Inside the body", "It cannot be written"],
              answer: "After the parameter list",
              explanation: "The return type follows the closing parenthesis of the parameters, after a colon."
            },
            {
              id: "q2",
              prompt: "Why annotate a return type?",
              choices: [
                "It makes the function slower",
                "It documents intent and catches accidental changes",
                "It is required by JavaScript",
                "It disables type checking"
              ],
              answer: "It documents intent and catches accidental changes",
              explanation: "An explicit return type is a contract the compiler enforces for you."
            }
          ]
        }
      ]
    },
    ...typescriptMasteryModules
  ]
};

/* ------------------------------------------------------------------ */
/* Next.js track                                                       */
/* ------------------------------------------------------------------ */

export const nextjsTrack: CourseTrack = {
  slug: "nextjs",
  title: "Next.js",
  level: "Application",
  summary:
    "Move from TypeScript knowledge into app routing, data, auth, sessions, and production UI architecture.",
  modules: [
    {
      slug: "app-router",
      title: "App Router fundamentals",
      summary: "Learn how folders become routes and how server and client components fit together.",
      status: "available",
      lessons: [
        {
          slug: "routing-basics",
          title: "Folders are routes",
          eyebrow: "App Router",
          durationMinutes: 14,
          xp: 110,
          status: "available",
          summary: "Understand how the app directory maps folders to URLs with layouts and pages.",
          blocks: [
            {
              id: "folders",
              kind: "intro",
              title: "A folder is a URL segment",
              body:
                "In the App Router, each folder under app/ is a path segment. A page.tsx file inside it makes that path renderable. Nesting folders nests the URL."
            },
            {
              id: "page-file",
              kind: "code",
              title: "A page is the default export",
              body: "The default export of page.tsx is the UI for that route.",
              code:
                "// app/dashboard/page.tsx\nexport default function DashboardPage() {\n  return <main>Dashboard</main>;\n}"
            },
            {
              id: "dynamic",
              kind: "concept",
              title: "Dynamic segments use brackets",
              body:
                "A folder named [slug] captures part of the URL. The value arrives as a params promise you await in a server component."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "This platform's lesson page lives at app/learn/[trackSlug]/[moduleSlug]/[lessonSlug]/page.tsx. Each bracketed folder becomes a key in `params`, and a page only receives the segments at or above its own folder. Type the URL builder and the params of the track page.",
              interactive: {
                kind: "type-challenge",
                goal: "Type lessonHref with LessonParams, and give the track page only the params it really receives.",
                prelude: code`
// app/learn/[trackSlug]/[moduleSlug]/[lessonSlug]/page.tsx receives:
type LessonParams = { trackSlug: string; moduleSlug: string; lessonSlug: string };
`,
                starter: code`
// Build the URL of a lesson page from its params.
function lessonHref(params) {
  return "/learn/" + params.track + "/" + params.module + "/" + params.lesson;
}

// app/learn/[trackSlug]/page.tsx: which params does this page get?
type TrackPageParams = LessonParams;
`,
                checks: code`
type _1 = Expect<Equal<Parameters<typeof lessonHref>[0], LessonParams>>;
type _2 = Expect<Equal<ReturnType<typeof lessonHref>, string>>;
type _3 = Expect<Equal<TrackPageParams, Pick<LessonParams, "trackSlug">>>;
`,
                hints: [
                  "The keys are the folder names without brackets: trackSlug, moduleSlug, lessonSlug.",
                  "The track page sits at app/learn/[trackSlug], so it only gets trackSlug: `Pick<LessonParams, \"trackSlug\">`."
                ],
                solution: code`
function lessonHref(params: LessonParams): string {
  return \`/learn/\${params.trackSlug}/\${params.moduleSlug}/\${params.lessonSlug}\`;
}

type TrackPageParams = Pick<LessonParams, "trackSlug">;
`,
                banned: ["any", "ts-ignore", "type-assertion"]
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What makes a folder in app/ renderable as a page?",
              choices: ["A route.ts file", "A page.tsx file", "An index.html file", "A layout only"],
              answer: "A page.tsx file",
              explanation: "page.tsx (or .js) provides the UI that a URL segment renders."
            },
            {
              id: "q2",
              prompt: "How do you capture a dynamic URL segment?",
              choices: ["(slug)", "{slug}", "[slug]", "<slug>"],
              answer: "[slug]",
              explanation: "Square-bracket folders define dynamic segments; the value comes through params."
            }
          ]
        },
        {
          slug: "server-and-client",
          title: "Server and client components",
          eyebrow: "Rendering",
          durationMinutes: 16,
          xp: 120,
          status: "available",
          summary: "Know which component runs on the server and when to opt into the client with 'use client'.",
          blocks: [
            {
              id: "default-server",
              kind: "intro",
              title: "Components are server components by default",
              body:
                "Server components run on the server, can read data directly, and ship no JavaScript to the browser. That makes them fast and secure by default."
            },
            {
              id: "use-client",
              kind: "code",
              title: "Opt into the client for interactivity",
              body: "Add 'use client' at the top of a file when you need state, effects, or event handlers.",
              code:
                "'use client';\nimport { useState } from 'react';\n\nexport function Counter() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}"
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "Props passed from a server component to a client component are serialized and sent to the browser. Plain data crosses; functions, class instances like Date, and secrets don't belong there. Reshape the props so they pass the `IsSerializable` check and leak nothing private.",
              interactive: {
                kind: "type-challenge",
                goal: "Make LessonCardProps serializable (no functions, no Date, no passwordHash) and map rows into it.",
                prelude: code`
// Roughly what can cross the server → client boundary as props.
type Serializable = string | number | boolean | null | undefined | Serializable[] | { [key: string]: Serializable };
type IsSerializable<T> = T extends Serializable ? true : false;

type LessonRow = { slug: string; title: string; xp: number; createdAt: Date; authorPasswordHash: string };
`,
                starter: code`
// Props for a "use client" LessonCard, rendered by a server component.
type LessonCardProps = {
  lesson: LessonRow;
  onSelect: (slug: string) => void;
};

function toCardProps(row: LessonRow): LessonCardProps {
  return { lesson: row, onSelect: () => {} };
}
`,
                checks: code`
type _1 = Expect<IsSerializable<LessonCardProps>>;
type _2 = Expect<Equal<LessonCardProps["lesson"], { slug: string; title: string; xp: number; createdAt: string }>>;
type _3 = Expect<Equal<ReturnType<typeof toCardProps>, LessonCardProps>>;
`,
                hints: [
                  "Drop onSelect. Interactivity is created inside the client component (or passed as a server action).",
                  "Send `createdAt` as an ISO string: `row.createdAt.toISOString()`. Leave out authorPasswordHash entirely."
                ],
                solution: code`
type LessonCardProps = {
  lesson: { slug: string; title: string; xp: number; createdAt: string };
};

function toCardProps(row: LessonRow): LessonCardProps {
  return {
    lesson: { slug: row.slug, title: row.title, xp: row.xp, createdAt: row.createdAt.toISOString() },
  };
}
`,
                banned: ["any", "ts-ignore", "type-assertion"]
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What does a component need to use useState?",
              choices: ["Nothing", "'use server'", "'use client'", "A route handler"],
              answer: "'use client'",
              explanation: "State and effects only work in client components, marked with 'use client'."
            },
            {
              id: "q2",
              prompt: "What is a benefit of server components?",
              choices: [
                "They ship more JavaScript",
                "They can read data directly and send no JS to the browser",
                "They cannot render HTML",
                "They require a database"
              ],
              answer: "They can read data directly and send no JS to the browser",
              explanation: "Server components render on the server, keeping bundles small and data access close."
            }
          ]
        }
      ]
    },
    {
      slug: "layouts-and-special-files",
      title: "Layouts and special files",
      summary:
        "Nested layouts, loading.tsx, error.tsx, and not-found.tsx, and how they compose into one route.",
      status: "available",
      lessons: [layoutsAndSpecialFiles]
    },
    {
      slug: "data-fetching",
      title: "Data fetching and streaming",
      summary:
        "Fetching in server components, Suspense boundaries, and streaming slow data.",
      status: "available",
      lessons: [fetchingAndStreaming]
    },
    {
      slug: "caching",
      title: "Caching and revalidation",
      summary:
        "Cache Components, the use cache directive, cacheLife, and revalidating with tags and paths.",
      status: "available",
      lessons: [cachingLesson]
    },
    {
      slug: "mutations",
      title: "Server actions and forms",
      summary:
        "Mutating data with server functions, form actions, useActionState, and validation.",
      status: "available",
      lessons: [serverActions]
    },
    {
      slug: "route-handlers-and-proxy",
      title: "Route handlers and proxy",
      summary:
        "route.ts endpoints, and proxy.ts (formerly middleware) for redirects and request checks.",
      status: "available",
      lessons: [routeHandlersAndProxy]
    },
    {
      slug: "auth-and-sessions",
      title: "Auth and sessions",
      summary: "Protect routes and keep a learner signed in across requests.",
      status: "available",
      lessons: [
        {
          slug: "sessions",
          title: "Auth, tokens, and sessions",
          eyebrow: "Security",
          durationMinutes: 18,
          xp: 130,
          status: "available",
          summary: "Understand how a frontend holds a token and proves who the user is on every request.",
          blocks: [
            {
              id: "why-auth",
              kind: "intro",
              title: "Authentication vs authorization",
              body:
                "Authentication answers 'who are you?' Authorization answers 'what are you allowed to do?' You handle identity first, then permissions."
            },
            {
              id: "token-flow",
              kind: "visual",
              title: "How a token proves identity",
              body: "After login the server hands back a signed token. The client sends it on every request so the server can trust who is calling.",
              visual: {
                kind: "loop-flow",
                caption: "login → token → authorized request",
                steps: [
                  { label: "Login", detail: "User submits email and password to the API." },
                  { label: "Verify", detail: "Server checks the password hash and, if valid, signs a token." },
                  { label: "Store", detail: "Client keeps the token (memory or an http-only cookie)." },
                  { label: "Attach", detail: "Each API call sends Authorization: Bearer <token>." },
                  { label: "Trust", detail: "Server verifies the signature and knows the user id." }
                ]
              }
            },
            {
              id: "guard",
              kind: "concept",
              title: "Protected routes check the token first",
              body:
                "A protected page or endpoint verifies the token before doing work. No valid token means a redirect to sign in, or a 401 response."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "These are the client-side token helpers, like this platform's lib/auth.ts. A decoded token is unknown until it's checked, an expired token should count as signed out, and no token should mean no Authorization header at all.",
              interactive: {
                kind: "type-challenge",
                goal: "Validate decoded tokens with a type guard, treat expired ones as missing, and only send a header when there's a token.",
                prelude: code`
interface TokenPayload { sub: string; exp: number } // exp: seconds since 1970
// Base64-decodes the middle part of a JWT. Doesn't verify anything.
declare function decodePayload(token: string): unknown;
`,
                starter: code`
function readToken(token: string, nowMs: number): TokenPayload {
  const payload = decodePayload(token);
  return payload;
}

function authHeaders(token: string | null) {
  return { Authorization: "Bearer " + token };
}
`,
                checks: code`
type _1 = Expect<Equal<typeof isTokenPayload, (value: unknown) => value is TokenPayload>>;
type _2 = Expect<Equal<ReturnType<typeof readToken>, TokenPayload | null>>;
type _3 = Expect<Equal<ReturnType<typeof authHeaders>, Record<string, string>>>;
`,
                hints: [
                  "Write `isTokenPayload(value: unknown): value is TokenPayload`, checking for a string sub and a number exp.",
                  "exp is in seconds and nowMs is in milliseconds: the token is expired when `payload.exp * 1000 <= nowMs`.",
                  "`authHeaders(token): Record<string, string>` returns `{}` when token is null."
                ],
                solution: code`
function isTokenPayload(value: unknown): value is TokenPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    "sub" in value &&
    typeof value.sub === "string" &&
    "exp" in value &&
    typeof value.exp === "number"
  );
}

function readToken(token: string, nowMs: number): TokenPayload | null {
  const payload = decodePayload(token);
  if (!isTokenPayload(payload) || payload.exp * 1000 <= nowMs) {
    return null;
  }
  return payload;
}

function authHeaders(token: string | null): Record<string, string> {
  return token ? { Authorization: \`Bearer \${token}\` } : {};
}
`,
                banned: ["any", "ts-ignore", "type-assertion"]
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What does authentication establish?",
              choices: ["What a user can do", "Who the user is", "The database schema", "The CSS theme"],
              answer: "Who the user is",
              explanation: "Authentication is about identity; authorization is about permissions."
            },
            {
              id: "q2",
              prompt: "How does a client typically prove identity on each request?",
              choices: [
                "By sending the password every time",
                "By sending a signed token, often as a Bearer header",
                "By guessing",
                "It does not need to"
              ],
              answer: "By sending a signed token, often as a Bearer header",
              explanation: "A signed token lets the server verify identity without re-sending credentials."
            }
          ]
        },
        serverSideAuth
      ]
    },
    {
      slug: "metadata-and-assets",
      title: "Metadata, images, and fonts",
      summary:
        "generateMetadata, OG images, next/image, and next/font.",
      status: "available",
      lessons: [metadataAndAssets]
    },
    {
      slug: "deployment",
      title: "Deployment basics",
      summary:
        "Environment variables, build output, and deploying a Next.js app.",
      status: "available",
      lessons: [deployment]
    },
    {
      slug: "docker",
      title: "Docker for frontend leads",
      summary:
        "Containers from a frontend lead's seat: a production Next.js image, build-time vs runtime config, Compose for the local stack, and shipping and debugging images.",
      status: "available",
      lessons: dockerLessons
    },
    {
      slug: "final",
      title: "Mini project and final test",
      summary:
        "Build an authenticated, data-driven Next.js app against a real API.",
      status: "available",
      lessons: [nextjsFinal]
    }
  ]
};

/* ------------------------------------------------------------------ */
/* NestJS track                                                        */
/* ------------------------------------------------------------------ */

export const nestjsTrack: CourseTrack = {
  slug: "nestjs",
  title: "NestJS",
  level: "Backend",
  summary: "Learn modules, controllers, services, validation, auth, databases, and backend testing.",
  modules: [
    {
      slug: "building-blocks",
      title: "Building blocks",
      summary: "Modules, controllers, and services are the three pieces every NestJS feature uses.",
      status: "available",
      lessons: [
        {
          slug: "introduction",
          title: "How NestJS is organized",
          eyebrow: "Architecture",
          durationMinutes: 12,
          xp: 90,
          status: "available",
          summary: "See how modules group a feature and why dependency injection keeps code testable.",
          blocks: [
            {
              id: "modules",
              kind: "intro",
              title: "A module groups one feature",
              body:
                "NestJS apps are trees of modules. Each module bundles the controllers and providers for one slice of the app, like auth or progress."
            },
            {
              id: "di",
              kind: "concept",
              title: "Dependency injection wires the pieces",
              body:
                "You declare what a class needs in its constructor and Nest provides it. That makes services easy to swap and to test in isolation."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "Nest's container hands out providers by token: usually a class, but sometimes a custom token for an interface (interfaces don't exist at runtime). Here's a tiny typed container. Give the token a type so `get` returns the right thing, and inject the dependency with a parameter property.",
              interactive: {
                kind: "type-challenge",
                goal: "Type the CLOCK token as InjectionToken<Clock> and fix GreetingService's constructor injection.",
                prelude: code`
declare const brand: unique symbol;
interface InjectionToken<T> { readonly description: string; readonly [brand]?: T }
declare function createToken<T>(description: string): InjectionToken<T>;

declare class Container {
  provide<T>(token: InjectionToken<T>, value: T): void;
  get<T>(token: InjectionToken<T>): T;
}

interface Clock { now(): Date }
`,
                starter: code`
const CLOCK = createToken("Clock");

const container = new Container();
container.provide(CLOCK, { now: () => new Date() });

const clock = container.get(CLOCK);

class GreetingService {
  constructor(clock: Clock) {}

  greet(name: string): string {
    const hour = this.clock.now().getHours();
    return (hour < 12 ? "Good morning, " : "Hello, ") + name;
  }
}

const greeter = new GreetingService(clock);
`,
                checks: code`
type _1 = Expect<Equal<typeof CLOCK, InjectionToken<Clock>>>;
type _2 = Expect<Equal<typeof clock, Clock>>;

// @ts-expect-error: the value must match the token's type
container.provide(CLOCK, { now: () => "today" });
`,
                hints: [
                  "Pass the type explicitly: `createToken<Clock>(\"Clock\")`.",
                  "Nest-style injection: `constructor(private readonly clock: Clock) {}`."
                ],
                solution: code`
const CLOCK = createToken<Clock>("Clock");

const container = new Container();
container.provide(CLOCK, { now: () => new Date() });

const clock = container.get(CLOCK);

class GreetingService {
  constructor(private readonly clock: Clock) {}

  greet(name: string): string {
    const hour = this.clock.now().getHours();
    return (hour < 12 ? "Good morning, " : "Hello, ") + name;
  }
}

const greeter = new GreetingService(clock);
`
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What does a NestJS module represent?",
              choices: ["A single function", "A grouped feature with its controllers and providers", "A CSS file", "A database row"],
              answer: "A grouped feature with its controllers and providers",
              explanation: "Modules organize a feature's controllers and providers into one unit."
            },
            {
              id: "q2",
              prompt: "How does a service receive its dependencies?",
              choices: ["Global variables", "Constructor injection", "Copy and paste", "HTTP headers"],
              answer: "Constructor injection",
              explanation: "Nest injects declared dependencies through the constructor."
            }
          ]
        },
        {
          slug: "controllers-and-services",
          title: "Controllers and services",
          eyebrow: "Request flow",
          durationMinutes: 16,
          xp: 120,
          status: "available",
          summary: "Controllers handle the HTTP edge; services hold the logic. Keep them separate.",
          blocks: [
            {
              id: "controller",
              kind: "code",
              title: "A controller maps routes to methods",
              body: "Decorators connect an HTTP verb and path to a method. The controller stays thin.",
              code:
                "@Controller('progress')\nexport class ProgressController {\n  constructor(private readonly progress: ProgressService) {}\n\n  @Get()\n  findAll() {\n    return this.progress.findAll();\n  }\n}"
            },
            {
              id: "service",
              kind: "concept",
              title: "Services own the real work",
              body:
                "Business logic and data access live in @Injectable() services. Controllers just translate HTTP to service calls and back."
            },
            {
              id: "practice",
              kind: "practice",
              title: "Practice challenge",
              body:
                "The controller below skips the service and reads the table directly, and it uses @Param() wrongly. Keep the controller thin: it maps HTTP to a service call, and the service owns lookups and \"not found\" errors.",
              interactive: {
                kind: "type-challenge",
                goal: "Route findOne through the service, which returns a Lesson or throws NotFoundException.",
                prelude: code`
declare function Controller(prefix?: string): ClassDecorator;
declare function Injectable(): ClassDecorator;
declare function Get(path?: string): MethodDecorator;
declare function Param(name: string): ParameterDecorator;
declare class NotFoundException extends Error { constructor(message?: string); }

interface Lesson { slug: string; title: string }
declare const lessonsTable: { all(): Lesson[]; find(slug: string): Lesson | undefined };
`,
                starter: code`
@Injectable()
class LessonsService {
  findAll() {
    return lessonsTable.all();
  }

  findOne(slug: string): Lesson {
    return lessonsTable.find(slug);
  }
}

@Controller("lessons")
class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  @Get()
  findAll() {
    return this.lessons.findAll();
  }

  @Get(":slug")
  findOne(@Param() slug: string) {
    return lessonsTable.find(slug);
  }
}
`,
                checks: code`
type _1 = Expect<Equal<ReturnType<LessonsController["findOne"]>, Lesson>>;
type _2 = Expect<Equal<ReturnType<LessonsController["findAll"]>, Lesson[]>>;
`,
                hints: [
                  "In the service: `const lesson = lessonsTable.find(slug); if (!lesson) throw new NotFoundException(...)`.",
                  "@Param needs the param name: `@Param(\"slug\") slug: string`. Then return `this.lessons.findOne(slug)`."
                ],
                solution: code`
@Injectable()
class LessonsService {
  findAll() {
    return lessonsTable.all();
  }

  findOne(slug: string): Lesson {
    const lesson = lessonsTable.find(slug);
    if (!lesson) {
      throw new NotFoundException(\`Lesson \${slug} not found\`);
    }
    return lesson;
  }
}

@Controller("lessons")
class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  @Get()
  findAll() {
    return this.lessons.findAll();
  }

  @Get(":slug")
  findOne(@Param("slug") slug: string) {
    return this.lessons.findOne(slug);
  }
}
`,
                banned: ["any", "ts-ignore", "type-assertion"],
                compilerOptions: { experimentalDecorators: true }
              }
            }
          ],
          quiz: [
            {
              id: "q1",
              prompt: "What is a controller's job?",
              choices: [
                "Hold all business logic",
                "Map HTTP requests to methods and return responses",
                "Connect to the database",
                "Render HTML templates"
              ],
              answer: "Map HTTP requests to methods and return responses",
              explanation: "Controllers are the thin HTTP edge; logic belongs in services."
            },
            {
              id: "q2",
              prompt: "Which decorator marks a class as an injectable service?",
              choices: ["@Service()", "@Injectable()", "@Provider()", "@Module()"],
              answer: "@Injectable()",
              explanation: "@Injectable() lets Nest manage and inject the class."
            }
          ]
        }
      ]
    },
    {
      slug: "dtos-and-validation",
      title: "DTOs and validation",
      summary:
        "Typed request bodies with class-validator and ValidationPipe, and deriving DTOs with mapped types.",
      status: "available",
      lessons: [dtosAndValidation]
    },
    {
      slug: "request-lifecycle",
      title: "The request lifecycle",
      summary:
        "Middleware, guards, interceptors, pipes, and exception filters: what runs when, and which one to reach for.",
      status: "available",
      lessons: [requestLifecycle]
    },
    {
      slug: "auth",
      title: "Authentication with JWT",
      summary:
        "Hashing passwords, issuing tokens, a JWT guard, and custom decorators like @CurrentUser().",
      status: "available",
      lessons: [jwtAuth]
    },
    {
      slug: "config",
      title: "Configuration and environment",
      summary:
        "ConfigModule, validated env vars, and dynamic modules with forRoot/forRootAsync.",
      status: "available",
      lessons: [typedConfiguration]
    },
    {
      slug: "database",
      title: "Database with Prisma",
      summary:
        "A PrismaService provider, relations, transactions, and migrations.",
      status: "available",
      lessons: [prismaInNest]
    },
    {
      slug: "testing",
      title: "Testing",
      summary:
        "Unit tests with mocked providers via Test.createTestingModule, and e2e tests with supertest.",
      status: "available",
      lessons: [testingLesson]
    },
    {
      slug: "production",
      title: "API docs and production concerns",
      summary:
        "OpenAPI/Swagger, logging, CORS, rate limiting, and graceful shutdown.",
      status: "available",
      lessons: [productionLesson]
    },
    {
      slug: "final",
      title: "Mini project and final test",
      summary:
        "Build a small authenticated REST API with validation, persistence, and tests.",
      status: "available",
      lessons: [nestjsFinal]
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Aggregation + lookup helpers                                        */
/* ------------------------------------------------------------------ */

export const courseTracks: CourseTrack[] = [typescriptTrack, nextjsTrack, nestjsTrack];

export function getTrack(slug: TrackSlug): CourseTrack | undefined {
  return courseTracks.find((track) => track.slug === slug);
}

export function getModule(trackSlug: TrackSlug, moduleSlug: string): LearningModule | undefined {
  return getTrack(trackSlug)?.modules.find((learningModule) => learningModule.slug === moduleSlug);
}

export function getLesson(
  trackSlug: TrackSlug,
  moduleSlug: string,
  lessonSlug: string,
): Lesson | undefined {
  return getModule(trackSlug, moduleSlug)?.lessons.find((lesson) => lesson.slug === lessonSlug);
}

export interface LocatedLesson {
  location: LessonLocation;
  lessonId: string;
  lesson: Lesson;
  track: CourseTrack;
  module: LearningModule;
}

/** Every lesson across every track, in curriculum order. */
export function flattenLessons(): LocatedLesson[] {
  const located: LocatedLesson[] = [];

  for (const track of courseTracks) {
    for (const learningModule of track.modules) {
      for (const lesson of learningModule.lessons) {
        const location: LessonLocation = {
          lessonSlug: lesson.slug,
          moduleSlug: learningModule.slug,
          trackSlug: track.slug,
        };

        located.push({
          lesson,
          lessonId: toLessonId(location),
          location,
          module: learningModule,
          track,
        });
      }
    }
  }

  return located;
}

/** The lesson that precedes/follows the given one in curriculum order. */
export function getAdjacentLessons(location: LessonLocation): {
  previous: LocatedLesson | null;
  next: LocatedLesson | null;
} {
  const all = flattenLessons();
  const targetId = toLessonId(location);
  const index = all.findIndex((entry) => entry.lessonId === targetId);

  if (index === -1) {
    return { next: null, previous: null };
  }

  return {
    next: index < all.length - 1 ? all[index + 1] : null,
    previous: index > 0 ? all[index - 1] : null,
  };
}

/** Ids of the lesson's type-challenge blocks, in order. */
export function challengeIdsFor(lessonId: string, lesson: Lesson): string[] {
  return lesson.blocks
    .filter((block) => block.interactive?.kind === "type-challenge")
    .map((block) => toChallengeId(lessonId, block.id));
}

let catalogCache: LessonCatalog | null = null;

/** Lesson XP and challenge ids keyed by lesson id, for the shared completion rules. */
export function getLessonCatalog(): LessonCatalog {
  if (!catalogCache) {
    const catalog: LessonCatalog = {};

    for (const entry of flattenLessons()) {
      catalog[entry.lessonId] = { challengeIds: challengeIdsFor(entry.lessonId, entry.lesson), xp: entry.lesson.xp };
    }

    catalogCache = catalog;
  }

  return catalogCache;
}

export function findLessonById(lessonId: string): LocatedLesson | undefined {
  return flattenLessons().find((entry) => entry.lessonId === lessonId);
}

/** Resolve a `"<lessonId>/<questionId>"` key to its question. */
export function findQuestionByKey(questionKey: string): { located: LocatedLesson; question: QuizQuestion } | undefined {
  const parsed = parseQuestionKey(questionKey);
  const located = parsed ? findLessonById(parsed.lessonId) : undefined;
  const question = located?.lesson.quiz.find((item) => item.id === parsed?.questionId);

  return located && question ? { located, question } : undefined;
}

/** Total XP available across the whole curriculum: every quiz plus every challenge. */
export function totalCurriculumXp(): number {
  return Object.values(getLessonCatalog()).reduce(
    (sum, entry) => sum + entry.xp + entry.challengeIds.length * challengeXp(entry.xp, entry.challengeIds.length),
    0,
  );
}

/* ------------------------------------------------------------------ */
/* Socratic tutor                                                      */
/* ------------------------------------------------------------------ */

const skillsCache = new Map<TrackSlug, TutorSkill[]>();

/** One skill per chapter, in teaching order. The final chapter is the assessment, not a skill. */
export function getTutorSkills(trackSlug: TrackSlug): TutorSkill[] {
  let skills = skillsCache.get(trackSlug);

  if (!skills) {
    skills = buildSkills(trackSlug, getTrack(trackSlug)?.modules ?? []);
    skillsCache.set(trackSlug, skills);
  }

  return skills;
}

export function getAllTutorSkills(): TutorSkill[] {
  return courseTracks.flatMap((track) => getTutorSkills(track.slug));
}

/* ------------------------------------------------------------------ */
/* Guided project paths                                                */
/* ------------------------------------------------------------------ */

export const miniProjectPath: ProjectPath = {
  slug: "progress-tracker",
  title: "Full-stack progress tracker",
  summary:
    "Tie the three tracks together: a Next.js UI, a NestJS API, and shared TypeScript types saving a learner's progress end to end.",
  level: "Full-stack",
  steps: [
    {
      title: "Model the data with shared types",
      detail: "Define the lesson and progress shapes once in packages/shared so the web and api agree.",
      reinforces: ["typescript:foundations:arrays-and-objects"],
    },
    {
      title: "Build the lesson UI in Next.js",
      detail: "Render a lesson from content with a server component and add an interactive quiz client component.",
      reinforces: ["nextjs:app-router:server-and-client"],
    },
    {
      title: "Expose a progress API in NestJS",
      detail: "Create a controller and service that save and read quiz attempts.",
      reinforces: ["nestjs:building-blocks:controllers-and-services"],
    },
    {
      title: "Protect it with auth",
      detail: "Issue a token on login and attach it to API calls so progress is tied to the signed-in learner.",
      reinforces: ["nextjs:auth-and-sessions:sessions"],
    },
  ],
};

export const projectPaths: ProjectPath[] = [miniProjectPath];

/* ------------------------------------------------------------------ */
/* Back-compat helper used by the original loops page                  */
/* ------------------------------------------------------------------ */

export function getTypescriptLoopsLesson(): Lesson | undefined {
  return getLesson("typescript", "foundations", "loops");
}
