// Real Supabase password authentication. KYC details remain in this browser for this prototype;
// only the Supabase user session is used to authorize Edge Function calls.
import { useSyncExternalStore } from "react";
import { checkKyc, checkSignIn, type Kyc } from "../lib/intake";
import { passwordSignIn, passwordSignOut, readSupabaseSession } from "./supabase";

const KEY = "finvalue.session.v2";

export interface Session {
  email: string;
  kyc: Kyc;
  at: string;
}

type Listener = () => void;
const listeners = new Set<Listener>();

function readKyc(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null") as Session | null;
  } catch {
    return null;
  }
}

let memory: Session | null = readKyc();
function publish(next: Session | null) {
  memory = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}
function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => memory);
}

export type AuthResult = { ok: true } | { ok: false; problems: string[] };

export async function signIn(input: { email: string; password: string; kyc: Kyc; consent: boolean }): Promise<AuthResult> {
  const problems = [...checkSignIn(input.email, input.password), ...checkKyc(input.kyc, input.consent)];
  if (problems.length) return { ok: false, problems };
  try {
    const auth = await passwordSignIn(input.email.trim(), input.password);
    if (!auth.access_token) return { ok: false, problems: ["Supabase did not create an authenticated session."] };
    publish({
      email: auth.user.email || input.email.trim(),
      kyc: { ...input.kyc, fullName: input.kyc.fullName.trim(), pan: input.kyc.pan.trim().toUpperCase(), ibbiRegNo: input.kyc.ibbiRegNo.trim() },
      at: new Date().toISOString(),
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, problems: [(error as Error).message] };
  }
}

export async function signOut() {
  await passwordSignOut();
  publish(null);
}

export function hasSupabaseAccessToken() {
  return !!readSupabaseSession()?.access_token;
}
