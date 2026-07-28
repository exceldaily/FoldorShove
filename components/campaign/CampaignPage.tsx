"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { botById } from "@/data/botProfiles";
import { campaignTableById, campaignTables } from "@/data/campaignTables";
import { tableTierByOrder } from "@/data/tableTiers";
import { createCampaignRun } from "@/engine/campaignEngine";
import { loadGameData, saveGameData } from "@/lib/progressionStore";
import type { PersistedGameData } from "@/types/progression";

const money = (value: number) => `$${value.toLocaleString()}`;

export function CampaignPage() {
  const router = useRouter();
  const [data, setData] = useState<PersistedGameData | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setData(loadGameData()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const start = (tableId: string) => {
    if (!data) return;
    if (data.activeCampaignRun && data.activeCampaignRun.tableId !== tableId) {
      const activeName = campaignTableById[data.activeCampaignRun.tableId]?.name ?? "current table";
      if (!window.confirm(`Abandon your active ${activeName} run and start this table?`)) return;
    }
    const table = campaignTableById[tableId];
    const nonce = globalThis.crypto.randomUUID();
    const run = createCampaignRun(table, `campaign-${tableId}-${nonce}`);
    saveGameData({ ...data, activeCampaignRun: run });
    router.push("/play");
  };

  return (
    <main className="page-shell campaign-page">
      <div className="page-intro split campaign-intro">
        <div>
          <span className="eyebrow">The Bankroll Climb</span>
          <h1>Earn your seat at the next table.</h1>
          <p>Build the target bankroll and maintain the required decision accuracy before the hand clock expires. The cards affect the chips. Your decisions determine mastery.</p>
        </div>
        <div className="campaign-ledger">
          <span>CAMPAIGN LEDGER</span>
          <strong>{data?.campaignProgress.completedTableIds.length ?? 0}<small>/ 5 tables cleared</small></strong>
          <i><b style={{ width: `${((data?.campaignProgress.completedTableIds.length ?? 0) / 5) * 100}%` }} /></i>
          <small>{(data?.campaignProgress.totalMasteryScore ?? 0).toLocaleString()} lifetime mastery</small>
        </div>
      </div>

      {data?.activeCampaignRun && (
        <section className="active-run-banner">
          <div>
            <span className="eyebrow">Run in progress</span>
            <h2>{campaignTableById[data.activeCampaignRun.tableId]?.name}</h2>
            <p>Hand {data.activeCampaignRun.handNumber} · ${data.activeCampaignRun.bankroll.toLocaleString()} bankroll</p>
          </div>
          <Link className="btn primary" href="/play">Resume run →</Link>
        </section>
      )}

      <section className="campaign-path" aria-label="Campaign tables">
        {campaignTables.map((table, index) => {
          const progress = data?.campaignProgress.tableProgress[table.id];
          const unlocked = data?.campaignProgress.unlockedTableIds.includes(table.id) ?? index === 0;
          const complete = data?.campaignProgress.completedTableIds.includes(table.id) ?? false;
          const presentation = tableTierByOrder[table.order];
          return (
            <div className="campaign-stop" key={table.id}>
              {index > 0 && <div className={`path-rail ${unlocked ? "open" : ""}`}><i /></div>}
              <article className={`campaign-table-card table-tier-${table.order} ${!unlocked ? "locked" : ""} ${complete ? "complete" : ""}`}>
                <header>
                  <div>
                    <span>{table.roomLabel}</span>
                    <h2>{table.name}</h2>
                    <small>{table.difficulty}</small>
                  </div>
                  <div className="table-emblem" aria-label={complete ? "Completed" : unlocked ? "Unlocked" : "Locked"}>
                    {complete ? "✓" : unlocked ? String(table.order).padStart(2, "0") : "◆"}
                  </div>
                </header>
                <div className="campaign-table-showcase">
                  <div className="campaign-mini-table" aria-hidden="true">
                    <i /><i /><i /><i />
                    <b>F/S</b>
                  </div>
                  <small><b>{presentation.name}</b><span>{presentation.material}</span></small>
                  <div className="campaign-opponents" aria-label="Available opponents">
                    {table.opponents.map((id) => (
                      <span title={botById[id].name} key={id}>
                        <Image alt="" height={68} src={botById[id].portrait} unoptimized width={68} />
                        <b>{botById[id].initials}</b>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="campaign-requirements">
                  <div><span>STARTING STACK</span><strong>{money(table.startingBankroll)}</strong></div>
                  <div><span>TARGET</span><strong>{money(table.targetBankroll)}</strong></div>
                  <div><span>ACCURACY</span><strong>{table.requiredAccuracy}%</strong></div>
                  <div><span>HAND CLOCK</span><strong>{table.maximumHands}</strong></div>
                </div>
                <div className="campaign-best">
                  <span>BEST MASTERY <b>{progress?.bestMasteryScore.toLocaleString() ?? "—"}</b></span>
                  <span>BEST ACCURACY <b>{progress ? `${progress.bestAccuracy}%` : "—"}</b></span>
                </div>
                {unlocked ? (
                  <button className="btn primary campaign-play" onClick={() => start(table.id)}>
                    {complete ? "Play again" : "Play table"} →
                  </button>
                ) : (
                  <button className="btn campaign-play" disabled>
                    Clear {campaignTableById[table.unlockAfter!]?.name}
                  </button>
                )}
              </article>
            </div>
          );
        })}
      </section>
    </main>
  );
}
