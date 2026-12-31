# Software Learning Platform

Software Learning Platform is an interactive learning product for TypeScript, Next.js, and NestJS. The goal is to teach through short lessons, animated explanations, quizzes, practical tests, and progress tracking rather than a static documentation-style experience.

This README is the project source of truth. As we build, we will keep the roadmap, architecture decisions, and completed work updated here.

## Product Goal

Build a fun, intuitive platform that helps a learner move from TypeScript fundamentals into real Next.js application patterns and then into backend architecture with NestJS.

The learning journey should feel like a guided path:

- Learn a concept.
- See an animated or visual explanation.
- Try a small interactive example.
- Answer questions or complete a test.
- Earn progress, XP, badges, or unlock the next section.
- Return to a dashboard that clearly shows what has been completed and what comes next.

## Learning Tracks

The goal is mastery, not just a tour, so the curriculum follows three rules:

1. **Practice by writing code, not just picking answers.** Every lesson in all three tracks ends in a *type challenge*: real code you must get past a strict-mode compiler running in the browser (see [Type Challenges](#type-challenges)). Quizzes check understanding; challenges build skill.
2. **Spend time where people actually struggle.** Plain JavaScript (conditions, loops) gets a short refresher. The weight goes on narrowing, generics, types-from-types, and the class and decorator features NestJS depends on.
3. **Each track sets up the next.** TypeScript classes and decorators come before NestJS, and generics and utility types come before typed data fetching and DTOs.

Every module below ships with at least one lesson, and every lesson ends in a type challenge: one per lesson, 38 in total. Slugs match `packages/learning-content`.

### TypeScript Track

The foundation for both frameworks. The order is: foundations → narrowing → types from types → generics → classes and decorators → async → modules and config.

- [x] **Language foundations** (`foundations`): why TypeScript, a loops refresher, arrays and objects, optional properties
- [x] **Types and functions** (`types-and-functions`): parameter and return types, no implicit any
- [x] **Unions and narrowing** (`narrowing`): union and literal types, `typeof`/`in`/`Array.isArray` narrowing, `unknown` vs `any`, type predicates, discriminated unions, exhaustive checks with `never`
- [x] **Types from types** (`type-operators`): `typeof`, `keyof`, indexed access, `as const`, `satisfies`, utility types (`Partial`, `Pick`, `Omit`, `Record`, `ReturnType`, `Awaited`)
- [x] **Generics** (`generics`): generic functions, inference, constraints, `K extends keyof T`, generic types and classes, type parameter defaults
- [x] **Advanced types** (`advanced-types`): mapped types, conditional types, `infer`, template literal types (how the utility types are built)
- [x] **Classes and decorators** (`classes-and-decorators`): access modifiers, parameter properties, `implements`, abstract classes, decorator factories, standard vs `experimentalDecorators`, how Nest DI uses emitted metadata
- [x] **Async TypeScript** (`async`): typing promises and async functions, `Awaited`, `Promise.all` tuples, errors as `unknown`
- [x] **Modules, tsconfig, and declaration files** (`modules-and-config`): import/export, the strict flags that matter, path aliases, reading `.d.ts`
- [x] **Mini project and final test** (`final`): a fully typed API client where the route string decides params, body, and response, plus a final quiz

### Next.js Track

Building real apps with the App Router, matched to the Next.js 16 docs (Cache Components, `use cache`, `proxy.ts`).

- [x] **App Router fundamentals** (`app-router`): folders are routes, pages, dynamic segments, server vs client components
- [x] **Layouts and special files** (`layouts-and-special-files`): nested layouts, `loading.tsx`, `error.tsx`, `not-found.tsx`
- [x] **Data fetching and streaming** (`data-fetching`): fetching in server components, Suspense, streaming
- [x] **Caching and revalidation** (`caching`): Cache Components, `use cache`, `cacheLife`, revalidating by tag and path (the hardest part of the App Router, so it gets its own module)
- [x] **Server actions and forms** (`mutations`): server functions, form actions, `useActionState`, validation
- [x] **Route handlers and proxy** (`route-handlers-and-proxy`): `route.ts` endpoints, `proxy.ts` (formerly middleware)
- [x] **Auth and sessions** (`auth-and-sessions`): authN vs authZ, tokens, protected routes, httpOnly cookies vs bearer tokens, a data access layer (`verifySession`) checked in server components, actions, and route handlers
- [x] **Metadata, images, and fonts** (`metadata-and-assets`): `generateMetadata`, OG images, `next/image`, `next/font`
- [x] **Deployment basics** (`deployment`): env vars, build output, deploying
- [x] **Docker for frontend leads** (`docker`): images and containers, a multi-stage Next.js Dockerfile, NEXT_PUBLIC_ vs runtime config and build secrets, Compose with service names and health checks, immutable tags, graceful shutdown, and debugging
- [x] **Mini project and final test** (`final`): a notes feature with a cached getter, Promise params, and a secure server action

### NestJS Track

Backend architecture with NestJS. It assumes the TypeScript *Classes and decorators* module.

- [x] **Building blocks** (`building-blocks`): modules, dependency injection, controllers, services
- [x] **DTOs and validation** (`dtos-and-validation`): `class-validator`, `ValidationPipe`, deriving DTOs with mapped types
- [x] **The request lifecycle** (`request-lifecycle`): middleware → guards → interceptors → pipes → handler → exception filters: what runs when and which one to use
- [x] **Authentication with JWT** (`auth`): password hashing, issuing tokens, a JWT guard, custom decorators like `@CurrentUser()`
- [x] **Configuration and environment** (`config`): `ConfigModule`, validated env vars, dynamic modules (`forRoot`/`forRootAsync`)
- [x] **Database with Prisma** (`database`): a `PrismaService` provider, relations, transactions, migrations
- [x] **Testing** (`testing`): unit tests with `Test.createTestingModule` and mocked providers, e2e tests with supertest
- [x] **API docs and production concerns** (`production`): OpenAPI/Swagger, logging, CORS, rate limiting, graceful shutdown
- [x] **Mini project and final test** (`final`): a notes module with a validated DTO, guard, service, controller, and `@CurrentUser()`

### Capstone: Rebuild This Platform

This repo is itself a Next.js + NestJS + Prisma monorepo with shared types, JWT auth, guards, and a custom decorator. It works as the capstone: rebuild pieces of it from scratch and compare with the real code. Examples:

- the `@CurrentUser()` decorator and `JwtAuthGuard` (`apps/api/src/auth`)
- the shared scoring rules (`packages/shared`)
- the `useLearnerState` server/local fallback hook (`apps/web/src/lib/use-learner-state.ts`)
- the type-challenge checker itself (`apps/web/public/type-checker-worker.js`)

## Type Challenges

A type challenge is a lesson block (`interactive.kind: "type-challenge"`) that opens a small editor backed by the **real TypeScript compiler** in strict mode. The learner passes when there are zero errors.

```txt
prelude   read-only given code (interfaces, helpers)
starter   the editable code, which starts out with errors
checks    read-only assertions that must also compile, e.g.
          type _1 = Expect<Equal<PublicUser, Omit<User, "passwordHash">>>;
          // @ts-expect-error: unknown tracks must be rejected
          colorFor("rust");
hints     revealed one at a time
solution  reference answer, revealable after the first check
banned    escape hatches that are rejected: "any", "ts-ignore", "type-assertion"
compilerOptions  per-challenge flags: experimentalDecorators (Nest-style
          decorators, including @Body()), noUncheckedIndexedAccess,
          exactOptionalPropertyTypes
```

Next.js and NestJS challenges can't run JSX or a real framework, so their `prelude` declares trimmed-down versions of the real API signatures (`notFound(): never`, `revalidateTag(tag, profile)`, `createParamDecorator`, and so on). The typing problems are the same ones you hit in a real app.

How it works:

- `apps/web/scripts/copy-typescript.mjs` copies the repo's own `typescript.js` and the ES2022 lib `.d.ts` files into `apps/web/public/typescript/` (generated and gitignored; it runs automatically before `dev` and `build`). There's no CDN dependency, and the version always matches the repo.
- `apps/web/public/type-checker-worker.js` runs the compiler in a Web Worker, caches the parsed lib files, and checks the prelude, the learner's code, and the checks as one strict program. The first check takes about 0.5s; later checks take about 30ms.
- `apps/web/src/components/learn/type-challenge.tsx` is the editor. It re-checks as you type, marks error lines in the gutter, shows failed checks as source lines rather than raw compiler messages, and saves code and solved state to `localStorage`. When signed in, the first solve is also sent to `POST /api/challenges`, which awards the challenge XP.
- A lesson counts as complete once its quiz is passed **and** every challenge in it is solved. The rule lives in `summarizeLearner` in `packages/shared`, so the browser and the API compute XP and completion the same way.
- `pnpm --filter @software-learning/learning-content verify:challenges` proves that every starter fails and every reference solution passes. Run it after editing any challenge.

## Socratic Tutor

`/tutor` checks that a lesson stuck. It teaches by asking. Every question is written in advance and has one objective answer, so levels never depend on a model. The method is adapted from Jane Street's MIT-licensed [socratic-tutor skill](https://github.com/janestreet/agent_skills).

- **Placement**: 3-4 questions (a binary search over the chapters) find where to start.
- **One question at a time**: a miss gets a narrower question and a second try, not the answer. The answer is explained after a second miss, or on "Just tell me".
- **Typed recall and defence**: each chapter has a warm-up, an apply-it question, one typed from memory, and an edge case whose answer has to be defended.
- **Levels 0-5**, worked out from the evidence rather than stored. Only first-try answers count. Level 4 needs three, one of them typed; level 5 also needs the edge case, a review passed on a later day, and the chapter's compiler tests.
- **Spaced review** after 1, 3, 7 and 21 days. Failing one lowers the level.
- **Final assessment**: one question per chapter, all right, plus the track's final compiler test.

Tutor levels are separate from XP and lesson completion.

**Optional AI feedback.** After a question you can explain it in your own words, and a model on [Groq's](https://console.groq.com) free plan looks for gaps. It never changes a level. Set `GROQ_API_KEY` and `TUTOR_AI_PASSCODE` on the web app (see `apps/web/.env.example`). Without both, the panel stays hidden. Explanations are sent to Groq, so keep private details out of them.

Where things live:

- rules: `packages/shared/src/tutor.ts`
- questions: `packages/learning-content/src/tutor` (never reuse a question's letter for a different question, because saved levels point at it)
- screens: `apps/web/src/components/tutor`
- sync: `GET`/`POST /api/tutor`, stored in the `TutorProgress` table. Run `prisma migrate deploy` before using it. Until then levels stay in the browser, and "Save state" moves them between devices.

## Core Learning Unit

Every learning unit should follow the same basic structure so the platform stays predictable.

```txt
Track
  Module
    Lesson
      Explanation
      Visual or animation
      Code example
      Practice task (type challenge where possible)
      Quiz questions
      Completion reward
```

Example:

```txt
TypeScript
  Control Flow
    Loops
      What loops solve
      for loops
      while loops
      for...of loops
      common mistakes
      quiz
      practice challenge
```

## Core Data Model

These are the main concepts the app needs to support.

```txt
User
CourseTrack
Module
Lesson
LessonBlock
Quiz
Question
Answer
PracticeChallenge
Progress
Attempt
Achievement
XPEvent
```

Initial responsibilities:

- `User`: account, profile, preferences, learning state.
- `CourseTrack`: TypeScript, Next.js, or NestJS.
- `Module`: grouped topic inside a track.
- `Lesson`: individual learning page.
- `LessonBlock`: content sections such as text, code, animation, callout, or interactive example.
- `Quiz`: a set of questions attached to a lesson or module.
- `Question`: multiple choice, true or false, short answer, or code-based prompt.
- `Progress`: completion state per user, lesson, module, and track.
- `Attempt`: quiz and challenge submissions.
- `Achievement`: badges, streaks, milestones, and unlocks.
- `XPEvent`: record of points earned from learning activity.

## Frontend Architecture

The frontend should be a Next.js app using the App Router.

Planned learning routes:

```txt
/learn
/learn/typescript
/learn/typescript/[moduleSlug]
/learn/typescript/[moduleSlug]/[lessonSlug]
/learn/nextjs
/learn/nextjs/[moduleSlug]
/learn/nextjs/[moduleSlug]/[lessonSlug]
/learn/nestjs
/learn/nestjs/[moduleSlug]
/learn/nestjs/[moduleSlug]/[lessonSlug]
/quiz/[quizId]
/dashboard
/progress
/achievements
```

Suggested frontend folders:

```txt
apps/web/src/app/learn
apps/web/src/components/learn
apps/web/src/components/quiz
apps/web/src/components/progress
apps/web/src/components/achievements
apps/web/src/actions/learn
apps/web/src/actions/quiz
apps/web/src/actions/progress
apps/web/src/lib/learning
```

Frontend principles:

- Lessons should be short, visual, and interactive.
- Animations should clarify concepts, not just decorate the screen.
- Quizzes should feel fast and rewarding.
- Progress should always be visible.
- The learner should never feel lost about what to do next.

## Backend Architecture

The backend should be built with NestJS.

Planned NestJS modules:

```txt
AuthModule
UsersModule
CourseTracksModule
ModulesModule
LessonsModule
QuizzesModule
QuestionsModule
ProgressModule
AchievementsModule
AttemptsModule
```

Suggested backend folders:

```txt
apps/api/src/auth
apps/api/src/users
apps/api/src/course-tracks
apps/api/src/modules
apps/api/src/lessons
apps/api/src/quizzes
apps/api/src/questions
apps/api/src/progress
apps/api/src/achievements
apps/api/src/attempts
```

Backend responsibilities:

- Serve course, module, lesson, quiz, and question data.
- Track user progress.
- Store quiz attempts and scores.
- Award XP and achievements.
- Handle authentication and sessions.
- Protect private learner data.

## Recommended Project Shape

Use a monorepo so the frontend, backend, shared types, and learning content can evolve together.

```txt
Software-Learning-platform
  apps
    web
    api
  packages
    shared
    learning-content
  docs
```

Initial package responsibilities:

- `apps/web`: Next.js frontend.
- `apps/api`: NestJS backend.
- `packages/shared`: shared TypeScript types, schemas, and constants.
- `packages/learning-content`: lesson, quiz, and module seed content.
- `docs`: product, architecture, and content planning documents.

## Experience Design

The platform should feel playful but still serious enough for deep learning.

Planned experience features:

- [ ] Animated lesson transitions
- [ ] Visual concept explainers
- [x] Interactive code examples (loop runner, type challenges)
- [ ] Quiz result modals
- [ ] XP rewards
- [ ] Badges and achievements
- [ ] Learning streaks
- [ ] Track progress map
- [ ] Locked and unlocked modules
- [x] Review mode for failed questions (`/review`; missed questions return until answered right twice in a row)
- [x] Module notes: a side panel on every module and lesson page (saved in the browser), downloadable per module as .txt or Word, and all modules as one PDF (`/notes`)
- [x] Final tests per track (a final lesson with a capstone challenge and a 6-question quiz in each track)

## Roadmap

### Phase 1: Planning and Architecture

- [x] Create a dedicated project folder
- [x] Define the product direction
- [x] Define the first three learning tracks
- [x] Define the initial module structure
- [x] Define the core learning unit
- [x] Define the first version of the data model
- [x] Define the planned frontend route structure
- [x] Define the planned NestJS backend modules
- [x] Recommend an initial monorepo shape
- [x] Decide the database and ORM: PostgreSQL with Prisma
- [x] Decide the auth/session strategy: NestJS-issued JWT (API is the source of truth; the web client stores the token and sends it as a Bearer header)
- [x] Decide the first visual style direction for the learning area: sleek black, white, and gray
- [x] Choose the first complete learning slice: TypeScript loops

### Phase 2: Learning Content Foundation

- [x] Create TypeScript track seed data
- [x] Create the TypeScript intro module
- [x] Create the TypeScript loops lesson plan
- [x] Create reusable lesson block types
- [x] Create reusable quiz question types
- [x] Create scoring rules (`gradeQuiz`, 60% pass threshold, in `packages/shared`)
- [x] Create XP and completion rules (`awardXp`, perfect-run bonus, in `packages/shared`)

### Phase 3: Frontend Learning UI

- [x] Scaffold the Next.js app
- [x] Build `/learn`
- [x] Build track overview pages
- [x] Build module overview pages
- [x] Build lesson page layout
- [x] Build lesson progress indicator
- [x] Build quiz UI
- [x] Build quiz result state
- [x] Build achievements preview
- [x] Add initial restrained animations and transitions

### Phase 4: Backend API

- [x] Scaffold the NestJS app
- [x] Create auth module (JWT register/login, dependency-free HS256 + scrypt)
- [x] Create users module (`GET /users/me`)
- [x] Create course tracks module
- [x] Create modules and lessons modules (`GET /modules/*`, `GET /lessons/*`)
- [x] Create quiz and questions modules (`GET /quizzes/*`, `GET /questions/*`)
- [x] Create progress module
- [x] Add Prisma database schema for lesson progress and quiz attempts
- [x] Create achievements module (`GET /achievements`, auto-synced on save)
- [x] Connect frontend progress saving to backend API

### Phase 5: First Complete Learning Slice

- [x] Build the TypeScript loops lesson
- [x] Add visual explanation for loops (animated `LoopFlow` walkthrough)
- [x] Add interactive loop examples (step-through `LoopRunner` widget)
- [x] Add quiz questions
- [x] Save lesson progress locally in the browser
- [x] Save quiz attempt in the NestJS progress API
- [x] Award XP in the client-side lesson result
- [x] Show completion result

### Phase 6: Expand Tracks

- [x] Complete TypeScript fundamentals (intro, loops, arrays & objects, functions)
- [x] Start Next.js track (App Router fundamentals + server/client components)
- [x] Add auth and sessions lessons
- [x] Start NestJS track (building blocks module)
- [x] Add controllers, services, and modules lessons
- [x] Add full-stack mini project path (`/projects`, progress-tracker capstone)

### Phase 7: Accounts and Auth (NestJS JWT)

- [x] Add the `User` model to Prisma
- [x] Password hashing with Node `scrypt` (no external dependency)
- [x] Sign and verify HS256 tokens with Node `crypto` (no external dependency)
- [x] `POST /auth/register` and `POST /auth/login`
- [x] `JwtAuthGuard` and `OptionalJwtAuthGuard` + `@CurrentUser` decorator
- [x] Tie lesson progress to the signed-in learner (anonymous learners still work)
- [x] Build the web sign-in / sign-up UI and token storage (`/sign-in`, `lib/auth.ts`)
- [x] Send the Bearer token on progress saves so XP + achievements persist server-side
- [x] Dashboard, progress, and achievements views prefer server data when signed in (fall back to browser-local when signed out or the API is unreachable)
- [ ] Protect the dashboard route (currently local-first; open to anonymous learners by design)
- [ ] Merge anonymous browser-local progress into the account on first sign-in

### Phase 8: Gamification and Insights

- [x] Add `XPEvent` and `Achievement` models to Prisma
- [x] Shared achievement catalog + evaluator (`packages/shared`)
- [x] Record XP events and auto-sync achievements on each save
- [x] Learning streak calculation (web + API)
- [x] Dashboard page (XP, lessons, streak, resume)
- [x] Progress page (per-lesson status table)
- [x] Achievements page (locked / unlocked badges)

### Phase 9: Polish, Testing, and Deploy

- [x] Scalable dynamic lesson routes (`/learn/[trackSlug]/[moduleSlug]/[lessonSlug]`)
- [x] Prev / next lesson navigation
- [x] Review mode for failed questions (`/review`; missed questions return until answered right twice in a row)
- [x] Module notes: a side panel on every module and lesson page (saved in the browser), downloadable per module as .txt or Word, and all modules as one PDF (`/notes`)
- [x] Final tests per track (a final lesson with a capstone challenge and a 6-question quiz in each track)
- [x] Automated tests (web + api): `pnpm test` runs Node test-runner suites for shared rules, content integrity, browser storage, and API services
- [x] Run the first Prisma migration against a real `DATABASE_URL` (Docker Compose Postgres, `20261001200415_init`)
- [ ] Deployment setup (web + api + Postgres)

### Phase 10: Curriculum for Mastery

- [x] Rewrite the curriculum around mastery (see [Learning Tracks](#learning-tracks))
- [x] Type challenges: in-browser strict compiler, checks, hints, banned escape hatches, saved progress
- [x] Type challenges added to every existing TypeScript lesson
- [x] New TypeScript lessons: unions and narrowing, discriminated unions, keyof/typeof/as const, utility types, generic functions, classes, decorators
- [x] Every planned module built out: 43 lessons across 30 modules, each ending in a type challenge
- [x] Docker for frontend leads (Next.js track): containers, a production Next.js Dockerfile, build-time vs runtime config, Compose for local dev, shipping and debugging images
- [x] `verify:challenges` script (starter fails, solution passes)
- [x] Solved challenges count toward XP (30% of lesson XP, split across its challenges) and completion (quiz passed + every challenge solved), synced to the API when signed in
- [x] Next.js and NestJS challenge variants (framework APIs declared in the prelude; legacy decorators via per-challenge compiler flags)
- [x] Next.js content matches the Next.js 16 docs (Cache Components, `use cache`, `updateTag`, `proxy.ts`, Promise params, error.tsx `retry`)

## Next Decisions

1. ~~Auth strategy~~ — decided: NestJS-issued JWT. (See Phase 7.)
2. ~~Local database runtime~~: decided: Docker Compose Postgres (`docker-compose.yml`).
3. ~~Migration timing~~: done; `20261001200415_init` is applied.
4. ~~Anonymous progress on sign-in~~: decided: browser progress made while signed out is merged into the account on sign-in (`POST /api/progress/import`, best-of merge); progress belonging to a different account is replaced, not uploaded.
5. Web auth UX: where to store the token (http-only cookie vs. memory) and whether the dashboard becomes a protected route.

