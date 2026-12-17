import { Layout } from "../components/Layout";
import { Actions, Button, Card, PageHead, Panel, Stat, TableWrap, num, td, th, type Tone } from "../components/ui";
import { SAMPLE } from "../data/sample";
import { METHODS, METHOD_NAMES, fmt } from "../lib/finance";
import type { Company, Run } from "../lib/types";

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export function checkRows(a: Company, b: Company): [string, string, string, boolean | null][] {
  const yrs = (k: number) => (k ? `${k} years` : "no forecast");
  return [
    ["Same valuation date", a.valuationDate, b.valuationDate, a.valuationDate === b.valuationDate],
    ["Same currency and units", a.currency, b.currency, a.currency === b.currency],
    ["Same terminal growth", pct(a.terminalGrowth), pct(b.terminalGrowth), a.terminalGrowth === b.terminalGrowth],
    ["WACC gap within 3 points", pct(a.wacc), pct(b.wacc), Math.abs(a.wacc - b.wacc) <= 0.03 + 1e-9],
    ["Same forecast period", yrs(a.forecastYears), yrs(b.forecastYears), a.forecastYears && b.forecastYears ? a.forecastYears === b.forecastYears : null],
    ["WACC above terminal growth", `${pct(a.wacc)} > ${pct(a.terminalGrowth)}`, `${pct(b.wacc)} > ${pct(b.terminalGrowth)}`, a.wacc > a.terminalGrowth && b.wacc > b.terminalGrowth],
  ];
}

export default function Checks({ run }: { run: Run }) {
  const { a, b } = SAMPLE.companies;
  const rows = checkRows(a, b);
  const applicable = rows.filter((r) => r[3] !== null);
  const failed = applicable.filter((r) => !r[3]);
  const count = (c: Company) => METHODS.filter((m) => c.values[m] !== null).length;

  const notes: { tone?: Tone; body: React.ReactNode }[] = [
    failed.length
      ? { tone: "bad", body: `${failed.length} check(s) failed. The valuer must explain or fix them before approving.` }
      : { tone: "ok", body: `All ${applicable.length} applicable checks pass. The WACC gap is ${(Math.abs(a.wacc - b.wacc) * 100).toFixed(1)} points, within the 3-point limit.` },
  ];
  for (const c of [a, b]) {
    const got = METHODS.filter((m) => c.values[m] !== null);
    const hi = got.reduce((x, m) => ((c.values[m] as number) > (c.values[x] as number) ? m : x));
    const lo = got.reduce((x, m) => ((c.values[m] as number) < (c.values[x] as number) ? m : x));
    const spread = (c.values[hi] as number) / (c.values[lo] as number);
    notes.push({
      tone: spread > 2 ? "warn" : "plain",
      body: <><b>{c.name}:</b> {METHOD_NAMES[hi]} gives the highest value ({fmt(c.values[hi])}), {METHOD_NAMES[lo]} the lowest ({fmt(c.values[lo])}), a {spread.toFixed(1)}× spread.</>,
    });
  }

  return (
    <Layout current="checks" run={run} aside={<Panel title="FinValue assistant" notes={notes} />}>
      <PageHead title="Checks and values" lead="Both valuations must use matching assumptions. Every value traces back to its workings." />
      <div className="grid gap-3.5 sm:grid-cols-3">
        <Stat big={`${applicable.length - failed.length} / ${applicable.length}`} label="checks passed" />
        <Stat big={`${count(a)} · ${count(b)}`} label={`methods with a value (${a.short} · ${b.short})`} />
        <Stat big={failed.length} label="issues to resolve" tone={failed.length ? "bad" : undefined} />
      </div>
      {!failed.length && <p className="font-semibold text-green-700">✓ All consistency checks passed</p>}
      <TableWrap>
        <thead><tr><th className={th}>Consistency check</th><th className={th}>{a.name}</th><th className={th}>{b.name}</th><th className={th}>Result</th></tr></thead>
        <tbody>
          {rows.map(([t, x, y, ok]) => (
            <tr key={t}>
              <td className={td}>{t}</td><td className={td}>{x}</td><td className={td}>{y}</td>
              <td className={td}>{ok === null ? <span className="text-zinc-500">— not checked</span> : ok ? <span className="font-semibold text-green-700">✓ Pass</span> : <span className="font-semibold text-red-700">✗ Fail</span>}</td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <TableWrap>
        <thead><tr><th className={th}>Value per share (INR)</th><th className={`${th} ${num}`}>{a.name}</th><th className={`${th} ${num}`}>{b.name}</th></tr></thead>
        <tbody>
          {METHODS.map((m) => (
            <tr key={m}><td className={td}>{METHOD_NAMES[m]}</td><td className={`${td} ${num}`}>{fmt(a.values[m])}</td><td className={`${td} ${num}`}>{fmt(b.values[m])}</td></tr>
          ))}
        </tbody>
      </TableWrap>
      {[a, b].map((c) => (
        <Card key={c.slot} className="bg-zinc-50">
          <h3 className="mb-2 font-bold">Market price data · {c.name}</h3>
          <ul className="list-disc space-y-1 pl-5 text-[13px]">{c.marketNotes.map((n) => <li key={n}>{n}</li>)}</ul>
        </Card>
      ))}
      <details className="rounded-[10px] border border-zinc-300 bg-zinc-50 p-5">
        <summary className="cursor-pointer font-medium">Workings: how each value was worked out</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">
          {[a, b].flatMap((c) => METHODS.map((m) => <li key={c.slot + m}><b>{c.name}, {METHOD_NAMES[m]}:</b> {c.workings[m]}</li>))}
        </ul>
      </details>
      <Actions>
        <Button to={run.caseId ? `/case/${run.caseId}` : "/cases"} secondary>← Case file</Button>
        <Button to={`/run/${run.id}/weights`}>Review weights →</Button>
      </Actions>
    </Layout>
  );
}
