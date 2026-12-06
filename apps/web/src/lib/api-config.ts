/**
 * Set NEXT_PUBLIC_LOCAL_ONLY=true to run the app with no API: progress, notes,
 * challenges and reviews stay in this browser's localStorage, and sign-in is hidden.
 */
export const LOCAL_ONLY = process.env.NEXT_PUBLIC_LOCAL_ONLY === "true";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
