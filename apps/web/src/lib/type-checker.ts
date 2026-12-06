"use client";

import type { BannedSyntax, ChallengeCompilerOptions } from "@software-learning/shared";

export type DiagnosticSection = "prelude" | "code" | "checks";

export interface CheckDiagnostic {
  section: DiagnosticSection;
  line: number;
  column: number;
  message: string;
}

export interface CheckResult {
  diagnostics: CheckDiagnostic[];
  violations: string[];
}

export interface CheckRequest {
  prelude: string;
  code: string;
  checks: string;
  banned: BannedSyntax[];
  compilerOptions?: ChallengeCompilerOptions;
}

type WorkerResponse =
  | { ready: true; version: string }
  | ({ id: number; ok: true } & CheckResult)
  | { id: number; ok: false; error: string };

const pending = new Map<number, { resolve: (result: CheckResult) => void; reject: (error: Error) => void }>();
let worker: Worker | null = null;
let nextId = 1;

/**
 * One shared Web Worker per page. It loads the TypeScript compiler (~9MB,
 * browser-cached) the first time any challenge on the page asks for a check.
 */
function getWorker(): Worker {
  if (worker) {
    return worker;
  }

  worker = new Worker("/type-checker-worker.js");
  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const data = event.data;
    if ("ready" in data) {
      return;
    }

    const request = pending.get(data.id);
    pending.delete(data.id);
    if (!request) {
      return;
    }

    if (data.ok) {
      request.resolve({ diagnostics: data.diagnostics, violations: data.violations });
    } else {
      request.reject(new Error(data.error));
    }
  };
  worker.onerror = () => {
    for (const request of pending.values()) {
      request.reject(new Error("The TypeScript checker failed to load."));
    }
    pending.clear();
    worker?.terminate();
    worker = null;
  };

  return worker;
}

/** Warm the compiler up ahead of the first check (e.g. on editor focus). */
export function preloadTypeChecker() {
  getWorker();
}

export function checkTypes(request: CheckRequest): Promise<CheckResult> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { reject, resolve });
    getWorker().postMessage({ id, ...request });
  });
}
