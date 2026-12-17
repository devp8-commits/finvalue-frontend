// All data access goes through this module. Today it serves the sample run and keeps state in
// localStorage; later each function can call the FinValue Python server instead, without the
// screens changing. Rules mirror the engine's gates (app.py: approve_weights, sign_off).
import { SAMPLE } from "../data/sample";
import { METHODS, METHOD_NAMES, weightedValue } from "../lib/finance";
import { DETAIL_FIELDS, type DetailKey, type Run, type Slot, type Weights } from "../lib/types";

const KEY = "finvalue.runs.v1";
type Listener = () => void;
const listeners = new Set<Listener>();

function readAll(): Record<string, Run> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
function writeAll(runs: Record<string, Run>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(runs));
  } catch {
    /* storage unavailable: state lives only in memory for this visit */
  }
  memory = runs;
  listeners.forEach((l) => l());
}
let memory: Record<string, Run> = readAll();

export function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const now = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export type Result = { ok: true } | { ok: false; problems: string[] };

/** Starts a run with the sample companies. Weights are pre-filled with the AI suggestion. */
export async function runSample(caseId?: string): Promise<string> {
  const id = Math.random().toString(16).slice(2, 14).padEnd(12, "0");
  const run: Run = {
    id,
    createdAt: now(),
    ...(caseId ? { caseId } : {}),
    weights: { a: { ...SAMPLE.advice.a.weights }, b: { ...SAMPLE.advice.b.weights } },
    details: {},
    descriptions: { a: SAMPLE.companies.a.description, b: SAMPLE.companies.b.description },
  };
  writeAll({ ...memory, [id]: run });
  return id;
}

export function getRunSync(id: string): Run | undefined {
  return memory[id];
}
export async function getRun(id: string): Promise<Run | undefined> {
  return memory[id];
}

function update(id: string, change: (r: Run) => Run) {
  const run = memory[id];
  if (!run) throw new Error("Unknown run");
  writeAll({ ...memory, [id]: change(run) });
}

const locked = (run: Run): Result | null =>
  run.gate2 ? { ok: false, problems: ["This valuation is signed off and can no longer be changed. Start a new run."] } : null;

/** Gate 1. Weights are percentages as typed by the valuer. */
export async function approveWeights(
  id: string,
  input: { by: string; confirm: boolean; percents: Record<Slot, Record<string, string>> },
): Promise<Result> {
  const run = memory[id];
  const lock = locked(run);
  if (lock) return lock;
  const problems: string[] = [];
  if (!input.by.trim()) problems.push("Enter the name of the person approving");
  if (!input.confirm) problems.push("Tick the box to approve the weights and key assumptions");
  const parsed = { a: {}, b: {} } as Record<Slot, Weights>;
  for (const slot of ["a", "b"] as const) {
    const name = SAMPLE.companies[slot].name;
    let bad = false;
    for (const m of METHODS) {
      const raw = (input.percents[slot][m] ?? "").trim().replace(/%$/, "");
      const x = Number(raw);
      if (raw === "" || Number.isNaN(x)) {
        problems.push(`${name}: ${METHOD_NAMES[m]} weight is not a number`);
        bad = true;
      } else if (x < 0) {
        problems.push(`${name}: ${METHOD_NAMES[m]} weight cannot be negative`);
        bad = true;
      }
      parsed[slot][m] = x / 100;
    }
    const total = METHODS.reduce((s, m) => s + parsed[slot][m], 0);
    if (!bad && Math.abs(total - 1) > 1e-6) {
      problems.push(`${name}: weights add up to ${Math.round(total * 1000) / 10}%; they must add up to 100%`);
    } else if (!bad) {
      try {
        weightedValue(SAMPLE.companies[slot].values, parsed[slot]);
      } catch (e) {
        problems.push(`${name}: ${(e as Error).message}`);
      }
    }
  }
  if (problems.length) return { ok: false, problems };
  const changed = (["a", "b"] as const).some((s) =>
    METHODS.some((m) => Math.abs(parsed[s][m] - SAMPLE.advice[s].weights[m]) > 1e-9),
  );
  update(id, (r) => ({ ...r, weights: parsed, gate1: { by: input.by.trim(), at: now(), changed } }));
  return { ok: true };
}

export async function saveDetails(
  id: string,
  input: { details: Partial<Record<DetailKey, string>>; descriptions: Record<Slot, string> },
): Promise<Result> {
  const lock = locked(memory[id]);
  if (lock) return lock;
  const details: Partial<Record<DetailKey, string>> = { ...memory[id].details };
  for (const [k] of DETAIL_FIELDS) {
    if (k in input.details) {
      const v = (input.details[k] ?? "").trim();
      if (v) details[k] = v;
      else delete details[k];
    }
  }
  update(id, (r) => ({ ...r, details, descriptions: { a: input.descriptions.a.trim(), b: input.descriptions.b.trim() } }));
  return { ok: true };
}

/** Rule 8(3) items of the Companies (Registered Valuers and Valuation) Rules, 2017 and what covers them. */
export function rule83(run: Run, override?: Partial<Record<DetailKey, string>>) {
  const d = { ...run.details, ...override };
  const has = (...k: DetailKey[]) => k.every((x) => (d[x] ?? "").trim() !== "");
  const items: [string, boolean][] = [
    ["Background of the valuer and the appointing authority", has("valuerName", "valuerRegNo", "appointingAuthority")],
    ["Disclosure of interest or conflict", has("interestDisclosure")],
    ["Date of appointment, valuation date and date of report", has("appointmentDate")],
    ["Purpose of valuation", true],
    ["Identity of any other experts and the extent of reliance", has("otherExperts")],
    ["Nature and sources of information used", true],
    ["Procedures adopted and valuation standards followed", true],
    ["Restrictions on use of the report", true],
    ["Major factors that influenced the valuation", true],
    ["Conclusion", true],
    ["Caveats, limitations and disclaimers", true],
    ["Inspections and investigations undertaken", has("inspections")],
  ];
  const todo = DETAIL_FIELDS.filter(([k]) => !(d[k] ?? "").trim()).length
    + (["a", "b"] as const).filter((s) => !run.descriptions[s].trim()).length;
  return { items, covered: items.filter(([, ok]) => ok).length, todo };
}

/** Gate 2. Needs gate 1 and a complete report. */
export async function signOff(
  id: string,
  input: { by: string; regNo: string; finalN: string; finalD: string; confirm: boolean },
): Promise<Result> {
  const run = memory[id];
  const lock = locked(run);
  if (lock) return lock;
  if (!run.gate1) return { ok: false, problems: ["Approve the weights and assumptions first"] };
  const problems: string[] = [];
  if (!input.by.trim()) problems.push("Enter the Registered Valuer's name");
  if (!input.regNo.trim()) problems.push("Enter the IBBI registration number");
  const n = Number(input.finalN), d = Number(input.finalD);
  if (!Number.isInteger(n) || !Number.isInteger(d) || n < 1 || d < 1) {
    problems.push("Final ratio must be two whole numbers, e.g. 1000 and 1463");
  }
  if (!input.confirm) problems.push("Tick the box to confirm you have reviewed the draft");
  const { todo } = rule83(run, { valuerName: input.by, valuerRegNo: input.regNo });
  if (todo) problems.push(`The report still has ${todo} [TO COMPLETE] item(s). Fill them under 'Rule 8(3) details' first`);
  if (problems.length) return { ok: false, problems };
  update(id, (r) => ({
    ...r,
    details: { ...r.details, valuerName: input.by.trim(), valuerRegNo: input.regNo.trim() },
    gate2: { by: input.by.trim(), regNo: input.regNo.trim(), at: now(), finalN: n, finalD: d },
  }));
  return { ok: true };
}
