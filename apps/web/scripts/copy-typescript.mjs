// Copies the TypeScript compiler and its ES lib declarations into
// public/typescript so type challenges can run the real checker in a Web
// Worker, self-hosted and version-matched to the repo's TypeScript.
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const tsLibDir = dirname(require.resolve("typescript/lib/typescript.js"));
const { version } = require("typescript/package.json");
const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "typescript");

mkdirSync(outDir, { recursive: true });
copyFileSync(join(tsLibDir, "typescript.js"), join(outDir, "typescript.js"));

// ES2022 and everything it references. DOM is left out on purpose: challenges
// get a tiny `console` declaration instead of 2MB of browser APIs.
const libPattern = /^lib\.(es5|es20(1[5-9]|2[0-2])(\.[\w.]+)?|decorators(\.legacy)?)\.d\.ts$/;
const libs = {};
for (const file of readdirSync(tsLibDir)) {
  if (libPattern.test(file)) {
    libs[file] = readFileSync(join(tsLibDir, file), "utf8");
  }
}
writeFileSync(join(outDir, "libs.json"), JSON.stringify({ version, libs }));

console.log(`typescript ${version}: copied compiler + ${Object.keys(libs).length} lib files to public/typescript`);
