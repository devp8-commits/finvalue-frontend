import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { Actions, Button, Card, PageHead, Panel } from "../components/ui";
import { runSample } from "../services/finvalue";

const ENGINE = "https://github.com/devp8-commits/GROUP-ISP-18-19-";

function Drop({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="rounded-[10px] border-[1.5px] border-dashed border-zinc-400 bg-zinc-50 p-3.5">
      <div className="text-[11.5px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="mt-2 text-[13px] text-zinc-600">{hint}</div>
      <input type="file" disabled aria-label={label} className="mt-2 w-full rounded-md border border-zinc-300 bg-white p-1.5 text-sm text-zinc-500" />
    </div>
  );
}

function Column({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-[13px] text-zinc-500">{sub}</p>
      </div>
      {children}
    </div>
  );
}

export default function Upload() {
  const nav = useNavigate();
  const start = async () => nav(`/run/${await runSample()}/checks`);
  return (
    <Layout
      current="upload"
      aside={
        <Panel
          title="What to upload"
          badge="GUIDE"
          notes={[
            { body: <><b>One workbook per company</b> from the template: company details, financials, profit history, cash flow forecast (optional) and, for the weight suggestions, listing status, years of history and assets.</> },
            { body: <><b>Share price CSV</b> straight from NSE or BSE. FinValue works out the 90- and 10-day VWAP and the frequent-trading test. Skip it for an unlisted company.</> },
            { body: <><b>Peers CSV</b> with each listed peer's EV/EBITDA. With fewer than 3 peers the comparable-companies method gets no weight.</> },
            { tone: "ok", body: "FinValue never fills in a missing value. Every gap is listed so you can fix the file." },
            { tone: "warn", body: <><b>Planned:</b> upload one annual report PDF per company instead of the workbook.</> },
          ]}
        />
      }
    >
      <PageHead
        title="Upload the company files"
        lead="Once both companies and the peers are in, FinValue runs the checks and the five valuation methods, suggests the weights with reasons, works out the ratio, reviews its fairness and drafts the report. The Registered Valuer approves the weights and signs off."
      />
      <Card>
        <div className="grid gap-5 md:grid-cols-3">
          <Column title="Transferee company" sub="Issues new shares">
            <Drop label="Company workbook (.xlsx)" hint="Filled from the FinValue template" />
            <Drop label="Share price history (.csv)" hint="NSE/BSE download · not needed if unlisted" />
          </Column>
          <Column title="Transferor company" sub="Merges in">
            <Drop label="Company workbook (.xlsx)" hint="Filled from the FinValue template" />
            <Drop label="Share price history (.csv)" hint="NSE/BSE download · not needed if unlisted" />
          </Column>
          <Column title="Peers" sub="Listed comparable companies">
            <Drop label="Peer multiples (.csv)" hint="Columns: peer, ev_ebitda" />
          </Column>
        </div>
        <p className="mt-4 text-[13px] text-zinc-500">Rates as 12% · amounts in INR crore · dates YYYY-MM-DD</p>
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This front end runs on sample data. Uploading your own files needs the FinValue engine:
          run <code className="rounded bg-white px-1">python app.py</code> from{" "}
          <a className="text-blue-700 underline" href={ENGINE}>GROUP-ISP-18-19-</a>.
        </div>
        <div className="mt-5"><Actions><span /><Button disabled>Run valuation →</Button></Actions></div>
      </Card>
      <Card className="bg-zinc-50">
        <Actions>
          <div>
            <h2 className="text-lg font-bold">Try it with the sample files</h2>
            <p className="text-[13px] text-zinc-500">Two made-up textile companies: Alpha Textiles Ltd issues shares to Beta Fabrics Ltd's shareholders.</p>
          </div>
          <Button onClick={start}>Run with the sample files</Button>
        </Actions>
      </Card>
    </Layout>
  );
}
