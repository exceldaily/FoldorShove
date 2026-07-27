import type { RunMission } from "@/types/progression";

export const runMissions: RunMission[] = [
  { id: "disciplined-folds", title: "Discipline Wins", description: "Make three correct disciplined folds.", criterion: "correct-fold", target: 3, xpReward: 140, masteryBonus: 250 },
  { id: "five-clean-hands", title: "Clean Session", description: "Complete five hands without a Poor decision.", criterion: "no-poor-hands", target: 5, xpReward: 120, masteryBonus: 200 },
  { id: "bluff-catcher", title: "Bluff Catcher", description: "Make two strategically correct calls.", criterion: "correct-call", target: 2, xpReward: 140, masteryBonus: 250 },
  { id: "value-bets", title: "Thin Value", description: "Make three correct value bets or raises.", criterion: "correct-value-bet", target: 3, xpReward: 160, masteryBonus: 300 },
  { id: "station-discipline", title: "No Fancy Play", description: "Avoid a strategically poor bluff against the Calling Station.", criterion: "avoid-station-bluff", target: 1, xpReward: 100, masteryBonus: 200 },
  { id: "seventy-percent", title: "Process First", description: "Complete ten hands with at least 70% accuracy.", criterion: "accuracy-after-hands", target: 10, xpReward: 180, masteryBonus: 350 },
  { id: "river-folds", title: "River Discipline", description: "Correctly fold to river aggression twice.", criterion: "river-fold", target: 2, xpReward: 160, masteryBonus: 300 },
  { id: "short-shoves", title: "Commitment Point", description: "Make two correct short-stack shove decisions.", criterion: "short-stack-shove", target: 2, xpReward: 160, masteryBonus: 300 },
  { id: "shove-control", title: "Measured Pressure", description: "Finish the run with no more than two All In actions.", criterion: "limit-all-in", target: 1, xpReward: 100, masteryBonus: 200 },
  { id: "bankroll-recovery", title: "Steady Hands", description: "Recover after falling below half the starting bankroll.", criterion: "bankroll-recovery", target: 1, xpReward: 180, masteryBonus: 350 },
  { id: "read-maniac", title: "Tame the Maniac", description: "Make three correct decisions against the Maniac.", criterion: "correct-vs-opponent", target: 3, xpReward: 140, masteryBonus: 250, opponentId: "maniac" },
  { id: "read-rock", title: "Crack the Rock", description: "Make three correct decisions against the Rock.", criterion: "correct-vs-opponent", target: 3, xpReward: 140, masteryBonus: 250, opponentId: "rock" },
  { id: "five-strong", title: "In the Zone", description: "Make five consecutive Strong or Optimal decisions.", criterion: "strong-streak", target: 5, xpReward: 170, masteryBonus: 325 },
  { id: "draw-reader", title: "Count the Outs", description: "Correctly identify two drawing-hand or equity situations.", criterion: "drawing-hand", target: 2, xpReward: 130, masteryBonus: 225 },
  { id: "clean-rivers", title: "Close Clean", description: "Complete the table without a Poor river decision.", criterion: "no-poor-river", target: 1, xpReward: 170, masteryBonus: 325 },
];

export const missionById = Object.fromEntries(
  runMissions.map((mission) => [mission.id, mission]),
) as Record<string, RunMission>;
