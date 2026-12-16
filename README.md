# FinValue front end

The screens of **FinValue**, a share exchange ratio app for Indian mergers, as a React web app. It follows the FinValue wireframes and the local app in the engine repo, and runs on a sample merger so it can be shown in a browser with no setup.

**Engine (the numbers):** [devp8-commits/GROUP-ISP-18-19-](https://github.com/devp8-commits/GROUP-ISP-18-19-) (Python). This front end does not value companies; its sample data is exported from that engine.

## Screens

| Step | Route | What it shows |
|---|---|---|
| 1 Upload | `#/` | What to upload; "Run with the sample files" |
| 2 Checks & values | `#/run/:id/checks` | Consistency checks, value per share by method, market price data, workings |
| 3 Approve weights ◆ | `#/run/:id/weights` | Each company's methods with the AI suggested weight and reason; the valuer's weights; totals and ratio update live; Gate 1 |
| 4 Ratio & fairness | `#/run/:id/ratio` | Ratio as 1000 : N, range across weight scenarios, AI fairness review |
| 5 Details & sign-off ◆ | `#/run/:id/signoff` | Rule 8(3) details, Gate 2, before-you-sign checklist, decision log |
| 6 Report | `#/run/:id/report` | Draft / final report; print or save as PDF |

◆ = the Registered Valuer approves. Steps 4–5 open only after Gate 1; after sign-off the run is locked. The AI fairness review is labelled as **not** the statutory fairness opinion, which must come from a SEBI-registered merchant banker.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # maths and gates
npm run build    # static site in dist/
```

Pushing to `main` runs the tests and deploys to GitHub Pages (Settings → Pages → Source: GitHub Actions).

## How it is put together

- `src/data/sample.ts` – the sample run exported from the Python engine (values, workings, AI weight suggestions, scenarios, weight-independent review findings).
- `src/services/finvalue.ts` – all data access and the gate rules (`runSample`, `getRun`, `approveWeights`, `saveDetails`, `signOff`). Runs are kept in the browser's localStorage. To connect the engine, replace these functions with calls to a Python API; the screens don't change.
- `src/lib/finance.ts` – weighted values, the 1000 : N format and the weight-dependent fairness checks, mirroring the engine so the screens stay live while the valuer types.
- `src/pages/` – one file per screen; `src/components/` – layout and UI pieces.

React 18, TypeScript, Vite, Tailwind CSS, React Router (hash routes, so it works on GitHub Pages).

## Not built yet

Uploading your own files (needs the engine), the LLM narrative layer and chat, annual-report PDF reading, BSE/NSE price fetch, and .docx export.
