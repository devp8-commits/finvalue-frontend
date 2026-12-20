import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { Actions, Button, Card, Field, PageHead, Panel, Problems, inputCls } from "../components/ui";
import { ROLES, type Role } from "../lib/intake";
import { signIn, useSession } from "../services/auth";
import { createCase } from "../services/cases";

export default function SignIn({ newCase = false }: { newCase?: boolean }) {
  const nav = useNavigate();
  const session = useSession();
  // Prefill from the session so a signed-in person only re-enters the password.
  const [email, setEmail] = useState(session?.email ?? "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState(session?.kyc.fullName ?? "");
  const [pan, setPan] = useState(session?.kyc.pan ?? "");
  const [role, setRole] = useState<Role>(session?.kyc.role ?? "Registered Valuer");
  const [ibbiRegNo, setIbbiRegNo] = useState(session?.kyc.ibbiRegNo ?? "");
  const [consent, setConsent] = useState(false);
  const [problems, setProblems] = useState<string[]>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signIn({ email, password, consent, kyc: { fullName, pan, role, ibbiRegNo } });
    if (res.ok) {
      setProblems(undefined);
      if (newCase) {
        const { id } = createCase();
        nav(`/case/${id}`, { replace: true });
      } else {
        nav("/cases");
      }
    } else {
      setProblems(res.problems);
    }
  };

  return (
    <Layout
      current="auth"
      aside={
        <Panel
          title="Before you start"
          badge="GUIDE"
          notes={[
            { body: <><b>Sign in</b> with an existing FinValue Supabase account using your work email and password.</> },
            { body: <><b>KYC</b> confirms who is using FinValue. The PAN and, for a Registered Valuer, the IBBI registration number are recorded against the valuation.</> },
            { tone: "warn", body: <><b>Prototype KYC.</b> Supabase verifies your account. The KYC details entered here are still stored only in this browser and are not independently verified.</> },
          ]}
        />
      }
    >
      <PageHead
        title="Sign in and verify"
        lead="The first step of every valuation. Sign in, then confirm your identity for KYC. Once that is done you choose the case file to work on."
      />
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Card>
          <h2 className="text-lg font-bold">1 · Sign in</h2>
          <p className="text-[13px] text-zinc-500">Use the email and password for an existing Supabase Auth account.</p>
          <div className="grid gap-x-5 md:grid-cols-2">
            <Field id="email" label="Work email">
              <input id="email" type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@firm.com" />
            </Field>
            <Field id="password" label="Password">
              <input id="password" type="password" autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">2 · KYC</h2>
          <p className="text-[13px] text-zinc-500">Confirm who you are. Use the name and PAN exactly as on the card.</p>
          <div className="grid gap-x-5 md:grid-cols-2">
            <Field id="fullName" label="Full name (as on PAN)">
              <input id="fullName" autoComplete="name" className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </Field>
            <Field id="pan" label="PAN">
              <input id="pan" className={`${inputCls} uppercase`} maxLength={10} value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} placeholder="ABCDE1234F" />
            </Field>
            <Field id="role" label="You are a">
              <select id="role" className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <Field id="ibbi" label={<>IBBI registration no. {role === "Registered Valuer" ? "" : <span className="font-normal text-zinc-500">(optional)</span>}</>}>
              <input id="ibbi" className={inputCls} value={ibbiRegNo} onChange={(e) => setIbbiRegNo(e.target.value)} />
            </Field>
          </div>
          <label className="mt-4 flex items-start gap-2.5 text-[14px]">
            <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I confirm these details are mine and agree to FinValue's KYC checks.</span>
          </label>
        </Card>

        <Problems problems={problems} />
        <Actions>
          {session ? (
            <span className="text-[13px] text-zinc-600">Signed in as {session.email}. Submitting again updates your details.</span>
          ) : (
            <span className="text-[13px] text-zinc-500">Step 1 of 8</span>
          )}
          <Button type="submit">{newCase ? "Continue to the new case →" : session ? "Save and continue →" : "Sign in and continue →"}</Button>
        </Actions>
      </form>
    </Layout>
  );
}
