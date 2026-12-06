"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { StoredAuth } from "@/lib/auth";
import { LOCAL_ONLY } from "@/lib/api-config";
import { useAccountSync } from "@/lib/account-sync";
import { AUTH_CHANGED_EVENT, getStoredAuth, logout } from "@/lib/auth";

export function AuthNav() {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  useAccountSync();

  useEffect(() => {
    setAuth(getStoredAuth());

    function handleChange(event: Event) {
      setAuth((event as CustomEvent<StoredAuth | null>).detail ?? null);
    }

    window.addEventListener(AUTH_CHANGED_EVENT, handleChange);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, handleChange);
  }, []);

  if (LOCAL_ONLY) {
    return null;
  }

  if (!auth) {
    return (
      <Link className="masthead-account" href="/sign-in">
        Sign in
      </Link>
    );
  }

  return (
    <span className="masthead-account signed-in">
      <span className="masthead-user" title={auth.user.email}>
        {auth.user.displayName}
      </span>
      <button className="link-button" onClick={() => logout()} type="button">
        Sign out
      </button>
    </span>
  );
}
