import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SAMPLE } from "../data/sample";
import type { Run } from "../lib/types";

export const STEPS = [
  ["upload", "1 Upload"],
  ["checks", "2 Checks & values"],
  ["weights", "3 Approve weights ◆"],
  ["ratio", "4 Ratio & fairness"],
  ["signoff", "5 Details & sign-off ◆"],
  ["report", "6 Report"],
] as const;
export type Step = (typeof STEPS)[number][0];

export function Layout({ current, run, aside, children }: { current: Step; run?: Run; aside?: ReactNode; children: ReactNode }) {
  const order = STEPS.map(([s]) => s);
  const cur = order.indexOf(current);
  const g1 = !!run?.gate1, g2 = !!run?.gate2;
  const done: Record<Step, boolean> = {
    upload: !!run, checks: !!run && cur > 1, weights: g1, ratio: (g1 && cur > 3) || g2, signoff: g2, report: false,
  };
  const reachable: Record<Step, boolean> = {
    upload: true, checks: !!run, weights: !!run, ratio: !!run && g1, signoff: !!run && g1, report: !!run,
  };
  const a = SAMPLE.companies.a, b = SAMPLE.companies.b;
  return (
    <div className="min-h-screen bg-white text-[15px] leading-[1.45] text-zinc-900">
      <header className="flex flex-wrap items-center justify-between gap-3.5 border-b border-zinc-300 px-8 py-3.5 print:hidden">
        <div className="flex items-center gap-3.5">
          <Link to="/" aria-label="FinValue home" className="grid size-[38px] flex-none place-items-center rounded-lg bg-zinc-900 text-sm font-extrabold text-white">FV</Link>
          <div className="text-[19px] font-bold">FinValue</div>
          <div className="border-l border-zinc-300 pl-3.5">
            <div className="text-sm font-semibold">Share exchange ratio</div>
            <div className="text-[13px] text-zinc-500">
              {run ? `${b.name} → ${a.name} · valuation date ${a.valuationDate}` : "New valuation"}
            </div>
          </div>
        </div>
        {g2 ? (
          <div className="rounded-md border border-green-700 bg-green-50 px-2.5 py-1.5 text-xs text-green-700">✓ Signed off · locked</div>
        ) : (
          <div className="rounded-md border border-dashed border-zinc-500 px-2.5 py-1.5 text-xs text-zinc-700">Draft · the Registered Valuer decides</div>
        )}
      </header>
      <nav aria-label="Steps" className="flex flex-wrap gap-2 border-b border-zinc-300 bg-zinc-100 px-8 py-3 text-[13px] print:hidden">
        {STEPS.map(([slug, label]) => {
          const isCur = slug === current;
          const cls = isCur
            ? "border-zinc-900 bg-zinc-900 font-semibold text-white"
            : done[slug] ? "border-green-700 bg-white text-green-700"
            : reachable[slug] ? "border-zinc-400 bg-white text-zinc-700 hover:border-zinc-900"
            : "border-zinc-400 bg-transparent text-zinc-700 opacity-45";
          const text = `${done[slug] && !isCur ? "✓ " : ""}${label}`;
          const base = `rounded-full border px-3 py-1.5 no-underline ${cls}`;
          if (isCur || !reachable[slug] || (slug === "upload" && run)) {
            return <span key={slug} className={base} aria-current={isCur ? "step" : undefined} title={!reachable[slug] ? "Approve the weights first" : undefined}>{text}</span>;
          }
          return <Link key={slug} className={base} to={slug === "upload" ? "/" : `/run/${run!.id}/${slug}`}>{text}</Link>;
        })}
      </nav>
      <div className={`mx-auto grid max-w-[1320px] items-start gap-7 px-8 pb-12 pt-7 print:block print:p-0 ${aside ? "lg:grid-cols-[minmax(0,1fr)_330px]" : ""}`}>
        <main className="flex min-w-0 flex-col gap-5">{children}</main>
        {aside && <aside className="flex flex-col gap-3.5 lg:sticky lg:top-4 print:hidden">{aside}</aside>}
      </div>
    </div>
  );
}
