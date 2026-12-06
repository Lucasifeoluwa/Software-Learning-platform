import type { Lesson } from "@software-learning/shared";
import { code } from "./code.ts";

/*
 * Docker for frontend leads. Not ops training: the parts of Docker a lead
 * reviews, debugs, and makes decisions about for a Next.js app and the
 * services around it. Examples use this repo (docker-compose.yml runs
 * Postgres; the web app and API run beside it).
 *
 * Challenges are TypeScript, like the rest of the course: each one encodes a
 * Docker rule (port order, stage order, public vs server config, service
 * names, immutable tags) in types.
 */

/* ------------------------------------------------------------------ */
/* 1. Mental model                                                     */
/* ------------------------------------------------------------------ */

export const containersMentalModel: Lesson = {
  slug: "containers-mental-model",
  title: "Images, containers, and why your team uses them",
  eyebrow: "Docker",
  durationMinutes: 16,
  xp: 140,
  status: "available",
  summary:
    "What an image and a container actually are, how Docker runs Linux on your laptop, and the handful of commands you'll use every week.",
  blocks: [
    {
      id: "why",
      kind: "intro",
      title: "The problem Docker solves",
      body:
        "\"Works on my machine\" usually means different Node versions, a missing system library, or a database nobody else has set up the same way. A container packages a process with everything it needs: the OS libraries, the runtime, your code, and its dependencies. Everyone then runs the same thing on a laptop, in CI, and in production. As a frontend lead you'll meet Docker in three places: running backing services locally (this repo's Postgres), shipping the Next.js app, and reading the CI pipeline that builds it."
    },
    {
      id: "image-vs-container",
      kind: "concept",
      title: "Image vs container",
      body:
        "An image is a read-only template made of stacked layers. Each instruction in a Dockerfile adds one, and layers are cached and shared between images. A container is a running instance of an image with a thin writable layer on top. Anything written there is lost when the container is removed, so data you want to keep goes in a volume. One image can run as many containers. Images live in a registry (Docker Hub, GitHub Container Registry, your cloud's registry) and are named `registry/name:tag`."
    },
    {
      id: "desktop",
      kind: "concept",
      title: "Docker on a Mac or Windows laptop",
      body:
        "Containers are a Linux feature. Docker Desktop runs a small Linux VM (WSL 2 on Windows) and your containers run inside it, which explains two things you'll hit. First, files shared from your host into a container are slower than files inside the VM. On Windows, keep the repo inside the WSL filesystem when you use bind mounts. Second, CPU architecture matters: Apple Silicon builds `arm64` images, while most servers run `amd64`. Use `--platform linux/amd64`, or build multi-arch images with `docker buildx`, when an image has to run elsewhere."
    },
    {
      id: "commands",
      kind: "code",
      title: "The weekly commands",
      body:
        "Ports are always `HOST:CONTAINER`. `-p 3000:3000` sends your laptop's port 3000 to the container's port 3000. Add `127.0.0.1:` in front to keep a port off your network, which is a good default for databases.",
      code: code`
docker run --rm -d --name web -p 127.0.0.1:3000:3000 -e NODE_ENV=production my-web:dev
docker ps                       # what's running
docker logs -f web              # follow its output
docker exec -it web sh          # open a shell inside it
docker stop web                 # SIGTERM, then SIGKILL after 10s
docker images                   # what's on disk
docker system df                # how much space Docker is using
docker system prune             # remove stopped containers and dangling images
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Port mappings are a classic source of \"it's running but I can't reach it\" bugs. Make the type enforce the `HOST:CONTAINER` shape, and make `bindToLocalhost` return a precise type instead of `string`.",
      interactive: {
        kind: "type-challenge",
        goal: "PortMapping only accepts \"<number>:<number>\", and bindToLocalhost returns `127.0.0.1:<number>:<number>`.",
        starter: code`
type PortMapping = string;

function parsePort(mapping: PortMapping) {
  const [host, container] = mapping.split(":");
  return { host: Number(host), container: Number(container) };
}

function bindToLocalhost(mapping: PortMapping) {
  return "127.0.0.1:" + mapping;
}
`,
        checks: code`
type _1 = Expect<Equal<PortMapping, \`\${number}:\${number}\`>>;
type _2 = Expect<Equal<ReturnType<typeof parsePort>, { host: number; container: number }>>;
type _3 = Expect<Equal<ReturnType<typeof bindToLocalhost>, \`127.0.0.1:\${number}:\${number}\`>>;
const web: PortMapping = "3000:3000";
// @ts-expect-error: a mapping needs both a host and a container port
const missing: PortMapping = "3000";
// @ts-expect-error: ports are numbers, not service names
const named: PortMapping = "web:3000";
`,
        hints: [
          "A template literal type describes the shape of a string: `${number}:${number}`.",
          "Use a template literal in bindToLocalhost too, and annotate the return type with the template literal type you want."
        ],
        solution: code`
type PortMapping = \`\${number}:\${number}\`;

function parsePort(mapping: PortMapping) {
  const [host, container] = mapping.split(":");
  return { host: Number(host), container: Number(container) };
}

function bindToLocalhost(mapping: PortMapping): \`127.0.0.1:\${PortMapping}\` {
  return \`127.0.0.1:\${mapping}\`;
}
`
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "You run `docker run -p 8080:3000 my-web`. Which URL reaches the app from your laptop?",
      choices: ["http://localhost:3000", "http://localhost:8080", "Both", "Neither, you also need EXPOSE"],
      answer: "http://localhost:8080",
      explanation: "Mappings are HOST:CONTAINER. The app listens on 3000 inside the container, published on 8080 on your machine."
    },
    {
      id: "q2",
      prompt: "A teammate stores uploaded files inside a running container and removes it with `docker rm`. What happens to the files?",
      choices: [
        "They're kept in the image",
        "They're lost, because the container's writable layer is deleted with it",
        "They move to a volume automatically",
        "They're pushed to the registry"
      ],
      answer: "They're lost, because the container's writable layer is deleted with it",
      explanation: "Containers are disposable. Data that must survive goes in a volume (or an external service)."
    },
    {
      id: "q3",
      prompt: "An image built on an Apple Silicon Mac fails on the production server with `exec format error`. What's the likely cause?",
      choices: [
        "A missing environment variable",
        "The image is arm64 and the server is amd64",
        "The registry is down",
        "Docker Desktop isn't installed on the server"
      ],
      answer: "The image is arm64 and the server is amd64",
      explanation: "Build for the target with `--platform linux/amd64`, or publish a multi-arch image with buildx."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* 2. A production Dockerfile for Next.js                              */
/* ------------------------------------------------------------------ */

export const nextjsDockerfile: Lesson = {
  slug: "nextjs-dockerfile",
  title: "A production Dockerfile for Next.js",
  eyebrow: "Docker",
  durationMinutes: 22,
  xp: 170,
  status: "available",
  summary:
    "Multi-stage builds, layer caching, standalone output, and the review checklist that keeps images small, fast to build, and safe to run.",
  blocks: [
    {
      id: "stages",
      kind: "concept",
      title: "Multi-stage builds",
      body:
        "Building a Next.js app needs dev dependencies, the full source, and build tools. Running it needs none of that. A multi-stage Dockerfile builds in one stage and copies only the output into a clean final stage with `COPY --from=<stage>`. Only the last stage ships, so the build tooling, the source, and any build-time files stay out of the production image. A typical layout is `deps` (install), `builder` (next build), and `runner` (the slim image you deploy)."
    },
    {
      id: "dockerfile",
      kind: "code",
      title: "The Dockerfile",
      body:
        "This is the shape of the official Next.js example, adapted for pnpm. `output: \"standalone\"` in next.config makes `next build` write a minimal server to `.next/standalone`. It doesn't include `public/` or `.next/static`, so those are copied separately. `HOSTNAME=0.0.0.0` matters: a server listening only on localhost inside a container can't be reached from outside it.",
      code: code`
# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \\
    pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
`
    },
    {
      id: "caching",
      kind: "concept",
      title: "Layer caching is about order",
      body:
        "Docker reuses a cached layer until something it depends on changes, and then rebuilds every layer after it. So copy the files that rarely change first. Copying only `package.json` and the lockfile before `pnpm install` means a code change skips the install step entirely. Copying the whole repo first would reinstall everything on every commit. A `.dockerignore` (with `node_modules`, `.next`, `.git`, `.env*`, and coverage) keeps the build context small and keeps local secrets out of the image."
    },
    {
      id: "review",
      kind: "concept",
      title: "What to check in a Dockerfile PR",
      body:
        "Is it multi-stage, with only runtime files in the last stage? Is the lockfile installed with `--frozen-lockfile` (or `npm ci`), so builds are reproducible? Are dependency files copied before the source? Is the base image pinned to a version (`node:22-alpine`, not `node:latest`)? Does it run as a non-root `USER`? Does `CMD` use the exec form (`[\"node\", \"server.js\"]`) so signals reach Node? Is there a `.dockerignore`? In a monorepo, does it copy only the workspaces the app needs (`pnpm deploy` or `turbo prune` help here)?"
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "`COPY --from=builder` fails at build time if no earlier stage is called `builder`. Make the compiler catch it first: the Dockerfile builder should track which stages have been declared, so copyFrom only accepts their names. Type assertions are off, so build a new instance per stage instead of casting `this`.",
      interactive: {
        kind: "type-challenge",
        goal: "copyFrom only accepts stage names declared earlier in the chain, with no type assertions.",
        prelude: code`
interface Instruction {
  op: "FROM" | "RUN" | "COPY";
  args: string;
}
`,
        starter: code`
class Dockerfile {
  constructor(private readonly instructions: Instruction[] = []) {}

  stage(image: string, name: string) {
    return new Dockerfile([...this.instructions, { op: "FROM", args: \`\${image} AS \${name}\` }]);
  }

  run(command: string) {
    return new Dockerfile([...this.instructions, { op: "RUN", args: command }]);
  }

  copyFrom(stage: string, from: string, to: string) {
    return new Dockerfile([...this.instructions, { op: "COPY", args: \`--from=\${stage} \${from} \${to}\` }]);
  }

  render(): string {
    return this.instructions.map((instruction) => \`\${instruction.op} \${instruction.args}\`).join("\\n");
  }
}

const dockerfile = new Dockerfile()
  .stage("node:22-alpine", "deps")
  .run("pnpm install --frozen-lockfile")
  .stage("node:22-alpine", "builder")
  .copyFrom("deps", "/app/node_modules", "./node_modules")
  .run("pnpm build")
  .stage("node:22-alpine", "runner")
  .copyFrom("builder", "/app/.next/standalone", "./");
`,
        checks: code`
const rendered: string = dockerfile.render();
type _1 = Expect<Equal<typeof dockerfile, Dockerfile<"deps" | "builder" | "runner">>>;
// @ts-expect-error: "runner" hasn't been declared yet
new Dockerfile().stage("node:22-alpine", "deps").copyFrom("runner", "/a", "/b");
// @ts-expect-error: no stages exist yet
new Dockerfile().copyFrom("deps", "/a", "/b");
`,
        hints: [
          "Give the class a type parameter for the declared stage names: `class Dockerfile<Stages extends string = never>`.",
          "stage<Name extends string>(image, name: Name) returns `new Dockerfile<Stages | Name>(...)`. run and copyFrom return `new Dockerfile<Stages>(...)`.",
          "copyFrom's first parameter is `stage: Stages`. With no stages declared, `never` accepts nothing."
        ],
        solution: code`
class Dockerfile<Stages extends string = never> {
  constructor(private readonly instructions: Instruction[] = []) {}

  stage<Name extends string>(image: string, name: Name) {
    return new Dockerfile<Stages | Name>([...this.instructions, { op: "FROM", args: \`\${image} AS \${name}\` }]);
  }

  run(command: string) {
    return new Dockerfile<Stages>([...this.instructions, { op: "RUN", args: command }]);
  }

  copyFrom(stage: Stages, from: string, to: string) {
    return new Dockerfile<Stages>([...this.instructions, { op: "COPY", args: \`--from=\${stage} \${from} \${to}\` }]);
  }

  render(): string {
    return this.instructions.map((instruction) => \`\${instruction.op} \${instruction.args}\`).join("\\n");
  }
}

const dockerfile = new Dockerfile()
  .stage("node:22-alpine", "deps")
  .run("pnpm install --frozen-lockfile")
  .stage("node:22-alpine", "builder")
  .copyFrom("deps", "/app/node_modules", "./node_modules")
  .run("pnpm build")
  .stage("node:22-alpine", "runner")
  .copyFrom("builder", "/app/.next/standalone", "./");
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Every commit reinstalls all dependencies in CI, even when package.json didn't change. What's the most likely cause?",
      choices: [
        "The base image is too large",
        "The source is copied before `pnpm install`, so any code change busts the install layer",
        "pnpm doesn't support Docker",
        "The image runs as root"
      ],
      answer: "The source is copied before `pnpm install`, so any code change busts the install layer",
      explanation: "Copy the manifest and lockfile, install, then copy the rest. Layers after a change are rebuilt."
    },
    {
      id: "q2",
      prompt: "Why do the static assets need their own COPY lines with `output: \"standalone\"`?",
      choices: [
        "They're secret",
        "Standalone output doesn't include `public/` or `.next/static`",
        "Docker can't copy folders",
        "They're only needed in development"
      ],
      answer: "Standalone output doesn't include `public/` or `.next/static`",
      explanation: "The standalone folder holds the server and its traced dependencies. Static files are expected to come from a CDN or be copied in."
    },
    {
      id: "q3",
      prompt: "The container starts, but the app can't be reached through its published port. The logs show it listening on localhost:3000. What's the fix?",
      choices: [
        "Publish a different port",
        "Set HOSTNAME=0.0.0.0 so the server listens on all interfaces in the container",
        "Run as root",
        "Add more memory"
      ],
      answer: "Set HOSTNAME=0.0.0.0 so the server listens on all interfaces in the container",
      explanation: "Inside a container, localhost means the container itself. Published traffic arrives on its network interface."
    },
    {
      id: "q4",
      prompt: "What does a multi-stage build mainly protect you from?",
      choices: [
        "Slow networks",
        "Shipping build tools, dev dependencies, and source code in the production image",
        "Merge conflicts",
        "Type errors"
      ],
      answer: "Shipping build tools, dev dependencies, and source code in the production image",
      explanation: "Only the final stage ships, which makes it smaller and gives attackers less to work with."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* 3. Build-time vs runtime configuration                              */
/* ------------------------------------------------------------------ */

export const buildVsRuntimeConfig: Lesson = {
  slug: "build-vs-runtime-config",
  title: "Build once, run anywhere: configuration and secrets",
  eyebrow: "Docker",
  durationMinutes: 18,
  xp: 160,
  status: "available",
  summary:
    "Why NEXT_PUBLIC_ variables fight the one-image-many-environments model, how to keep secrets out of image layers, and the runtime-config pattern that fixes both.",
  blocks: [
    {
      id: "one-image",
      kind: "intro",
      title: "One image, many environments",
      body:
        "The point of an image is to test exactly what you ship: build it once, run it in staging, then promote the same image to production with different configuration. That only works if configuration arrives at runtime, through environment variables, mounted files, or a secrets manager, and isn't baked in when the image is built."
    },
    {
      id: "next-public",
      kind: "concept",
      title: "The NEXT_PUBLIC_ trap",
      body:
        "Next.js replaces `process.env.NEXT_PUBLIC_*` with literal values during `next build`. In a Docker image, that means the value used in `docker build` is frozen into the client JavaScript, and setting a different one with `docker run -e` changes nothing in the browser. Only literal property access is replaced: `process.env[name]` is not inlined in client code and is `undefined` in the browser. You have two options. You can build one image per environment and accept that you aren't promoting the same artifact. Or you can keep environment-specific values out of NEXT_PUBLIC_ and have the server read them at runtime, then pass them to the client as props, through a rendered config, or from a small config endpoint."
    },
    {
      id: "args-and-secrets",
      kind: "code",
      title: "ARG, ENV, and secrets",
      body:
        "`ARG` exists only during the build. `ENV` is stored in the image and is set in every container. Neither is safe for secrets: build args and env values can be read with `docker history` and `docker inspect`. For private registry tokens during `pnpm install`, use a BuildKit secret mount. It's available to that one `RUN` step and never written to a layer. Runtime secrets such as DATABASE_URL and session keys are injected when the container starts, never at build time.",
      code: code`
# Dockerfile: the token is mounted for this RUN only, never stored in a layer
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile

# build
docker build --secret id=npmrc,src=$HOME/.npmrc -t my-web:3f2a9c1 .

# run: runtime config and secrets arrive here, per environment
docker run -e DATABASE_URL=... -e SESSION_SECRET=... -e PUBLIC_API_URL=https://api.example.com my-web:3f2a9c1
`
    },
    {
      id: "runtime-config",
      kind: "concept",
      title: "The runtime-config pattern",
      body:
        "Name the values the browser may see, read them on the server at request time, and hand the client a typed config object, for example from the root layout. The image stays environment-agnostic, and the type system can guarantee that only browser-safe keys are ever exposed."
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Split the app's environment into keys the browser may see (the NEXT_PUBLIC_ ones) and server-only keys, then derive the client config type by stripping the prefix. The checks expose a value to the browser, so a secret has to be a compile error.",
      interactive: {
        kind: "type-challenge",
        goal: "PublicKey and ServerKey split AppEnv by prefix, ClientConfig strips NEXT_PUBLIC_, and toClientConfig builds it from server env.",
        prelude: code`
interface AppEnv {
  NEXT_PUBLIC_API_URL: string;
  NEXT_PUBLIC_SENTRY_DSN: string;
  INTERNAL_API_URL: string;
  DATABASE_URL: string;
  SESSION_SECRET: string;
}
`,
        starter: code`
type PublicKey = keyof AppEnv;
type ServerKey = keyof AppEnv;

type ClientConfig = Record<string, string>;

// Runs on the server per request; the result is passed to the client.
function toClientConfig(env: AppEnv): ClientConfig {
  return { API_URL: env.NEXT_PUBLIC_API_URL, SENTRY_DSN: env.NEXT_PUBLIC_SENTRY_DSN };
}
`,
        checks: code`
type _1 = Expect<Equal<PublicKey, "NEXT_PUBLIC_API_URL" | "NEXT_PUBLIC_SENTRY_DSN">>;
type _2 = Expect<Equal<ServerKey, "INTERNAL_API_URL" | "DATABASE_URL" | "SESSION_SECRET">>;
type _3 = Expect<Equal<ClientConfig, { API_URL: string; SENTRY_DSN: string }>>;
declare function exposeToBrowser(key: PublicKey): void;
exposeToBrowser("NEXT_PUBLIC_API_URL");
// @ts-expect-error: secrets never reach the browser
exposeToBrowser("SESSION_SECRET");
`,
        hints: [
          "Extract<keyof AppEnv, `NEXT_PUBLIC_${string}`> keeps only the keys that match the prefix.",
          "ServerKey is everything else: `Exclude<keyof AppEnv, PublicKey>`.",
          "Remap keys with `as` and infer the rest: { [K in PublicKey as K extends `NEXT_PUBLIC_${infer Name}` ? Name : never]: AppEnv[K] }."
        ],
        solution: code`
type PublicKey = Extract<keyof AppEnv, \`NEXT_PUBLIC_\${string}\`>;
type ServerKey = Exclude<keyof AppEnv, PublicKey>;

type ClientConfig = {
  [K in PublicKey as K extends \`NEXT_PUBLIC_\${infer Name}\` ? Name : never]: AppEnv[K];
};

// Runs on the server per request; the result is passed to the client.
function toClientConfig(env: AppEnv): ClientConfig {
  return { API_URL: env.NEXT_PUBLIC_API_URL, SENTRY_DSN: env.NEXT_PUBLIC_SENTRY_DSN };
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "The same image runs in staging and production with different `-e NEXT_PUBLIC_API_URL` values. Both browsers call the staging API. Why?",
      choices: [
        "Docker caches environment variables",
        "NEXT_PUBLIC_ values were inlined into the client bundle during `docker build`",
        "The production container didn't restart",
        "Browsers cache environment variables"
      ],
      answer: "NEXT_PUBLIC_ values were inlined into the client bundle during `docker build`",
      explanation: "Runtime env can't change JavaScript that was already compiled. Read the value on the server at runtime instead."
    },
    {
      id: "q2",
      prompt: "Where should a private npm token used during install go?",
      choices: [
        "An ARG, removed in the next step",
        "An ENV in the builder stage only",
        "A BuildKit secret mount on the install RUN step",
        "Committed in .npmrc and listed in .dockerignore"
      ],
      answer: "A BuildKit secret mount on the install RUN step",
      explanation: "ARG and ENV values show up in image metadata. A secret mount is never written to a layer."
    },
    {
      id: "q3",
      prompt: "In a client component, `process.env[key]` with key = \"NEXT_PUBLIC_API_URL\" returns undefined, but `process.env.NEXT_PUBLIC_API_URL` works. Why?",
      choices: [
        "A bug in React",
        "Next.js only inlines literal `process.env.NEXT_PUBLIC_*` accesses at build time",
        "The variable isn't set",
        "Client components can't read any configuration"
      ],
      answer: "Next.js only inlines literal `process.env.NEXT_PUBLIC_*` accesses at build time",
      explanation: "The replacement is a text substitution during the build. A dynamic lookup has nothing to substitute, and there is no process.env in the browser."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* 4. Compose for local full-stack development                         */
/* ------------------------------------------------------------------ */

export const composeForLocalDev: Lesson = {
  slug: "compose-local-dev",
  title: "Docker Compose for local full-stack development",
  eyebrow: "Docker",
  durationMinutes: 20,
  xp: 160,
  status: "available",
  summary:
    "Run the database, API, and web app together with one file: service names as hostnames, the two-URL problem, health checks, volumes, and hot reload.",
  blocks: [
    {
      id: "compose",
      kind: "code",
      title: "One file describes the stack",
      body:
        "Compose turns a set of `docker run` commands into a checked-in file, so a new teammate can run `docker compose up -d` and get the same services. This repo's `docker-compose.yml` runs just Postgres, and the apps run on the host. Below, the whole stack runs in containers. `depends_on` with `condition: service_healthy` waits for the database to accept connections, not just for its container to start.",
      code: code`
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: postgres
    ports: ["127.0.0.1:5432:5432"]
    volumes: ["postgres-data:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
  api:
    build: ./apps/api
    environment:
      DATABASE_URL: postgres://postgres:postgres@db:5432/app
    ports: ["4000:4000"]
    depends_on:
      db: { condition: service_healthy }
  web:
    build: ./apps/web
    environment:
      INTERNAL_API_URL: http://api:4000/api      # server components, inside the network
      PUBLIC_API_URL: http://localhost:4000/api  # the browser, on your machine
    ports: ["3000:3000"]
    depends_on: [api]
volumes:
  postgres-data:
`
    },
    {
      id: "two-urls",
      kind: "concept",
      title: "Service names and the two-URL problem",
      body:
        "Compose puts the services on a private network where each one can reach the others by service name: the API connects to `db:5432`, and the web server reaches `http://api:4000`. Inside a container, `localhost` is that container itself. The browser runs on your machine, outside that network, so it can't resolve `api` and has to use a published port such as `localhost:4000`. A Next.js app therefore needs two URLs: an internal one for server components and route handlers, and a public one for the browser. Mixing them up is the most common \"works in dev, fails in Compose\" bug."
    },
    {
      id: "volumes",
      kind: "concept",
      title: "Volumes, and the command that deletes them",
      body:
        "A named volume (`postgres-data`) is storage Docker manages, and it survives `docker compose down`. A bind mount (`./apps/web:/app`) maps a host folder into the container. It's how hot reload works in a dev container, but on macOS and Windows file watching across the VM can be slow or miss changes. Keep the repo inside WSL on Windows, or set `WATCHPACK_POLLING=true` as a last resort. Be careful with `docker compose down -v`: the `-v` deletes named volumes, which means your local database."
    },
    {
      id: "workflow",
      kind: "code",
      title: "Day-to-day",
      body:
        "Profiles keep optional services, such as a mail catcher or a storybook, out of the default `up`.",
      code: code`
docker compose up -d              # start everything in the background
docker compose ps                 # status, including health
docker compose logs -f api        # follow one service
docker compose exec db psql -U postgres
docker compose up -d --build web  # rebuild one service after a Dockerfile change
docker compose --profile tools up -d
docker compose down               # stop and remove containers, keep volumes
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Compose rejects a `depends_on` that names a service that doesn't exist, but only when you run it. Make `defineCompose` keep the exact service names and reject unknown names in `dependsOn` at compile time.",
      interactive: {
        kind: "type-challenge",
        goal: "defineCompose preserves the service names, and dependsOn only accepts names of services in the same file.",
        prelude: code`
type PortMapping = \`\${number}:\${number}\`;

interface Service {
  image?: string;
  build?: string;
  ports?: readonly PortMapping[];
  environment?: Record<string, string>;
  dependsOn?: readonly string[];
}
`,
        starter: code`
function defineCompose(services: Record<string, Service>) {
  return services;
}

const stack = defineCompose({
  db: { image: "postgres:16-alpine", ports: ["5432:5432"] },
  api: { build: "./apps/api", ports: ["4000:4000"], dependsOn: ["db"] },
  web: {
    build: "./apps/web",
    ports: ["3000:3000"],
    dependsOn: ["api"],
    environment: { INTERNAL_API_URL: "http://api:4000/api", PUBLIC_API_URL: "http://localhost:4000/api" },
  },
});
`,
        checks: code`
type _1 = Expect<Equal<keyof typeof stack, "db" | "api" | "web">>;
defineCompose({
  db: { image: "postgres:16-alpine" },
  // @ts-expect-error: "database" isn't a service in this file
  api: { build: "./apps/api", dependsOn: ["database"] },
});
`,
        hints: [
          "Make the function generic over the services object, `<S extends Record<string, Service>>`, and return `S` so the names survive.",
          "Then constrain dependsOn with a mapped type on the parameter: `services: S & { [K in keyof S]: { dependsOn?: readonly (keyof S)[] } }`."
        ],
        solution: code`
function defineCompose<S extends Record<string, Service>>(
  services: S & { [K in keyof S]: { dependsOn?: readonly (keyof S)[] } },
): S {
  return services;
}

const stack = defineCompose({
  db: { image: "postgres:16-alpine", ports: ["5432:5432"] },
  api: { build: "./apps/api", ports: ["4000:4000"], dependsOn: ["db"] },
  web: {
    build: "./apps/web",
    ports: ["3000:3000"],
    dependsOn: ["api"],
    environment: { INTERNAL_API_URL: "http://api:4000/api", PUBLIC_API_URL: "http://localhost:4000/api" },
  },
});
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "In Compose, the web app's browser code calls `http://api:4000`. Server components work, but the browser fails. Why?",
      choices: [
        "CORS",
        "`api` only resolves inside the Compose network, and the browser runs on your machine",
        "Port 4000 is reserved",
        "The API isn't healthy"
      ],
      answer: "`api` only resolves inside the Compose network, and the browser runs on your machine",
      explanation: "Use the internal URL on the server and a published, public URL in the browser."
    },
    {
      id: "q2",
      prompt: "Which command wipes your local Postgres data?",
      choices: ["docker compose stop", "docker compose down", "docker compose down -v", "docker compose restart db"],
      answer: "docker compose down -v",
      explanation: "`-v` removes named volumes. Plain `down` removes containers and networks but keeps volumes."
    },
    {
      id: "q3",
      prompt: "The API crashes on startup because Postgres isn't ready, even with `depends_on: [db]`. What fixes it?",
      choices: [
        "Add a sleep to the API",
        "A healthcheck on db and `depends_on: { db: { condition: service_healthy } }`",
        "Start the API first",
        "Use a bind mount"
      ],
      answer: "A healthcheck on db and `depends_on: { db: { condition: service_healthy } }`",
      explanation: "A plain depends_on only waits for the container to start. The health condition waits until Postgres accepts connections."
    }
  ]
};

/* ------------------------------------------------------------------ */
/* 5. Shipping images as a team                                        */
/* ------------------------------------------------------------------ */

export const shippingImages: Lesson = {
  slug: "shipping-images",
  title: "Shipping, running, and debugging images",
  eyebrow: "Docker",
  durationMinutes: 20,
  xp: 170,
  status: "available",
  summary:
    "Immutable tags, CI builds and caching, graceful shutdown, health checks, and how to debug a container that won't behave. The decisions a lead signs off on.",
  blocks: [
    {
      id: "tags",
      kind: "concept",
      title: "Tags are pointers, so deploy immutable ones",
      body:
        "A tag like `latest` or `main` is a movable pointer. Deploying it means two servers can run different code, and a rollback may not land where you expect. Tag every build with something immutable, usually the git commit SHA (`ghcr.io/acme/web:3f2a9c1`), and deploy that. You can add friendly tags such as `staging` on top, but the deploy should reference the SHA. For a stronger guarantee, pin by digest (`@sha256:…`), which identifies the exact image bytes."
    },
    {
      id: "ci",
      kind: "code",
      title: "Building in CI",
      body:
        "CI machines start cold, so layer caching has to be exported and imported explicitly. Buildx can store the cache in the CI provider's cache or in the registry. Scan the image for known vulnerabilities (`docker scout`, Trivy) before pushing, and rebuild regularly so base-image security fixes get picked up.",
      code: code`
docker buildx build \\
  --platform linux/amd64 \\
  --cache-from type=gha --cache-to type=gha,mode=max \\
  -t ghcr.io/acme/web:$GIT_SHA \\
  --push .
`
    },
    {
      id: "signals",
      kind: "concept",
      title: "Graceful shutdown and PID 1",
      body:
        "On a deploy or scale-down, the platform sends SIGTERM, waits (10 seconds by default in Docker), then sends SIGKILL. The process with PID 1 has to handle that signal. With the exec form `CMD [\"node\", \"server.js\"]`, Node is PID 1 and receives it. With the shell form `CMD node server.js`, or a wrapper like `npm start`, a shell or npm sits in between and may not forward it, so in-flight requests get cut off after the timeout. For processes that don't handle signals, `docker run --init` (or `init: true` in Compose) adds a tiny init process that forwards them."
    },
    {
      id: "health",
      kind: "concept",
      title: "Health checks and limits",
      body:
        "Give the app a cheap health endpoint (for example a route handler at `/api/health` that returns 200) and point the platform's health or readiness check at it, so traffic only goes to containers that are ready. Set memory limits, and remember that Node's heap has to fit inside them. If a container keeps getting OOM-killed, check `docker stats` before you blame the code."
    },
    {
      id: "debugging",
      kind: "code",
      title: "When a container misbehaves",
      body:
        "Work outward from the container: what it printed, what it was started with, then what it can see from inside.",
      code: code`
docker logs --tail 100 web                  # what did it print before dying?
docker inspect web --format '{{.State.ExitCode}} {{.State.OOMKilled}}'
docker inspect web --format '{{json .Config.Env}}'   # what config did it actually get?
docker exec -it web sh                      # look around: files, env, wget the health URL
docker stats                                # live CPU and memory
docker build --progress=plain --no-cache .  # full build output, no cache surprises
`
    },
    {
      id: "challenge",
      kind: "practice",
      title: "Make it compile",
      body:
        "Make deploy-time references safe by construction. An ImageRef must have a registry path and a tag, and releaseRef must reject `latest` at compile time.",
      interactive: {
        kind: "type-challenge",
        goal: "ImageRef is `<registry>/<name>:<tag>`, and releaseRef builds one while rejecting the tag \"latest\".",
        starter: code`
type ImageRef = string;

function releaseRef(registry: string, name: string, tag: string): ImageRef {
  return registry + "/" + name + ":" + tag;
}
`,
        checks: code`
type _1 = Expect<Equal<ImageRef, \`\${string}/\${string}:\${string}\`>>;
const release: ImageRef = releaseRef("ghcr.io/acme", "web", "3f2a9c1");
// @ts-expect-error: "latest" moves; deploy an immutable tag
releaseRef("ghcr.io/acme", "web", "latest");
// @ts-expect-error: a reference needs a registry path and a tag
const bare: ImageRef = "web";
`,
        hints: [
          "ImageRef is a template literal type with three string holes.",
          "Make tag generic and turn \"latest\" into never: `tag: Tag extends \"latest\" ? never : Tag`.",
          "Return a template literal, `${registry}/${name}:${tag}`, so the result matches ImageRef."
        ],
        solution: code`
type ImageRef = \`\${string}/\${string}:\${string}\`;

function releaseRef<Tag extends string>(
  registry: string,
  name: string,
  tag: Tag extends "latest" ? never : Tag,
): ImageRef {
  return \`\${registry}/\${name}:\${tag}\`;
}
`,
        banned: ["any", "ts-ignore", "type-assertion"]
      }
    }
  ],
  quiz: [
    {
      id: "q1",
      prompt: "Why deploy `web:3f2a9c1` rather than `web:latest`?",
      choices: [
        "SHA tags download faster",
        "A SHA tag always points at the same build, so deploys and rollbacks are predictable",
        "Registries delete `latest`",
        "`latest` only works locally"
      ],
      answer: "A SHA tag always points at the same build, so deploys and rollbacks are predictable",
      explanation: "`latest` is a movable pointer. Two servers pulling it at different times can run different code."
    },
    {
      id: "q2",
      prompt: "During deploys, in-flight requests are cut off after about 10 seconds. The Dockerfile ends with `CMD npm start`. What's the likely issue?",
      choices: [
        "npm is too slow",
        "The signal goes to the npm/shell wrapper as PID 1 and doesn't reach Node, so Node never shuts down gracefully",
        "The image is too large",
        "Health checks are disabled"
      ],
      answer: "The signal goes to the npm/shell wrapper as PID 1 and doesn't reach Node, so Node never shuts down gracefully",
      explanation: "Use the exec form `CMD [\"node\", \"server.js\"]` so Node is PID 1, or add an init process with `--init`."
    },
    {
      id: "q3",
      prompt: "A container keeps restarting and `docker inspect` shows OOMKilled: true. What do you check first?",
      choices: [
        "The registry",
        "The memory limit vs. the app's actual usage (docker stats) and Node's heap size",
        "The port mapping",
        "The git history"
      ],
      answer: "The memory limit vs. the app's actual usage (docker stats) and Node's heap size",
      explanation: "The kernel killed the process for exceeding its memory limit. Compare the limit with real usage before changing code."
    }
  ]
};

export const dockerLessons: Lesson[] = [
  containersMentalModel,
  nextjsDockerfile,
  buildVsRuntimeConfig,
  composeForLocalDev,
  shippingImages,
];
