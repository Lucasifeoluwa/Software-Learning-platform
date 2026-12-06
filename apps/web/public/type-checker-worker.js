/* eslint-disable */
// Type-challenge checker. Runs the real TypeScript compiler (copied into
// /typescript by scripts/copy-typescript.mjs) off the main thread.
//
// Request:  { id, prelude, code, checks, banned, compilerOptions? }
// Response: { id, ok: true, diagnostics: Diagnostic[], violations: string[] }
//        or { id, ok: false, error }
// Diagnostic: { section: "prelude" | "code" | "checks", line, column, message }

importScripts("/typescript/typescript.js");

const AMBIENT = `
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
declare const console: {
  log(...data: unknown[]): void;
  info(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  error(...data: unknown[]): void;
};
declare function setTimeout(callback: () => void, ms?: number): number;
`;

const FILES = {
  ambient: "/ambient.d.ts",
  prelude: "/prelude.ts",
  code: "/solution.ts",
  checks: "/checks.ts",
};

const BASE_OPTIONS = {
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  lib: ["lib.es2022.d.ts"],
  types: [],
  noImplicitOverride: true,
  noFallthroughCasesInSwitch: true,
  exactOptionalPropertyTypes: false,
};

// Only these flags may be switched on per challenge.
const ALLOWED_FLAGS = ["experimentalDecorators", "noUncheckedIndexedAccess", "exactOptionalPropertyTypes"];

function optionsFor(overrides) {
  const options = { ...BASE_OPTIONS };
  for (const flag of ALLOWED_FLAGS) {
    if (overrides && typeof overrides[flag] === "boolean") options[flag] = overrides[flag];
  }
  return options;
}

let libSourceFiles = null;
let oldProgram;

async function loadLibs() {
  if (libSourceFiles) return libSourceFiles;
  const response = await fetch("/typescript/libs.json");
  const { libs } = await response.json();
  libSourceFiles = new Map();
  for (const [name, text] of Object.entries(libs)) {
    const path = "/" + name;
    libSourceFiles.set(path, ts.createSourceFile(path, text, ts.ScriptTarget.ES2022, true));
  }
  libSourceFiles.set(FILES.ambient, ts.createSourceFile(FILES.ambient, AMBIENT, ts.ScriptTarget.ES2022, true));
  return libSourceFiles;
}

function sectionFor(fileName) {
  for (const [section, path] of Object.entries(FILES)) {
    if (path === fileName) return section;
  }
  return null;
}

function findViolations(sourceFile, text, banned) {
  const violations = new Set();

  if (banned.includes("ts-ignore") && /@ts-(ignore|expect-error|nocheck)/.test(text)) {
    violations.add("Comments like @ts-ignore switch the checker off. Fix the types instead.");
  }

  function visit(node) {
    if (banned.includes("any") && node.kind === ts.SyntaxKind.AnyKeyword) {
      violations.add("`any` turns type checking off for that value. Use a real type (or `unknown`).");
    }
    if (banned.includes("type-assertion")) {
      const isAs = ts.isAsExpression(node) || ts.isTypeAssertionExpression(node);
      const isAsConst = isAs && ts.isConstTypeReference(node.type);
      if ((isAs && !isAsConst) || ts.isNonNullExpression(node)) {
        violations.add("Type assertions (`as T`, `!`) are off for this challenge. Prove it to the compiler instead.");
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);

  return [...violations];
}

async function check({ prelude, code, checks, banned, compilerOptions }) {
  const libs = await loadLibs();
  const userFiles = new Map([
    [FILES.prelude, ts.createSourceFile(FILES.prelude, prelude, ts.ScriptTarget.ES2022, true)],
    [FILES.code, ts.createSourceFile(FILES.code, code, ts.ScriptTarget.ES2022, true)],
    [FILES.checks, ts.createSourceFile(FILES.checks, checks, ts.ScriptTarget.ES2022, true)],
  ]);

  const host = {
    getSourceFile: (fileName) => userFiles.get(fileName) ?? libs.get(fileName),
    getDefaultLibFileName: () => "/lib.es2022.d.ts",
    getDefaultLibLocation: () => "/",
    writeFile: () => {},
    getCurrentDirectory: () => "/",
    getDirectories: () => [],
    getCanonicalFileName: (fileName) => fileName,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (fileName) => userFiles.has(fileName) || libs.has(fileName),
    readFile: () => undefined,
  };

  const program = ts.createProgram({
    rootNames: [FILES.ambient, FILES.prelude, FILES.code, FILES.checks],
    options: optionsFor(compilerOptions),
    host,
    // Reusing the old program only helps when the options match.
    oldProgram: compilerOptions ? undefined : oldProgram,
  });
  if (!compilerOptions) oldProgram = program;

  // Only the learner-facing files are checked; lib files are trusted.
  const raw = [...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()];
  for (const sourceFile of userFiles.values()) {
    raw.push(...program.getSyntacticDiagnostics(sourceFile), ...program.getSemanticDiagnostics(sourceFile));
  }

  const diagnostics = raw
    .map((diagnostic) => {
      const section = diagnostic.file ? sectionFor(diagnostic.file.fileName) : null;
      const position =
        diagnostic.file && diagnostic.start !== undefined
          ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
          : { line: 0, character: 0 };
      return {
        section: section ?? "code",
        line: position.line + 1,
        column: position.character + 1,
        message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      };
    });

  return { diagnostics, violations: findViolations(userFiles.get(FILES.code), code, banned) };
}

self.onmessage = async (event) => {
  const { id } = event.data;
  try {
    const result = await check(event.data);
    self.postMessage({ id, ok: true, ...result });
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error && error.message ? error.message : error) });
  }
};

self.postMessage({ ready: true, version: ts.version });
