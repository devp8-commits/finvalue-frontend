// Sign-in and KYC for the front end. This is a demo gate, not real authentication: any valid email
// and a password of 8+ characters signs in, and the password is never stored. The session lives in
// this browser's localStorage. When the FinValue server exists, replace signIn/signOut with calls to it;
// the screens only use these functions and the useSession hook.
import { useSyncExternalStore } from "react";
import { checkKyc, checkSignIn, type Kyc } from "../lib/intake";

const KEY = "finvalue.session.v1";

export interface Session {
  email: string;
  kyc: Kyc;
  at: string;
}

type Listener = () => void;
const listeners = new Set<Listener>();

function read(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

let memory: Session | null = read();

function write(next: Session | null) {
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the session lasts for this visit only */
  }
  memory = next;
  listeners.forEach((l) => l());
}

function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => memory);
}

export type AuthResult = { ok: true } | { ok: false; problems: string[] };

export async function signIn(input: { email: string; password: string; kyc: Kyc; consent: boolean }): Promise<AuthResult> {
  const problems = [...checkSignIn(input.email, input.password), ...checkKyc(input.kyc, input.consent)];
  if (problems.length) return { ok: false, problems };
  const at = new Date().toISOString();
  write({
    email: input.email.trim(),
    kyc: { ...input.kyc, fullName: input.kyc.fullName.trim(), pan: input.kyc.pan.trim().toUpperCase(), ibbiRegNo: input.kyc.ibbiRegNo.trim() },
    at,
  });
  return { ok: true };
}

export function signOut() {
  write(null);
}
