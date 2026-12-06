// Vercel only: compile the workspace packages (shared, learning-content) to
// CommonJS .js next to their .ts sources and point each package's entry at
// the .js, so the deployed API function can load them. Local dev is untouched:
// without the VERCEL env var this script does nothing.
const { execFileSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

if (!process.env.VERCEL) {
  process.exit(0);
}

const packagesDir = join(__dirname, "..", "..", "..", "packages");
const tsconfigPath = join(packagesDir, "tsconfig.vercel.json");

writeFileSync(
  tsconfigPath,
  JSON.stringify(
    {
      extends: "../tsconfig.base.json",
      compilerOptions: {
        noEmit: false,
        module: "CommonJS",
        moduleResolution: "Node",
        rootDir: ".",
        outDir: ".",
        rewriteRelativeImportExtensions: true,
        declaration: false,
        incremental: false,
        sourceMap: false,
      },
      include: ["shared/src/**/*.ts", "learning-content/src/**/*.ts"],
      exclude: ["**/node_modules"],
    },
    null,
    2,
  ),
);

const tsc = require.resolve("typescript/bin/tsc");
execFileSync(process.execPath, [tsc, "-p", tsconfigPath], { stdio: "inherit" });

for (const name of ["shared", "learning-content"]) {
  const file = join(packagesDir, name, "package.json");
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  pkg.main = "src/index.js";
  pkg.type = "commonjs";
  writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
  console.log(`vercel: compiled ${pkg.name} -> ${pkg.main}`);
}
