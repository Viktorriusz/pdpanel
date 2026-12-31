import { Fragment } from "react";
import Link from "next/link";
import Shell, { pendingOf } from "@/components/Shell";
import { RankBadge } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { DIVISIONS, rankName, RANKS, TIER_LABEL, type Tier } from "@/lib/ranks";
import { computeStats, displayName } from "@/lib/stats";
import { getState } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Roster({
  searchParams,
}: {
  searchParams: Promise<{ osztaly?: string; ok?: string; hiba?: string }>;
}) {
  const me = await requireMember();
  const sp = await searchParams;
  const filter = sp.osztaly && DIVISIONS.includes(sp.osztaly) ? sp.osztaly : null;

  const { members: all, limits: limitsObj } = await getState();
  const members = Object.values(all).filter((m) => m.status === "active");
  const limits = new Map(Object.entries(limitsObj).map(([k, v]) => [Number(k), v]));

  const rows = members
    .map((m) => ({ m, s: computeStats(m) }))
    .sort((a, b) => (b.m.rank ?? 0) - (a.m.rank ?? 0) || b.s.points - a.s.points);

  const visible = filter ? rows.filter((r) => r.m.division === filter) : rows;
  const countByRank = (rank: number) => members.filter((m) => m.rank === rank).length;

  // Előléptetésre jogosultak rangonként, pont szerint rendezve
  const eligibleGroups = RANKS.filter((r) => r.id <= 6)
    .map((r) => ({
      from: r.id,
      to: r.id + 1,
      full: countByRank(r.id + 1) >= (limits.get(r.id + 1) ?? 0),
      list: rows.filter((x) => x.m.rank === r.id && x.s.next?.eligible).sort((a, b) => b.s.points - a.s.points),
    }))
    .filter((g) => g.list.length > 0);

  const tiers: Tier[] = ["parancsnoksag", "tiszt", "altiszt", "beosztott"];

  return (
    <Shell me={me} active="allomany" flash={sp} pendingCount={pendingOf(all)}>
      <div className="page-head">
        <div>
          <h1>Állomány</h1>
          <div className="muted">{members.length} aktív tag</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h2>Rangok betöltöttsége</h2>
          <div className="table-wrap">
            <table>
              <tbody>
                {tiers.map((t) => (
                  <Fragment key={t}>
                    <tr>
                      <td colSpan={3} className="small muted" style={{ paddingTop: 14 }}>
                        {TIER_LABEL[t]}
                      </td>
                    </tr>
                    {RANKS.filter((r) => r.tier === t)
                      .slice()
                      .reverse()
                      .map((r) => {
                        const c = countByRank(r.id);
                        const l = limits.get(r.id) ?? 0;
                        return (
                          <tr key={r.id}>
                            <td>
                              <RankBadge rank={r.id} />
                            </td>
                            <td className="num">
                              {c} / {l}
                            </td>
                            <td style={{ width: 90 }}>
                              {l === 0 ? (
                                <span className="badge b-muted">Zárva</span>
                              ) : c >= l ? (
                                <span className="badge b-warn">Betelt</span>
                              ) : (
                                <span className="badge b-ok">{l - c} hely</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Előléptetésre jogosultak</h2>
          <p className="small muted" style={{ marginTop: -6 }}>
            Akik a mért feltételeket (idő, óra) teljesítették. A vizsgát és az egyéb feltételeket a döntéshozó ellenőrzi.
            Betelt rangnál a pontszám dönt.
          </p>
          {eligibleGroups.length === 0 ? (
            <div className="empty">Jelenleg senki nem jogosult.</div>
          ) : (
            eligibleGroups.map((g) => (
              <div key={g.from} style={{ marginBottom: 14 }}>
                <h3>
                  {rankName(g.from)} → {rankName(g.to)}{" "}
                  {g.full ? <span className="badge b-warn">Betelt</span> : <span className="badge b-ok">Van hely</span>}
                </h3>
                <table>
                  <tbody>
                    {g.list.map((x, i) => (
                      <tr key={x.m.id}>
                        <td style={{ width: 30 }} className="muted">
                          {i + 1}.
                        </td>
                        <td>
                          <Link href={`/allomany/${x.m.id}`}>{displayName(x.m)}</Link>
                        </td>
                        <td className="num">{x.s.points} pont</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card">
        <h2>Névsor</h2>
        <div className="chips">
          <Link href="/allomany" className={`chip ${!filter ? "active" : ""}`}>
            Mindenki
          </Link>
          {DIVISIONS.map((d) => (
            <Link key={d} href={`/allomany?osztaly=${encodeURIComponent(d)}`} className={`chip ${filter === d ? "active" : ""}`}>
              {d}
            </Link>
          ))}
        </div>
        {visible.length === 0 ? (
          <div className="empty">Nincs tag ebben a szűrésben.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Név</th>
                  <th>Rang</th>
                  <th>Osztály</th>
                  <th className="num">Napok a rangban</th>
                  <th className="num">Óra</th>
                  <th className="num">Pont</th>
                  <th>Előrelépés</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(({ m, s }) => (
                  <tr key={m.id}>
                    <td>
                      <Link href={`/allomany/${m.id}`}>{displayName(m)}</Link>
                      <div className="small muted">{m.discordName}</div>
                    </td>
                    <td>
                      <RankBadge rank={m.rank} />
                    </td>
                    <td className="small">{m.division ?? "—"}</td>
                    <td className="num">{s.daysInRank}</td>
                    <td className="num">{s.hours}</td>
                    <td className={`num ${s.points < 0 ? "neg" : ""}`}>{s.points}</td>
                    <td>
                      {!s.next ? (
                        <span className="badge b-muted">Kinevezés</span>
                      ) : s.next.eligible ? (
                        <span className="badge b-ok">Jogosult</span>
                      ) : (
                        <span className="small muted">
                          {Math.min(s.daysInRank, s.next.weeks * 7)}/{s.next.weeks * 7} nap ·{" "}
                          {Math.min(s.hours, s.next.hoursNeeded)}/{s.next.hoursNeeded} óra
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}
