# Database Setup

The platform uses PostgreSQL with Prisma.

## Current Models

- `User`: account with email, display name, and a scrypt password hash.
- `LessonProgress`: best saved progress for a learner and lesson.
- `QuizAttempt`: every submitted quiz attempt.
- `XPEvent`: XP ledger entry, foreign-keyed to a `User`.
- `Achievement`: an unlocked badge for a `User` (unique per `userId` + `code`).

The learner id on `LessonProgress` / `QuizAttempt` is the signed-in `User.id`
when a valid token is present. Anonymous learners fall back to the bucket:

```txt
local-learner
```

Because `XPEvent` and `Achievement` are foreign-keyed to `User`, they are only
written for authenticated learners.

> Note: the schema is defined and the Prisma client is generated, but
> `prisma migrate dev` has not been run yet — it needs a real `DATABASE_URL`
> (see "Next Decisions" in the README).

## Local Setup

Create `apps/api/.env` from `apps/api/.env.example` and set `DATABASE_URL`.

Example:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/software_learning_platform?schema=public"
```

Generate Prisma client:

```bash
pnpm --filter @software-learning/api prisma:generate
```

Run the first migration after PostgreSQL is available:

```bash
pnpm --filter @software-learning/api prisma:migrate
```

Start the API:

```bash
pnpm dev:api
```
