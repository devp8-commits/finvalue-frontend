# FinValue front end

The screens of **FinValue**, a share exchange ratio app for Indian mergers, as a React web app. It follows the FinValue wireframes and the local app in the engine repo, and runs on a sample merger so it can be shown in a browser with no setup.

**Engine (the numbers):** [devp8-commits/GROUP-ISP-18-19-](https://github.com/devp8-commits/GROUP-ISP-18-19-) (Python). This front end does not value companies; its sample data is exported from that engine.

## Screens

| Step | Route | What it shows |
|---|---|---|
| 1 Sign in & KYC | `#/` | Sign-in (email, password) and KYC (name, PAN, role, IBBI no.). Demo gate, see below |
| 2 Find case | `#/cases` | Enter a case no., account no. or registration no.; a new number opens a new case file |
| 3 Case file | `#/case/:id` | Upload the company workbooks, share price CSVs and peer multiples for this case |
| 4 Checks & values | `#/run/:id/checks` | Consistency checks, value per share by method, market price data, workings |
| 5 Approve weights ◆ | `#/run/:id/weights` | Each company's methods with the AI suggested weight and reason; the valuer's weights; totals and ratio update live; Gate 1 |
| 6 Ratio & fairness | `#/run/:id/ratio` | Ratio as 1000 : N, range across weight scenarios, AI fairness review |
| 7 Details & sign-off ◆ | `#/run/:id/signoff` | Rule 8(3) details, Gate 2, before-you-sign checklist, decision log |
| 8 Report | `#/run/:id/report` | Draft / final report; print or save as PDF |

◆ = the Registered Valuer approves. Steps 6–7 open only after Gate 1; after sign-off the run is locked. Steps 1–3 come first: sign in, find the case, and attach its files; then the valuation runs from the case file.

**Sign-in and KYC are a demo gate, not real authentication.** Any valid email and a password of 8+ characters signs in, and the password is never stored. The session stays in this browser. Replace `signIn` and `signOut` in `src/services/auth.ts` with calls to a real identity service before using this with real clients.

Uploaded files are recorded against the case (name, size, type); their contents are not read yet, so valuations still use the sample numbers. The AI fairness review is labelled as **not** the statutory fairness opinion, which must come from a SEBI-registered merchant banker.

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
- `src/services/auth.ts` – sign-in and session (demo). `src/services/cases.ts` – case files and attached files.
- `src/lib/intake.ts` – checks for the sign-in, KYC and case number fields.
- `src/pages/` – one file per screen; `src/components/` – layout (sidebar on laptops, pills on phones) and UI pieces.

React 18, TypeScript, Vite, Tailwind CSS, React Router (hash routes, so it works on GitHub Pages).

## Not built yet

Reading uploaded files (needs the engine), a real sign-in and KYC check, the LLM narrative layer and chat, annual-report PDF reading, BSE/NSE price fetch, and .docx export.
