import type { Session } from "./auth";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function config() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error("Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your deployment environment.");
  }
  return { url: SUPABASE_URL, key: SUPABASE_KEY };
}

export interface SupabaseAuthSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: { id: string; email?: string };
}

const SESSION_KEY = "finvalue.supabase.session.v1";

export function readSupabaseSession(): SupabaseAuthSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as SupabaseAuthSession | null;
    return value?.access_token ? value : null;
  } catch {
    return null;
  }
}

function saveSupabaseSession(session: SupabaseAuthSession | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

export async function passwordSignIn(email: string, password: string): Promise<SupabaseAuthSession> {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.msg || body.message || body.error_description || body.error || "Supabase sign-in failed.");
  const session = body as SupabaseAuthSession;
  if (!session.access_token || !session.user?.id) throw new Error("Supabase did not return a valid user session.");
  saveSupabaseSession(session);
  return session;
}

export async function passwordSignOut() {
  const session = readSupabaseSession();
  if (session) {
    const { url, key } = config();
    await fetch(`${url}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${session.access_token}` },
    }).catch(() => undefined);
  }
  saveSupabaseSession(null);
}

export async function invokeValuationFunction<T>(body: unknown): Promise<T> {
  const { url, key } = config();
  const session = readSupabaseSession();
  if (!session?.access_token) throw new Error("Please sign in with your Supabase account before running a valuation.");
  const response = await fetch(`${url}/functions/v1/swap-ratio-valuation`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || result.message || `Valuation function failed (HTTP ${response.status}).`);
  return result as T;
}
