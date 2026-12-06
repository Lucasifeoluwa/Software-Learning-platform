import type { Lesson } from "@software-learning/shared";
import { code } from "./code.ts";

/*
 * Next.js lessons, written against the Next.js 16 docs that ship in
 * node_modules/next/dist/docs (Cache Components, `use cache`, proxy.ts,
 * Promise-based params, error.tsx `retry`).
 *
 * Challenges can't run JSX or real Next.js, so each prelude declares a
 * trimmed-down version of the real API signatures. The typing problems are
 * the same ones you hit in a real app.
 */

/* ------------------------------------------------------------------ */
/* Layouts and special files                                           */
/* ------------------------------------------------------------------ */

export const layoutsAndSpecialFiles: Lesson = {
  slug: "layouts-loading-and-errors",
  title: "Layouts, loading, errors, and not-found",
  eyebrow: "Special files",
  durationMinutes: 22,
  xp: 150,
  status: "available",
  summary:
    "Each route segment can have a layout, a loading state, an error boundary, and a 404. Learn how they nest, and type pages and error boundaries the way Next.js 16 expects.",
  blocks: [
    {
      id: "layouts",
      kind: "code",
      title: "Layouts wrap and persist",
      body:
        "A `layout.tsx` wraps every page below it and keeps its state when you navigate between those pages. Layouts nest: the root layout wraps the dashboard layout, which wraps the page.",
      code: code`
// app/dashboard/layout.tsx
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <section>
      <DashboardNav />   {/* stays mounted between dashboard pages */}
      {children}
    </section>
  );
}
`
    },
    {
      id: "file-stack",
      kind: "visual",
      title: "How the special files nest",
      body:
        "For one route segment, Next.js composes the files in a fixed order. Walk through it from the outside in.",
      visual: {
        kind: "loop-flow",
        caption: "layout › error boundary › loading (Suspense) › not-found › page",
        steps: [
          { label: "layout.tsx", detail: "Outermost. Stays mounted between pages, so it isn't re-rendered on navigation." },
          { label: "error.tsx", detail: "An error boundary around everything below it. Must be a client component." },
          { label: "loading.tsx", detail: "Becomes a <Suspense> fallback. Shows instantly while the page's async work streams in." },
          { label: "not-found.tsx", detail: "Rendered when the page calls notFound()." },
          { label: "page.tsx", detail: "The actual UI for the URL. It can be an async server component." }
        ]
      }
    },
    {
      id: "params",
      kind: "code",
      title: "params is a Promise",
      body:
        "Since Next.js 15, `params` and `searchParams` are Promises, so you `await` them. Next generates global helpers like `PageProps<\"/lessons/[slug]\">` that type them from your folder names.",
      code: code`
// app/lessons/[slug]/page.tsx
export default async function LessonPage(props: PageProps<"/lessons/[slug]">) {
  const { slug } = await props.params;
  const lesson = await getLesson(slug);
  if (!lesson) notFound(); // returns never, shows not-found.tsx
  return <h1>{lesson.title}</h1>;
}
`
    },
    {
      id: "error-file",
      kind: "code",
      title: "error.tsx gets error and retry",
      body:
        "An error boundary is a client component. In Next.js 16 it receives the `error` (with an optional `digest` you can match against server logs) and a `retry()` function that re-renders the segment. Expected problems, like a failed form validation, should be returned as values instead of thrown.",
      code: code`
"use client";

export default function LessonError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div>
      <p>Couldn't load this lesson.</p>
      <button onClick={() => retry()}>Try again</button>
    </div>
  );
}
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This page uses the pre-Next-15 `params` shape and crashes when a lesson is missing. The error boundary uses the old `reset` prop. Bring both up to Next.js 16.",
      interactive: {
        kind: "type-challenge",
        goal: "Await params, show the 404 for missing lessons, and give the error boundary the Next.js 16 props.",
        prelude: code`
interface Lesson { slug: string; title: string }
declare function getLesson(slug: string): Promise<Lesson | undefined>;

// next/navigation: stops rendering and shows the nearest not-found.tsx.
declare function notFound(): never;
`,
        starter: code`
// app/lessons/[slug]/page.tsx
async function LessonPage({ params }: { params: { slug: string } }) {
  const lesson = await getLesson(params.slug);
  return lesson.title;
}

// app/lessons/[slug]/error.tsx
function LessonError({ error, reset }: { error: Error; reset: () => void }) {
  return "Something went wrong: " + error.message;
}
`,
        checks: code`
type _1 = Expect<Equal<Parameters<typeof LessonPage>[0], { params: Promise<{ slug: string }> }>>;
type _2 = Expect<Equal<ReturnType<typeof LessonPage>, Promise<string>>>;
type _3 = Expect<Equal<Parameters<typeof LessonError>[0], { error: Error & { digest?: string }; retry: () => void }>>;
`,
        hints: [
          "Type params as `Promise<{ slug: string }>` and `const { slug } = await params;`.",
          "`if (!lesson) notFound();` narrows lesson because notFound returns never.",
          "The error boundary's props are `{ error: Error & { digest?: string }; retry: () => void }`."
        ],
        solution: code`
async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = await getLesson(slug);
  if (!lesson) notFound();
  return lesson.title;
}

function LessonError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return "Something went wrong: " + error.message;
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What does loading.tsx become under the hood?",
      choices: ["A route handler", "A <Suspense> fallback for the segment", "A layout", "A server action"],
      answer: "A <Suspense> fallback for the segment",
      explanation: "Next wraps the page in Suspense with loading.tsx as the fallback, so it shows immediately."
    },
    {
      id: "q2",
      prompt: "Which statement about error.tsx is true in Next.js 16?",
      choices: [
        "It must be a server component",
        "It's a client component that receives error and retry",
        "It handles 404s",
        "It replaces the root layout"
      ],
      answer: "It's a client component that receives error and retry",
      explanation: "Error boundaries run on the client. retry() re-renders the segment."
    },
    {
      id: "q3",
      prompt: "Why does a layout's state survive navigation between sibling pages?",
      choices: [
        "Layouts are cached in localStorage",
        "Only the changed segment re-renders; the shared layout stays mounted",
        "Layouts are client components",
        "It doesn't"
      ],
      answer: "Only the changed segment re-renders; the shared layout stays mounted",
      explanation: "That's also why auth checks that only live in a layout aren't enough: it won't re-run on every navigation."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Data fetching and streaming                                         */
/* ------------------------------------------------------------------ */

export const fetchingAndStreaming: Lesson = {
  slug: "server-fetching-and-streaming",
  title: "Fetching on the server and streaming",
  eyebrow: "Data fetching",
  durationMinutes: 22,
  xp: 160,
  status: "available",
  summary:
    "Server components fetch data directly, with no useEffect or loading flags. Avoid waterfalls, stream slow parts with Suspense, and handle searchParams safely.",
  blocks: [
    {
      id: "direct",
      kind: "code",
      title: "Async components fetch directly",
      body:
        "A server component can be `async` and await a database query or `fetch` right in its body. The data never reaches the browser as JavaScript, only the rendered result.",
      code: code`
export default async function LessonsPage() {
  const lessons = await db.lesson.findMany(); // runs on the server
  return <LessonList lessons={lessons} />;
}
`
    },
    {
      id: "waterfall",
      kind: "code",
      title: "Avoid request waterfalls",
      body:
        "Two awaits in a row means the second request waits for the first. Start independent work together with `Promise.all`.",
      code: code`
// Waterfall: ~400ms + ~300ms
const user = await getUser();
const lessons = await getLessons();

// Parallel: ~400ms
const [user2, lessons2] = await Promise.all([getUser(), getLessons()]);
`
    },
    {
      id: "streaming",
      kind: "code",
      title: "Stream the slow part",
      body:
        "Wrap a slow component in `<Suspense>`. The rest of the page (and the fallback) is sent immediately, and the slow part streams in when it's ready. With Cache Components on, anything that reads request data (cookies, headers, searchParams) or uncached data should sit inside a Suspense boundary.",
      code: code`
export default function Dashboard() {
  return (
    <>
      <h1>Dashboard</h1>
      <Suspense fallback={<p>Loading your progress…</p>}>
        <ProgressSummary />   {/* async, slow */}
      </Suspense>
    </>
  );
}
`
    },
    {
      id: "search-params",
      kind: "concept",
      title: "searchParams values can be arrays",
      body:
        "`?tag=a&tag=b` gives `tag: [\"a\", \"b\"]`, and a missing key gives `undefined`. The type is `string | string[] | undefined`, so normalise it before you use it. Reading searchParams also makes the page dynamic, because it depends on the request."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This search page assumes `q` is always a string and fetches in a waterfall. Write a helper that normalises a search param, then run the two independent requests in parallel.",
      interactive: {
        kind: "type-challenge",
        goal: "Type firstValue, normalise q and page, and fetch with Promise.all.",
        prelude: code`
interface Lesson { slug: string; title: string }
interface User { id: string; name: string }
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

declare function searchLessons(query: string, page: number): Promise<Lesson[]>;
declare function getCurrentUser(): Promise<User>;
`,
        starter: code`
// The first value of a search param (they can repeat: ?tag=a&tag=b).
function firstValue(value) {
  return value;
}

// app/search/page.tsx
async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, page } = await searchParams;
  const user = await getCurrentUser();
  const results = await searchLessons(q, Number(page));
  return \`\${user.name}: \${results.length} results\`;
}
`,
        checks: code`
type _1 = Expect<Equal<typeof firstValue, (value: string | string[] | undefined) => string | undefined>>;
type _2 = Expect<Equal<ReturnType<typeof SearchPage>, Promise<string>>>;
`,
        hints: [
          "`Array.isArray(value) ? value[0] : value` handles both shapes.",
          "Default the values: `firstValue(q) ?? \"\"` and `Number(firstValue(page) ?? \"1\")`.",
          "`const [user, results] = await Promise.all([getCurrentUser(), searchLessons(query, pageNumber)]);`"
        ],
        solution: code`
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, page } = await searchParams;
  const query = firstValue(q) ?? "";
  const pageNumber = Number(firstValue(page) ?? "1");
  const [user, results] = await Promise.all([getCurrentUser(), searchLessons(query, pageNumber)]);
  return \`\${user.name}: \${results.length} results\`;
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "In a server component, how should you load data?",
      choices: [
        "useEffect + useState",
        "Make the component async and await the data directly",
        "Only through a route handler",
        "With localStorage"
      ],
      answer: "Make the component async and await the data directly",
      explanation: "Server components run on the server and can await data in their body."
    },
    {
      id: "q2",
      prompt: "What does wrapping a slow component in <Suspense> achieve?",
      choices: [
        "It caches the component forever",
        "The rest of the page and the fallback are sent first, and the slow part streams in later",
        "It moves the component to the client",
        "It retries failed requests"
      ],
      answer: "The rest of the page and the fallback are sent first, and the slow part streams in later",
      explanation: "Streaming means users see the page shell immediately."
    },
    {
      id: "q3",
      prompt: "What's the type of a searchParams value?",
      choices: ["string", "string | undefined", "string | string[] | undefined", "unknown"],
      answer: "string | string[] | undefined",
      explanation: "Keys can repeat (giving an array) or be missing."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Caching                                                             */
/* ------------------------------------------------------------------ */

export const cachingLesson: Lesson = {
  slug: "use-cache-and-revalidation",
  title: "use cache, cacheLife, and revalidation",
  eyebrow: "Caching",
  durationMinutes: 28,
  xp: 190,
  status: "available",
  summary:
    "Caching is the hardest part of the App Router. Learn Cache Components: mark work as cacheable with `use cache`, set its lifetime, tag it, and invalidate it after a mutation.",
  blocks: [
    {
      id: "enable",
      kind: "code",
      title: "Turn on Cache Components",
      body:
        "In Next.js 16 caching is opt-in: nothing is cached unless you say so. Enable the model in next.config.ts, then mark functions or components with the `use cache` directive. Cached functions must be async, and their arguments become part of the cache key.",
      code: code`
// next.config.ts
const nextConfig: NextConfig = {
  cacheComponents: true,
};
`
    },
    {
      id: "use-cache",
      kind: "code",
      title: "Data-level and UI-level caching",
      body:
        "Put `\"use cache\"` at the top of a function body to cache its result, or at the top of a component to cache its rendered output. Always pair it with `cacheLife` so the lifetime is explicit. The presets are seconds, minutes, hours, days, weeks, and max.",
      code: code`
import { cacheLife, cacheTag } from "next/cache";

export async function getLessons() {
  "use cache";
  cacheLife("hours");
  cacheTag("lessons");
  return db.lesson.findMany();
}
`
    },
    {
      id: "invalidate",
      kind: "code",
      title: "Invalidate after a mutation",
      body:
        "`revalidateTag(tag, \"max\")` marks tagged entries stale. Visitors keep getting the old content while fresh content generates in the background (stale-while-revalidate). `updateTag(tag)` expires the entry immediately, so the user who made the change sees it right away. It only works in server actions. `revalidatePath` invalidates a route. The one-argument `revalidateTag(tag)` is deprecated.",
      code: code`
"use server";
export async function renameLesson(slug: string, title: string) {
  await db.lesson.update({ where: { slug }, data: { title } });
  updateTag(\`lesson:\${slug}\`);     // the editor sees the change now
  revalidateTag("lessons", "max");  // lists refresh in the background
}
`
    },
    {
      id: "runtime",
      kind: "concept",
      title: "Request data stays outside the cache",
      body:
        "`cookies()`, `headers()`, and `searchParams` are different on every request, so they can't be read inside a `use cache` scope. Read them outside and pass the values you need in as arguments, which then become part of the cache key. Components that read request data should sit inside a `<Suspense>` boundary so the rest of the page can still be prerendered."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Cache tags are plain strings, so a typo in one place silently breaks invalidation. Give tags a real type, fix the invalid cacheLife profile, and use the two-argument revalidateTag.",
      interactive: {
        kind: "type-challenge",
        goal: "Type CacheTag as \"lessons\" | `lesson:${string}`, build tags that fit it, and fix the cache calls.",
        prelude: code`
type CacheLifeProfile = "default" | "seconds" | "minutes" | "hours" | "days" | "weeks" | "max";
declare function cacheLife(profile: CacheLifeProfile | { stale?: number; revalidate?: number; expire?: number }): void;
declare function cacheTag(...tags: string[]): void;
declare function revalidateTag(tag: string, profile: CacheLifeProfile | { expire?: number }): void;
declare function updateTag(tag: string): void;

interface Lesson { slug: string; title: string }
declare const db: {
  lessons: {
    findMany(): Promise<Lesson[]>;
    findBySlug(slug: string): Promise<Lesson | null>;
    update(slug: string, data: Partial<Lesson>): Promise<Lesson>;
  };
};
`,
        starter: code`
// Every cache tag in the app.
type CacheTag = string;

const tags = {
  allLessons: "lessons",
  lesson: (slug: string) => "lesson-" + slug,
};

async function getLessons() {
  "use cache";
  cacheLife("hour");
  cacheTag(tags.allLessons);
  return db.lessons.findMany();
}

async function getLesson(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(tags.lesson(slug));
  return db.lessons.findBySlug(slug);
}

// A server action that runs after an admin renames a lesson.
async function renameLesson(slug: string, title: string) {
  "use server";
  await db.lessons.update(slug, { title });
  updateTag(tags.lesson(slug));
  revalidateTag(tags.allLessons);
}
`,
        checks: code`
type _1 = Expect<Equal<CacheTag, "lessons" | \`lesson:\${string}\`>>;
type _2 = Expect<Equal<ReturnType<typeof tags.lesson>, \`lesson:\${string}\`>>;
const _all: CacheTag = tags.allLessons;

// @ts-expect-error: lesson tags use the "lesson:" prefix
const _wrong: CacheTag = "lesson-loops";
`,
        hints: [
          "`type CacheTag = \"lessons\" | \`lesson:${string}\`;` uses a template literal type.",
          "`as const` on the tags object keeps \"lessons\" literal. Give `lesson` an explicit return type and build it with a template string.",
          "The presets are seconds, minutes, hours, days, weeks, and max. revalidateTag now needs a profile: use \"max\"."
        ],
        solution: code`
type CacheTag = "lessons" | \`lesson:\${string}\`;

const tags = {
  allLessons: "lessons",
  lesson: (slug: string): \`lesson:\${string}\` => \`lesson:\${slug}\`,
} as const;

async function getLessons() {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.allLessons);
  return db.lessons.findMany();
}

async function getLesson(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(tags.lesson(slug));
  return db.lessons.findBySlug(slug);
}

async function renameLesson(slug: string, title: string) {
  "use server";
  await db.lessons.update(slug, { title });
  updateTag(tags.lesson(slug));
  revalidateTag(tags.allLessons, "max");
}
`
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "With Cache Components enabled, what's cached by default?",
      choices: ["Every fetch", "Every page", "Nothing until you add `use cache`", "Only route handlers"],
      answer: "Nothing until you add `use cache`",
      explanation: "Caching is explicit and opt-in in this model."
    },
    {
      id: "q2",
      prompt: "A user edits their own profile in a server action and should see the change immediately. Which call fits?",
      choices: ["revalidateTag(tag, \"max\")", "updateTag(tag)", "cacheLife(\"max\")", "Nothing, it's automatic"],
      answer: "updateTag(tag)",
      explanation: "updateTag expires the entry at once (read-your-own-writes). revalidateTag with max serves stale content while refreshing."
    },
    {
      id: "q3",
      prompt: "How do you use a cookie value in a cached function?",
      choices: [
        "Call cookies() inside the `use cache` function",
        "Read it outside the cached scope and pass it in as an argument",
        "You can't use cookies at all",
        "Put it in cacheTag"
      ],
      answer: "Read it outside the cached scope and pass it in as an argument",
      explanation: "Arguments become part of the cache key, so each value gets its own entry."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Server actions                                                      */
/* ------------------------------------------------------------------ */

export const serverActions: Lesson = {
  slug: "server-actions-and-forms",
  title: "Server actions and forms",
  eyebrow: "Mutations",
  durationMinutes: 24,
  xp: 180,
  status: "available",
  summary:
    "Mutate data with `use server` functions wired straight into forms. Validate FormData, return errors as values for useActionState, and check auth in every action.",
  blocks: [
    {
      id: "use-server",
      kind: "code",
      title: "A server function is called like a normal function",
      body:
        "`\"use server\"` marks an async function that runs on the server. Pass it to a form's `action` and Next handles the request. The form even works before JavaScript has loaded.",
      code: code`
// app/notes/actions.ts
"use server";
export async function createNote(formData: FormData) {
  const title = formData.get("title");
  // ...save, then refresh caches
}

// app/notes/page.tsx
<form action={createNote}>
  <input name="title" />
  <button>Save</button>
</form>
`
    },
    {
      id: "security",
      kind: "concept",
      title: "Every action is a public endpoint",
      body:
        "A server action can be called with a direct POST request, not only from your form. Treat it like an API route: verify the session and the user's permissions inside every action, and validate every field. `FormData.get` returns `string | File | null`, never a guaranteed string."
    },
    {
      id: "action-state",
      kind: "code",
      title: "Return errors as values with useActionState",
      body:
        "For expected failures, like \"title too short\", return a state object instead of throwing. `useActionState` passes the previous state as the first argument and gives you the latest state and a pending flag.",
      code: code`
"use client";
const [state, formAction, isPending] = useActionState(saveNote, { status: "idle" });

return (
  <form action={formAction}>
    <input name="title" />
    {state.status === "error" && <p>{state.message}</p>}
    <button disabled={isPending}>Save</button>
  </form>
);
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This action trusts its input, skips the auth check, and throws for a normal validation failure. Rewrite it to the useActionState signature and return a NoteState in every case.",
      interactive: {
        kind: "type-challenge",
        goal: "Give saveNote the (previous, formData) => Promise<NoteState> signature, validate title, and check the session.",
        prelude: code`
interface File { name: string; size: number }
interface FormData { get(name: string): string | File | null }

type NoteState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "saved"; id: string };

declare function verifySession(): Promise<{ userId: string } | null>;
declare function updateTag(tag: string): void;
declare const db: { note: { create(data: { title: string; userId: string }): Promise<{ id: string }> } };
`,
        starter: code`
// Used as: useActionState(saveNote, { status: "idle" })
async function saveNote(formData: FormData) {
  "use server";
  const session = await verifySession();
  const title = formData.get("title");
  if (title.length < 3) {
    throw new Error("Title is too short");
  }
  const note = await db.note.create({ title, userId: session.userId });
  updateTag("notes");
  return note.id;
}
`,
        checks: code`
type _1 = Expect<Equal<typeof saveNote, (previous: NoteState, formData: FormData) => Promise<NoteState>>>;
`,
        hints: [
          "Add `previous: NoteState` as the first parameter and `: Promise<NoteState>` as the return type.",
          "If there's no session, return `{ status: \"error\", message: \"Please sign in\" }`.",
          "`typeof title !== \"string\"` rules out both null and File before you check the length."
        ],
        solution: code`
async function saveNote(previous: NoteState, formData: FormData): Promise<NoteState> {
  "use server";
  const session = await verifySession();
  if (!session) {
    return { status: "error", message: "Please sign in" };
  }

  const title = formData.get("title");
  if (typeof title !== "string" || title.trim().length < 3) {
    return { status: "error", message: "Title must be at least 3 characters" };
  }

  const note = await db.note.create({ title: title.trim(), userId: session.userId });
  updateTag("notes");
  return { status: "saved", id: note.id };
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why must every server action check the session itself?",
      choices: [
        "It doesn't, the page already checked",
        "Actions can be called by direct POST requests, not just your UI",
        "To make it faster",
        "Next requires it to compile"
      ],
      answer: "Actions can be called by direct POST requests, not just your UI",
      explanation: "Treat each action like a public API endpoint."
    },
    {
      id: "q2",
      prompt: "What does FormData.get(\"title\") return?",
      choices: ["string", "string | undefined", "string | File | null", "unknown"],
      answer: "string | File | null",
      explanation: "A field may be missing (null) or a file upload."
    },
    {
      id: "q3",
      prompt: "With useActionState, how should a validation error be reported?",
      choices: ["throw new Error()", "Return it as part of the state", "console.log it", "redirect to /error"],
      answer: "Return it as part of the state",
      explanation: "Expected errors are values. Throwing is for unexpected failures, which go to error.tsx."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Route handlers and proxy                                            */
/* ------------------------------------------------------------------ */

export const routeHandlersAndProxy: Lesson = {
  slug: "route-handlers-and-proxy",
  title: "Route handlers and proxy.ts",
  eyebrow: "Request handling",
  durationMinutes: 22,
  xp: 160,
  status: "available",
  summary:
    "Build HTTP endpoints with route.ts using standard Request and Response objects, validate untrusted JSON, and run logic before requests with proxy.ts (formerly middleware).",
  blocks: [
    {
      id: "route-ts",
      kind: "code",
      title: "route.ts exports one function per HTTP method",
      body:
        "A `route.ts` file turns its folder into an endpoint. Export `GET`, `POST`, and so on. They use the web-standard `Request` and `Response`. Dynamic segments arrive as a Promise in the second argument, typed by the global `RouteContext` helper.",
      code: code`
// app/api/lessons/[slug]/route.ts
export async function GET(_request: Request, ctx: RouteContext<"/api/lessons/[slug]">) {
  const { slug } = await ctx.params;
  const lesson = await getLesson(slug);
  if (!lesson) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(lesson);
}
`
    },
    {
      id: "when",
      kind: "concept",
      title: "Route handler or server action?",
      body:
        "Use a server action for mutations triggered by your own UI. Use a route handler for anything called from outside your React tree, like webhooks, mobile apps, or other services, and for non-HTML responses like JSON feeds or files. Route handlers aren't cached by default."
    },
    {
      id: "proxy",
      kind: "code",
      title: "proxy.ts runs before the route",
      body:
        "In Next.js 16, middleware was renamed to proxy. One `proxy.ts` at the project root can redirect, rewrite, or set headers before a request reaches the route. It's good for quick optimistic checks (is there a session cookie at all?), but not for slow data fetching or as your only auth check.",
      code: code`
// proxy.ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
}

export const config = { matcher: ["/dashboard/:path*"] };
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "The GET handler uses the old params shape and returns `null` for a missing lesson. The POST handler reads fields off unknown JSON. Fix both: return a 404 and a 400 where they belong, and validate the body with a type guard.",
      interactive: {
        kind: "type-challenge",
        goal: "Use RouteContext params, return 404/400 responses, and validate the POST body with isProgressInput.",
        prelude: code`
interface Request { url: string; json(): Promise<unknown> }
interface Response { status: number }
declare const Response: { json(data: unknown, init?: { status?: number }): Response };

// Simplified. The real helper takes the route literal: RouteContext<"/api/lessons/[slug]">.
type RouteContext<Params> = { params: Promise<Params> };

interface ProgressInput { lessonId: string; score: number }
declare function saveProgress(input: ProgressInput): Promise<{ id: string }>;
declare function findLesson(slug: string): Promise<{ slug: string; title: string } | null>;
`,
        starter: code`
// app/api/lessons/[slug]/route.ts
async function GET(request: Request, context: { params: { slug: string } }) {
  const lesson = await findLesson(context.params.slug);
  return Response.json(lesson);
}

// app/api/progress/route.ts
async function POST(request: Request) {
  const body = await request.json();
  const saved = await saveProgress({ lessonId: body.lessonId, score: body.score });
  return Response.json(saved, { status: 201 });
}
`,
        checks: code`
type _1 = Expect<Equal<Parameters<typeof GET>[1], RouteContext<{ slug: string }>>>;
type _2 = Expect<Equal<typeof isProgressInput, (value: unknown) => value is ProgressInput>>;
type _3 = Expect<Equal<ReturnType<typeof POST>, Promise<Response>>>;
`,
        hints: [
          "Type the context as `RouteContext<{ slug: string }>` and `const { slug } = await context.params;`.",
          "Write `function isProgressInput(value: unknown): value is ProgressInput` that checks for an object with a string lessonId and a number score.",
          "Return `Response.json({ error: \"Invalid body\" }, { status: 400 })` when the guard fails."
        ],
        solution: code`
async function GET(request: Request, context: RouteContext<{ slug: string }>) {
  const { slug } = await context.params;
  const lesson = await findLesson(slug);
  if (!lesson) {
    return Response.json({ error: "Lesson not found" }, { status: 404 });
  }
  return Response.json(lesson);
}

function isProgressInput(value: unknown): value is ProgressInput {
  return (
    typeof value === "object" &&
    value !== null &&
    "lessonId" in value &&
    typeof value.lessonId === "string" &&
    "score" in value &&
    typeof value.score === "number"
  );
}

async function POST(request: Request) {
  const body = await request.json();
  if (!isProgressInput(body)) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  const saved = await saveProgress(body);
  return Response.json(saved, { status: 201 });
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "What is proxy.ts in Next.js 16?",
      choices: [
        "A new name for middleware: code that runs before a request completes",
        "A reverse proxy server",
        "A route handler",
        "A caching layer"
      ],
      answer: "A new name for middleware: code that runs before a request completes",
      explanation: "Same functionality as middleware, with a clearer name."
    },
    {
      id: "q2",
      prompt: "A payment provider needs to POST webhooks to your app. What do you build?",
      choices: ["A server action", "A route handler (route.ts)", "A layout", "A proxy redirect"],
      answer: "A route handler (route.ts)",
      explanation: "External callers need a real HTTP endpoint."
    },
    {
      id: "q3",
      prompt: "Is a cookie check in proxy.ts enough to protect your data?",
      choices: [
        "Yes",
        "No. It's an optimistic check; verify the session where the data is read or changed too",
        "Only on Vercel",
        "Only for GET requests"
      ],
      answer: "No. It's an optimistic check; verify the session where the data is read or changed too",
      explanation: "Keep authoritative checks next to the data access."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Auth, part 2                                                        */
/* ------------------------------------------------------------------ */

export const serverSideAuth: Lesson = {
  slug: "server-side-auth",
  title: "Server-side auth and the data access layer",
  eyebrow: "Auth",
  durationMinutes: 24,
  xp: 180,
  status: "available",
  summary:
    "Where a session should live, why layouts and proxy aren't enough, and how one verifySession() function guards every server component, action, and route.",
  blocks: [
    {
      id: "storage",
      kind: "concept",
      title: "Cookie session or bearer token?",
      body:
        "An httpOnly cookie is sent automatically and can't be read by JavaScript, so a script injected by an XSS bug can't steal it. A bearer token in localStorage (what this platform does today) is simpler when the API lives on another origin, like our NestJS API, but any script on the page can read it. Many apps pair an httpOnly session cookie on the Next.js side with server-to-server calls to the API."
    },
    {
      id: "dal",
      kind: "code",
      title: "One data access layer",
      body:
        "Put session reading in one server-only function and call it everywhere data is read or changed. React's `cache()` deduplicates it within a single request, so calling it in five components costs one lookup.",
      code: code`
// lib/dal.ts
import "server-only";
import { cache } from "react";

export const verifySession = cache(async () => {
  const token = (await cookies()).get("session")?.value;
  const session = token ? await decrypt(token) : null;
  if (!session) redirect("/sign-in");
  return session;
});
`
    },
    {
      id: "where",
      kind: "concept",
      title: "Check close to the data",
      body:
        "Layouts don't re-render on every navigation, and proxy only does optimistic checks. Call verifySession() in each server component that loads private data, in every server action, and in every route handler. Authorization (is this user allowed?) belongs there too, not just authentication."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "This verifySession assumes the cookie exists and that the decoded payload is a Session. Handle the missing cookie, validate the payload with a type guard, and send anonymous users to /sign-in.",
      interactive: {
        kind: "type-challenge",
        goal: "Make verifySession safe: no cookie or a bad payload redirects to /sign-in.",
        prelude: code`
interface Session { userId: string; role: "learner" | "admin" }
interface CookieStore { get(name: string): { value: string } | undefined }

declare function cookies(): Promise<CookieStore>;
// Verifies the signature and expiry. Returns the decoded payload, or null.
declare function decrypt(token: string): Promise<unknown>;
declare function redirect(path: string): never;
`,
        starter: code`
async function verifySession(): Promise<Session> {
  const token = (await cookies()).get("session").value;
  const payload = await decrypt(token);
  return payload;
}

async function requireAdmin(): Promise<Session> {
  const session = await verifySession();
  if (session.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
}
`,
        checks: code`
type _1 = Expect<Equal<typeof isSession, (value: unknown) => value is Session>>;
type _2 = Expect<Equal<ReturnType<typeof verifySession>, Promise<Session>>>;
`,
        hints: [
          "`(await cookies()).get(\"session\")?.value` is `string | undefined`. Redirect when it's missing.",
          "Write `isSession(value: unknown): value is Session`. Check userId is a string and role is \"learner\" or \"admin\".",
          "redirect returns never, so after `if (!isSession(payload)) redirect(\"/sign-in\");` the payload is a Session."
        ],
        solution: code`
function isSession(value: unknown): value is Session {
  return (
    typeof value === "object" &&
    value !== null &&
    "userId" in value &&
    typeof value.userId === "string" &&
    "role" in value &&
    (value.role === "learner" || value.role === "admin")
  );
}

async function verifySession(): Promise<Session> {
  const token = (await cookies()).get("session")?.value;
  if (!token) redirect("/sign-in");
  const payload = await decrypt(token);
  if (!isSession(payload)) redirect("/sign-in");
  return payload;
}

async function requireAdmin(): Promise<Session> {
  const session = await verifySession();
  if (session.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why isn't an auth check in a layout enough?",
      choices: [
        "Layouts can't read cookies",
        "Layouts don't re-render on every navigation, and actions and route handlers bypass them",
        "Layouts are client components",
        "It is enough"
      ],
      answer: "Layouts don't re-render on every navigation, and actions and route handlers bypass them",
      explanation: "Check in the components, actions, and handlers that actually touch the data."
    },
    {
      id: "q2",
      prompt: "What's the main advantage of an httpOnly cookie over a token in localStorage?",
      choices: [
        "It's bigger",
        "JavaScript can't read it, so an XSS bug can't steal it",
        "It never expires",
        "It works without HTTPS"
      ],
      answer: "JavaScript can't read it, so an XSS bug can't steal it",
      explanation: "httpOnly keeps the credential out of reach of page scripts."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Metadata and assets                                                 */
/* ------------------------------------------------------------------ */

export const metadataAndAssets: Lesson = {
  slug: "metadata-images-and-fonts",
  title: "Metadata, images, and fonts",
  eyebrow: "Polish",
  durationMinutes: 18,
  xp: 140,
  status: "available",
  summary:
    "Give every page a proper title, description, and share card, then load images and fonts without layout shift.",
  blocks: [
    {
      id: "static",
      kind: "code",
      title: "Static metadata and title templates",
      body:
        "Export a `metadata` object from a layout or page (server components only). A title template in the root layout lets child pages set just their own part.",
      code: code`
// app/layout.tsx
export const metadata: Metadata = {
  title: { default: "Software Learning", template: "%s · Software Learning" },
  description: "Learn TypeScript, Next.js, and NestJS by doing.",
};
// A page with title "Generics" renders "Generics · Software Learning".
`
    },
    {
      id: "generate",
      kind: "code",
      title: "generateMetadata for dynamic pages",
      body:
        "When the title depends on data, export an async `generateMetadata`. It receives the same Promise-based params as the page. Requests are deduplicated, so the page and the metadata can both call getLesson without fetching twice.",
      code: code`
export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await getLesson(slug);
  return { title: lesson?.title ?? "Lesson not found" };
}
`
    },
    {
      id: "og",
      kind: "concept",
      title: "Share images",
      body:
        "Add an `opengraph-image.png` next to a page, or generate one with `opengraph-image.tsx` and `ImageResponse`. Next.js writes the meta tags for you."
    },
    {
      id: "image-font",
      kind: "code",
      title: "next/image and next/font",
      body:
        "`<Image>` resizes, lazy-loads, and reserves space with width and height (or `fill`) so the page doesn't jump. For the main image above the fold, use `loading=\"eager\"` or `fetchPriority=\"high\"`. The old `priority` prop is replaced by `preload` in Next.js 16. `next/font` self-hosts fonts at build time, which avoids layout shift and extra requests to Google.",
      code: code`
import Image from "next/image";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

<Image src="/hero.png" alt="Learner dashboard" width={1200} height={630} fetchPriority="high" />
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "The root title template is missing its default, generateMetadata uses the old params shape and crashes on a missing lesson, and the share image has the wrong shape.",
      interactive: {
        kind: "type-challenge",
        goal: "Make the layout metadata satisfy Metadata and fix generateMetadata.",
        prelude: code`
// A trimmed-down version of Next's Metadata type.
interface Metadata {
  title?: string | { default: string; template: string } | { absolute: string };
  description?: string;
  openGraph?: {
    title?: string;
    description?: string;
    images?: { url: string; width?: number; height?: number; alt?: string }[];
  };
}

interface Lesson { slug: string; title: string; summary: string }
declare function getLesson(slug: string): Promise<Lesson | null>;
`,
        starter: code`
// app/layout.tsx
const metadata = {
  title: { template: "%s · Software Learning" },
  description: "Learn TypeScript, Next.js, and NestJS by doing.",
} satisfies Metadata;

// app/learn/[slug]/page.tsx
async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const lesson = await getLesson(params.slug);
  return {
    title: lesson.title,
    description: lesson.summary,
    openGraph: { images: "/og/" + params.slug + ".png" },
  };
}
`,
        checks: code`
type _1 = Expect<Equal<Parameters<typeof generateMetadata>[0], { params: Promise<{ slug: string }> }>>;
const _layout: Metadata = metadata;
`,
        hints: [
          "A title template needs a `default` too, for pages that don't set a title.",
          "Await params, and return `{ title: \"Lesson not found\" }` when getLesson gives null.",
          "`images` is an array of objects: `[{ url: \`/og/${slug}.png\`, width: 1200, height: 630 }]`."
        ],
        solution: code`
const metadata = {
  title: { default: "Software Learning", template: "%s · Software Learning" },
  description: "Learn TypeScript, Next.js, and NestJS by doing.",
} satisfies Metadata;

async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lesson = await getLesson(slug);
  if (!lesson) {
    return { title: "Lesson not found" };
  }
  return {
    title: lesson.title,
    description: lesson.summary,
    openGraph: { images: [{ url: \`/og/\${slug}.png\`, width: 1200, height: 630, alt: lesson.title }] },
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
      prompt: "With template \"%s · Software Learning\", what title does a page with title \"Generics\" get?",
      choices: ["Generics", "Software Learning", "Generics · Software Learning", "%s · Generics"],
      answer: "Generics · Software Learning",
      explanation: "%s is replaced with the child page's title."
    },
    {
      id: "q2",
      prompt: "Why give <Image> a width and height?",
      choices: [
        "To crop the file on disk",
        "So the browser reserves space and the layout doesn't shift while it loads",
        "It's only for SEO",
        "To disable lazy loading"
      ],
      answer: "So the browser reserves space and the layout doesn't shift while it loads",
      explanation: "Known dimensions prevent cumulative layout shift."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Deployment                                                          */
/* ------------------------------------------------------------------ */

export const deployment: Lesson = {
  slug: "deploying-nextjs",
  title: "Building, configuring, and deploying",
  eyebrow: "Deployment",
  durationMinutes: 18,
  xp: 140,
  status: "available",
  summary:
    "What `next build` produces, how environment variables really work (and when they're frozen into the bundle), and the ways to ship a Next.js app.",
  blocks: [
    {
      id: "build",
      kind: "concept",
      title: "next build, then next start",
      body:
        "`next build` compiles, type-checks, and prerenders whatever it can. `next start` runs the production server. A Node.js server or a Docker container supports every feature. A static export (`output: \"export\"`) supports only what can be prerendered, so no server actions, request-time rendering, or proxy. `output: \"standalone\"` copies just the files needed to run into `.next/standalone`, which keeps Docker images small."
    },
    {
      id: "env",
      kind: "code",
      title: "Two kinds of environment variables",
      body:
        "Plain variables like `DATABASE_URL` are read on the server at runtime and never sent to the browser. Variables prefixed `NEXT_PUBLIC_` are copied into the client JavaScript at build time. Changing one means rebuilding, and you should never put a secret in one.",
      code: code`
DATABASE_URL=postgres://...          # server only, read at runtime
NEXT_PUBLIC_API_URL=https://api...   # copied into the browser bundle at build time
`
    },
    {
      id: "fail-fast",
      kind: "concept",
      title: "Validate config at startup",
      body:
        "A missing variable should fail loudly when the app boots, not show up later as `undefined` in a SQL connection string. Read and validate every variable in one module and export typed values. This repo deploys three pieces: the Next.js web app, the NestJS API, and Postgres (see docker-compose.yml)."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Every value in `process.env` is `string | undefined`. Write `requireEnv` so missing variables throw at startup, and export a fully typed env object.",
      interactive: {
        kind: "type-challenge",
        goal: "Build env so every field is a definite string or number, with requireEnv throwing on missing values.",
        prelude: code`
declare const process: { env: Record<string, string | undefined> };
declare function connect(databaseUrl: string): void;
`,
        starter: code`
// lib/env.ts
const env = {
  API_URL: process.env.NEXT_PUBLIC_API_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  PORT: process.env.PORT,
};

connect(env.DATABASE_URL);
const port: number = env.PORT;
`,
        checks: code`
type _1 = Expect<Equal<typeof requireEnv, (name: string) => string>>;
type _2 = Expect<Equal<typeof env, { API_URL: string; DATABASE_URL: string; PORT: number }>>;
`,
        hints: [
          "`function requireEnv(name: string): string` reads process.env[name] and throws if it's undefined or empty.",
          "PORT is optional, so default it: `Number(process.env.PORT ?? \"3000\")`."
        ],
        solution: code`
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(\`Missing environment variable \${name}\`);
  }
  return value;
}

const env = {
  API_URL: requireEnv("NEXT_PUBLIC_API_URL"),
  DATABASE_URL: requireEnv("DATABASE_URL"),
  PORT: Number(process.env.PORT ?? "3000"),
};

connect(env.DATABASE_URL);
const port: number = env.PORT;
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "You change NEXT_PUBLIC_API_URL on the server and restart without rebuilding. What does the browser use?",
      choices: [
        "The new value",
        "The old value, because NEXT_PUBLIC_ values are copied in at build time",
        "undefined",
        "It throws"
      ],
      answer: "The old value, because NEXT_PUBLIC_ values are copied in at build time",
      explanation: "Public variables are replaced in the client bundle during next build."
    },
    {
      id: "q2",
      prompt: "Which deployment option doesn't support server actions?",
      choices: ["Node.js server", "Docker", "Static export", "Standalone output"],
      answer: "Static export",
      explanation: "A static export is just files, with no server to run actions."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* Final                                                               */
/* ------------------------------------------------------------------ */

export const nextjsFinal: Lesson = {
  slug: "nextjs-final",
  title: "Final: a notes feature, end to end",
  eyebrow: "Final test",
  durationMinutes: 45,
  xp: 300,
  status: "available",
  summary:
    "One feature that uses the whole track: a cached data function, a page with Promise params, and a secure server action that invalidates the cache. Then the final quiz.",
  blocks: [
    {
      id: "brief",
      kind: "intro",
      title: "The brief",
      body:
        "A notes feature for a lesson page. getNotes is cached and tagged per lesson. The page awaits its params and returns a 404 for unknown lessons. addNote is a server action that checks the session, validates input, writes, calls updateTag, and returns a typed state. Everything you need is declared in the prelude."
    },
    {
      id: "checklist",
      kind: "concept",
      title: "Checklist",
      body:
        "params is a Promise · notFound() for missing data · `use cache` with explicit cacheLife and a tag · session check inside the action · FormData narrowed to string · errors returned as state, not thrown · updateTag for read-your-own-writes."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Final challenge",
      body: "Fix every problem until the compiler and the checks are satisfied.",
      interactive: {
        kind: "type-challenge",
        goal: "Make the notes feature compile and match the Next.js 16 conventions the checks enforce.",
        prelude: code`
interface File { name: string }
interface FormData { get(name: string): string | File | null }
interface Note { id: string; lessonSlug: string; body: string }
interface Lesson { slug: string; title: string }
type NoteState = { status: "idle" } | { status: "error"; message: string } | { status: "added"; note: Note };

declare function cacheLife(profile: "seconds" | "minutes" | "hours" | "days" | "weeks" | "max"): void;
declare function cacheTag(...tags: string[]): void;
declare function updateTag(tag: string): void;
declare function notFound(): never;
declare function verifySession(): Promise<{ userId: string } | null>;
declare const db: {
  lessons: { find(slug: string): Promise<Lesson | null> };
  notes: {
    list(lessonSlug: string): Promise<Note[]>;
    create(data: { lessonSlug: string; body: string; userId: string }): Promise<Note>;
  };
};
`,
        starter: code`
const notesTag = (slug: string) => "notes:" + slug;

async function getNotes(slug: string) {
  "use cache";
  cacheLife("minute");
  cacheTag(notesTag(slug));
  return db.notes.list(slug);
}

async function NotesPage({ params }: { params: { slug: string } }) {
  const lesson = await db.lessons.find(params.slug);
  const notes = await getNotes(params.slug);
  return \`\${lesson.title}: \${notes.length} notes\`;
}

async function addNote(formData: FormData) {
  "use server";
  const session = await verifySession();
  const slug = formData.get("slug");
  const body = formData.get("body");
  const note = await db.notes.create({ lessonSlug: slug, body, userId: session.userId });
  updateTag(notesTag(slug));
  return note;
}
`,
        checks: code`
type _1 = Expect<Equal<Parameters<typeof NotesPage>[0], { params: Promise<{ slug: string }> }>>;
type _2 = Expect<Equal<ReturnType<typeof NotesPage>, Promise<string>>>;
type _3 = Expect<Equal<typeof addNote, (previous: NoteState, formData: FormData) => Promise<NoteState>>>;
type _4 = Expect<Equal<ReturnType<typeof getNotes>, Promise<Note[]>>>;
`,
        hints: [
          "cacheLife presets are plural: \"minutes\".",
          "In the page, await params, then fetch the lesson and notes with Promise.all, and call notFound() if the lesson is missing.",
          "In addNote, return error states for no session and for non-string fields, and return `{ status: \"added\", note }` at the end."
        ],
        solution: code`
const notesTag = (slug: string) => "notes:" + slug;

async function getNotes(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(notesTag(slug));
  return db.notes.list(slug);
}

async function NotesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [lesson, notes] = await Promise.all([db.lessons.find(slug), getNotes(slug)]);
  if (!lesson) notFound();
  return \`\${lesson.title}: \${notes.length} notes\`;
}

async function addNote(previous: NoteState, formData: FormData): Promise<NoteState> {
  "use server";
  const session = await verifySession();
  if (!session) {
    return { status: "error", message: "Please sign in" };
  }
  const slug = formData.get("slug");
  const body = formData.get("body");
  if (typeof slug !== "string" || typeof body !== "string" || body.trim() === "") {
    return { status: "error", message: "Write something first" };
  }
  const note = await db.notes.create({ lessonSlug: slug, body: body.trim(), userId: session.userId });
  updateTag(notesTag(slug));
  return { status: "added", note };
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Which component type can be async and query a database directly?",
      choices: ["Client component", "Server component", "Both", "Neither"],
      answer: "Server component",
      explanation: "Client components run in the browser and can't be async."
    },
    {
      id: "q2",
      prompt: "Where should the `use client` boundary go?",
      choices: [
        "At the root layout, so everything is interactive",
        "As low in the tree as possible, around the parts that need interactivity",
        "In every file",
        "Only in route handlers"
      ],
      answer: "As low in the tree as possible, around the parts that need interactivity",
      explanation: "Everything imported below `use client` ships to the browser."
    },
    {
      id: "q3",
      prompt: "What does revalidateTag(\"lessons\", \"max\") do?",
      choices: [
        "Deletes the lessons table",
        "Marks tagged entries stale and refreshes them in the background, serving stale content meanwhile",
        "Caches lessons forever",
        "Blocks all requests until fresh data is ready"
      ],
      answer: "Marks tagged entries stale and refreshes them in the background, serving stale content meanwhile",
      explanation: "That's stale-while-revalidate."
    },
    {
      id: "q4",
      prompt: "In Next.js 16, how do you read params in a page?",
      choices: ["props.params.slug", "const { slug } = await props.params", "useParams() on the server", "From process.env"],
      answer: "const { slug } = await props.params",
      explanation: "params is a Promise."
    },
    {
      id: "q5",
      prompt: "What file renders when a page calls notFound()?",
      choices: ["error.tsx", "loading.tsx", "not-found.tsx", "layout.tsx"],
      answer: "not-found.tsx",
      explanation: "The nearest not-found.tsx up the tree renders."
    },
    {
      id: "q6",
      prompt: "A secret API key is needed by a server component. How should it be named?",
      choices: ["NEXT_PUBLIC_API_KEY", "API_KEY (no public prefix)", "Either is fine", "Hard-code it"],
      answer: "API_KEY (no public prefix)",
      explanation: "NEXT_PUBLIC_ values are copied into the browser bundle."
    }
  ]
};
