"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AUTH_CHANGED_EVENT, getStoredAuth, login, register } from "@/lib/auth";

type Mode = "login" | "register";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signedInName, setSignedInName] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setSignedInName(getStoredAuth()?.user.displayName ?? null);
    sync();
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, sync);
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const result =
      mode === "register"
        ? await register({ displayName: displayName.trim(), email: email.trim(), password })
        : await login({ email: email.trim(), password });

    setSubmitting(false);

    if (result.ok) {
      router.push("/dashboard");
      return;
    }

    setError(result.error ?? "Something went wrong.");
  }

  if (signedInName) {
    return (
      <section className="auth-card" aria-live="polite">
        <h2>Signed in as {signedInName}.</h2>
        <p>Your progress now syncs to your account, including XP, review and achievements.</p>
        <div className="doc-actions">
          <button className="action-primary" onClick={() => router.push("/dashboard")} type="button">
            Go to dashboard
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-card">
      <div className="auth-tabs" role="tablist" aria-label="Auth mode">
        <button
          className={mode === "login" ? "auth-tab active" : "auth-tab"}
          onClick={() => setMode("login")}
          role="tab"
          aria-selected={mode === "login"}
          type="button"
        >
          Sign in
        </button>
        <button
          className={mode === "register" ? "auth-tab active" : "auth-tab"}
          onClick={() => setMode("register")}
          role="tab"
          aria-selected={mode === "register"}
          type="button"
        >
          Create account
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === "register" ? (
          <label className="auth-field">
            <span>Display name</span>
            <input
              autoComplete="name"
              minLength={2}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              type="text"
              value={displayName}
            />
          </label>
        ) : null}

        <label className="auth-field">
          <span>Email</span>
          <input
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label className="auth-field">
          <span>Password</span>
          <input
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <button className="action-primary auth-submit" disabled={submitting} type="submit">
          {submitting ? "Working…" : mode === "register" ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="auth-hint">
        {mode === "register"
          ? "Passwords need at least 8 characters."
          : "New here? Switch to Create account above."}
      </p>
    </section>
  );
}
