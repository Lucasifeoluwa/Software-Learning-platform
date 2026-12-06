# Architecture Notes

## Initial Decisions

- Use a pnpm workspace monorepo.
- Keep the first implementation focused on the TypeScript track.
- Store early lesson content as typed local content before introducing a database.
- Use a sleek black, white, and gray interface with restrained motion.
- Avoid gradients, decorative blobs, and oversized marketing layouts.

## Routing

Lessons use scalable dynamic routes rather than a hand-written page per lesson:

```txt
/learn                                             tracks overview
/learn/[trackSlug]                                 modules in a track (SSG)
/learn/[trackSlug]/[moduleSlug]                    lessons in a module
/learn/[trackSlug]/[moduleSlug]/[lessonSlug]       the lesson + quiz + prev/next
/dashboard                                         XP, streak, resume
/progress                                          per-lesson status table
/achievements                                      badge grid
/projects                                          guided capstone paths
```

Lesson identity is a stable `"<track>:<module>:<lesson>"` id (`toLessonId` in
`packages/shared`), independent of the URL, used as the key for local and API
progress.

## Content model

Curriculum content lives in `packages/learning-content`, split per track under
`src/tracks/*` and aggregated in `src/index.ts` with helpers (`getLesson`,
`getAdjacentLessons`, `flattenLessons`). Lessons can include `visual`
(animated explainer) and `interactive` (runnable widget) blocks, typed in
`packages/shared`.

## Auth

Authentication is NestJS-issued JWT. The API owns identity: it hashes passwords
with Node `scrypt` and signs HS256 tokens with Node `crypto` — no external auth
dependency. The web client sends the token as `Authorization: Bearer <token>`.
Progress endpoints use an optional guard so anonymous (browser-local) learners
keep working; a valid token binds progress, XP, and achievements to the user.

## Backend modules

`AuthModule`, `UsersModule`, `AchievementsModule`, `CoursesModule`,
`ProgressModule`, and the content read modules (`ModulesModule`,
`LessonsModule`, `QuizzesModule`, `QuestionsModule`). Stateless crypto and the
content read-model are exposed via `@Global` core modules (`AuthCoreModule`,
`ContentCoreModule`) so guards and controllers resolve them without circular
imports.
