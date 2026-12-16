import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Button, PageHead } from "./components/ui";
import type { Run } from "./lib/types";
import { useRun } from "./state/useRun";
import Checks from "./pages/Checks";
import Ratio from "./pages/Ratio";
import Report from "./pages/Report";
import Signoff from "./pages/Signoff";
import Upload from "./pages/Upload";
import Weights from "./pages/Weights";

const SCREENS: Record<string, (p: { run: Run }) => JSX.Element> = {
  checks: Checks, weights: Weights, ratio: Ratio, signoff: Signoff, report: Report,
};
const defaultScreen = (run: Run) => (run.gate2 ? "report" : run.gate1 ? "ratio" : "checks");

function NotFound() {
  return (
    <Layout current="upload">
      <PageHead title="Not found" lead="This run doesn't exist in this browser. Runs are kept in this browser only." />
      <div><Button to="/">Back to upload</Button></div>
    </Layout>
  );
}

function RunRoute() {
  const { id, screen } = useParams();
  const run = useRun(id);
  if (!run) return <NotFound />;
  if (!screen) return <Navigate to={`/run/${run.id}/${defaultScreen(run)}`} replace />;
  const Screen = SCREENS[screen];
  if (!Screen) return <NotFound />;
  // Ratio and sign-off open only after Gate 1, as in the engine.
  if ((screen === "ratio" || screen === "signoff") && !run.gate1) return <Navigate to={`/run/${run.id}/weights`} replace />;
  return <Screen key={screen} run={run} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Upload />} />
      <Route path="/run/:id" element={<RunRoute />} />
      <Route path="/run/:id/:screen" element={<RunRoute />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
