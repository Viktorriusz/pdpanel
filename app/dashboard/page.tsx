import Link from "next/link";
import Shell, { pendingOf } from "@/components/Shell";
import { NextRankBox, RankBadge } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getEntries, getState } from "@/lib/db";
import { categoryShort, PERM, RANKS } from "@/lib/ranks";
import { computeStats, fmtDate, fmtDateTime } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; hiba?: string }>;
}) {
  const me = await requireMember();
  const flash = await searchParams;
  const [{ members, limits }, entries] = await Promise.all([getState(), getEntries(me.id)]);

  const stats = computeStats(me);
  const active = Object.values(members).filter((m) => m.status === "active");
  const totalLimit = RANKS.reduce((s, r) => s + (limits[r.id] ?? 0), 0);
  const nextRankFull =
    stats.next && active.filter((m) => m.rank === stats.next!.rank).length >= (limits[stats.next.rank] ?? 0);

  return (
    <Shell me={me} active="dashboard" flash={flash} pendingCount={pendingOf(members)}>
      <div className="page-head">
        <div>
          <h1>Szia, {me.characterName ?? me.discordName}!</h1>
          <div className="muted">
            <RankBadge rank={me.rank} /> &nbsp;{me.division ?? "Nincs osztály"} · Belépett: {fmtDate(me.joinedAt)}
          </div>
        </div>
        <Link className="btn" href={`/allomany/${me.id}`}>
          Saját adatlap
        </Link>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="stat-label">Pontok a jelenlegi rangban</div>
          <div className={`stat-value ${stats.points < 0 ? "neg" : ""}`}>{stats.points}</div>
        </div>
        <div className="card">
          <div className="stat-label">Szolgálati óra a rangban</div>
          <div className="stat-value">{stats.hours}</div>
        </div>
        <div className="card">
          <div className="stat-label">Napok a rangban</div>
          <div className="stat-value">{stats.daysInRank}</div>
        </div>
        <div className="card">
          <div className="stat-label">Állomány létszáma</div>
          <div className="stat-value">
            {active.length} <span className="muted" style={{ fontSize: 16 }}>/ {totalLimit}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Előrelépés</h2>
          <NextRankBox stats={stats} />
          {nextRankFull && (
            <p className="small" style={{ marginTop: 10 }}>
              <span className="badge b-warn">A következő rang jelenleg betelt</span>
              <br />
              <span className="muted">Ha felszabadul egy hely, a jogosultak közül a legtöbb pontos kapja.</span>
            </p>
          )}
        </div>

        <div className="card">
          <h2>Legutóbbi bejegyzéseim</h2>
          {entries.length === 0 ? (
            <div className="empty">Még nincs bejegyzésed.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <tbody>
                  {entries.slice(0, 8).map((e) => (
                    <tr key={e.id}>
                      <td className="small muted">{fmtDateTime(e.at)}</td>
                      <td>
                        {categoryShort(e.category)}
                        {e.hours ? ` (${e.hours} óra)` : ""}
                        <div className="small muted">{e.reason}</div>
                      </td>
                      <td className={`num ${e.amount >= 0 ? "pos" : "neg"}`}>
                        {e.amount > 0 ? "+" : ""}
                        {e.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {me.rank >= PERM.ADD_POINTS && (
        <p className="muted small" style={{ marginTop: 20 }}>
          Pontot adni és órát rögzíteni a tag adatlapján tudsz: Állomány → a tag neve.
        </p>
      )}
    </Shell>
  );
}
