import { campaignTableById } from "@/data/campaignTables";
import { missionById } from "@/data/missions";
import { objectiveStatusMessage } from "@/engine/campaignEngine";
import { calculateAccuracy } from "@/engine/scoring";
import type { CampaignRun } from "@/types/progression";

const progress = (value: number, target: number) => Math.min(100, Math.max(0, value / Math.max(1, target) * 100));

export function RunObjective({ run }: { run: CampaignRun }) {
  const table = campaignTableById[run.tableId];
  const mission = missionById[run.mission.missionId];
  const accuracy = calculateAccuracy(run.correct, run.decisions);
  const status = objectiveStatusMessage(run);
  return (
    <section className="run-objective" aria-label="Run objective">
      <div className="objective-title">
        <span>RUN OBJECTIVE</span>
        <strong>{table.name}</strong>
        <em className={`pace-status ${run.status}`}>{status}</em>
      </div>
      <div className="objective-progress">
        <div>
          <span>Bankroll <b>${run.bankroll.toLocaleString()} / ${run.objective.bankrollTarget.toLocaleString()}</b></span>
          <i><b style={{ width: `${progress(run.bankroll - run.startingBankroll, run.objective.bankrollTarget - run.startingBankroll)}%` }} /></i>
        </div>
        <div className={run.handsPlayed < run.objective.minimumHands ? "gated" : ""}>
          <span>Accuracy <b>{accuracy}% / {run.objective.accuracyTarget}%</b></span>
          <i><b style={{ width: `${progress(accuracy, run.objective.accuracyTarget)}%` }} /></i>
          {run.handsPlayed < run.objective.minimumHands && <small>Counts for completion after Hand {run.objective.minimumHands}</small>}
        </div>
      </div>
      <div className="objective-hands">
        <span>HANDS</span>
        <strong>{run.handsPlayed} / {run.objective.maximumHands}</strong>
        <small>{Math.max(0, run.objective.maximumHands - run.handsPlayed)} remaining</small>
      </div>
      <div className="objective-mission">
        <span>MISSION · {run.mission.current}/{run.mission.target}</span>
        <strong>{mission?.title}</strong>
        <small>{mission?.description}</small>
      </div>
    </section>
  );
}
