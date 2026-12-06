// Proves every type challenge is solvable and actually a challenge: each
// starter must fail the checker and each reference solution must pass it.
// Runs the same worker the browser uses (apps/web/public/type-checker-worker.js).
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

// Load the content package's .ts sources directly.
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const webPublic = path.resolve(__dirname, "../../../apps/web/public");
if (!fs.existsSync(path.join(webPublic, "typescript/typescript.js"))) {
  console.error("Missing apps/web/public/typescript. Run: pnpm --filter @software-learning/web copy:typescript");
  process.exit(1);
}

function createWorker() {
  let respond = () => {};
  const context = {
    console,
    fetch: async (url) => ({ json: async () => JSON.parse(fs.readFileSync(path.join(webPublic, url), "utf8")) }),
    postMessage: (message) => respond(message),
  };
  context.self = context;
  context.importScripts = (url) => vm.runInContext(fs.readFileSync(path.join(webPublic, url), "utf8"), context);
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(webPublic, "type-checker-worker.js"), "utf8"), context);

  let nextId = 1;
  return (request) =>
    new Promise((resolve, reject) => {
      respond = (message) => (message.ok ? resolve(message) : reject(new Error(message.error)));
      context.onmessage({ data: { id: nextId++, ...request } });
    });
}

async function main() {
  const { flattenLessons } = require("../src/index.ts");
  const check = createWorker();
  let failures = 0;
  let total = 0;

  for (const { lesson, lessonId } of flattenLessons()) {
    for (const block of lesson.blocks) {
      const challenge = block.interactive;
      if (challenge?.kind !== "type-challenge") continue;
      total += 1;

      const base = {
        prelude: challenge.prelude ?? "",
        checks: challenge.checks ?? "",
        banned: challenge.banned ?? ["any", "ts-ignore"],
        compilerOptions: challenge.compilerOptions,
      };
      const starter = await check({ ...base, code: challenge.starter });
      const solution = await check({ ...base, code: challenge.solution });
      const starterProblems = starter.diagnostics.length + starter.violations.length;
      const solutionProblems = [
        ...solution.violations,
        ...solution.diagnostics.map((d) => `${d.section}:${d.line}:${d.column} ${d.message}`),
      ];

      const name = `${lessonId}#${block.id}`;
      if (starterProblems === 0) {
        failures += 1;
        console.log(`FAIL ${name}: starter already compiles, so there's nothing to fix`);
      } else if (solutionProblems.length > 0) {
        failures += 1;
        console.log(`FAIL ${name}: reference solution has problems\n  ${solutionProblems.join("\n  ")}`);
      } else {
        console.log(`ok   ${name} (starter: ${starterProblems} problem${starterProblems === 1 ? "" : "s"})`);
      }
    }
  }

  console.log(`\n${total - failures}/${total} challenges verified`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
