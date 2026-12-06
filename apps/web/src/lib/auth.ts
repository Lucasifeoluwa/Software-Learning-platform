"use client";

import type { AuthResponse, PublicUser } from "@software-learning/shared";
import { API_BASE_URL, LOCAL_ONLY } from "@/lib/api-config";
const STORAGE_KEY = "software-learning:auth";

export const AUTH_CHANGED_EVENT = "auth-changed";

export interface StoredAuth {
  token: string;
  user: PublicUser;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

function readAuth(): StoredAuth | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

function writeAuth(auth: StoredAuth | null) {
  try {
    if (auth) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures (private mode, blocked site data).
  }

  window.dispatchEvent(new CustomEvent<StoredAuth | null>(AUTH_CHANGED_EVENT, { detail: auth }));
}

export function getStoredAuth(): StoredAuth | null {
  return readAuth();
}

export function getToken(): string | null {
  return readAuth()?.token ?? null;
}

export function getUser(): PublicUser | null {
  return readAuth()?.user ?? null;
}

/** Authorization header for API calls, or an empty object when signed out. */
export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function extractError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "message" in payload) {
    const message = (payload as { message: unknown }).message;
    if (typeof message === "string") {
      return message;
    }
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
  }
  return fallback;
}

async function authRequest(path: string, body: Record<string, unknown>): Promise<AuthResult> {
  if (LOCAL_ONLY) {
    return { error: "Accounts are turned off in this local-only build.", ok: false };
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
  } catch {
    return { error: "Could not reach the server. Is the API running?", ok: false };
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON response; fall through to status-based handling.
  }

  if (!response.ok) {
    return { error: extractError(payload, "Something went wrong. Please try again."), ok: false };
  }

  const auth = payload as AuthResponse;
  if (!auth?.token || !auth?.user) {
    return { error: "Unexpected response from the server.", ok: false };
  }

  writeAuth({ token: auth.token, user: auth.user });
  return { ok: true };
}

export function register(input: { email: string; displayName: string; password: string }): Promise<AuthResult> {
  return authRequest("/auth/register", input);
}

export function login(input: { email: string; password: string }): Promise<AuthResult> {
  return authRequest("/auth/login", input);
}

export function logout() {
  writeAuth(null);
}
