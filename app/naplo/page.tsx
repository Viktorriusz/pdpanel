import Link from "next/link";
import Shell, { pendingOf } from "@/components/Shell";
import { requireMember } from "@/lib/auth";
import { getLog, getState } from "@/lib/db";
import { categoryShort, PERM, rankName } from "@/lib/ranks";
import { displayName, fmtDateTime } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function LogPage() {
  const me = await requireMember(PERM.MANAGE);
  const [{ members }, items] = await Promise.all([getState(), getLog(300)]);
  const name = (id: string | null) => (id ? displayName(members[id]) : "Rendszer");

  return (
    <Shell me={me} active="naplo" pendingCount={pendingOf(members)}>
      <div className="page-head">
        <div>
          <h1>Napló</h1>
          <div className="muted">Minden pontbejegyzés és rangváltozás: ki, mikor, kinek. Nem törölhető.</div>
        </div>
      </div>
      <div className="card">
        {items.length === 0 ? (
          <div className="empty">Még nincs esemény.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Időpont</th>
                  <th>Ki</th>
                  <th>Kinek</th>
                  <th>Esemény</th>
                  <th className="num">Pont</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) =>
                  it.type === "point" ? (
                    <tr key={it.id}>
                      <td className="small muted">{fmtDateTime(it.at)}</td>
                      <td>{name(it.actorId)}</td>
                      <td>
                        <Link href={`/allomany/${it.memberId}`}>{name(it.memberId)}</Link>
                      </td>
                      <td>
                        {categoryShort(it.category)}
                        {it.hours ? ` (${it.hours} óra)` : ""}
                        <div className="small muted">{it.reason}</div>
                      </td>
                      <td className={`num ${it.amount >= 0 ? "pos" : "neg"}`}>
                        {it.amount > 0 ? "+" : ""}
                        {it.amount}
                      </td>
                    </tr>
                  ) : (
                    <tr key={it.id}>
                      <td className="small muted">{fmtDateTime(it.at)}</td>
                      <td>{name(it.actorId)}</td>
                      <td>
                        <Link href={`/allomany/${it.memberId}`}>{name(it.memberId)}</Link>
                      </td>
                      <td>
                        {it.newStatus === "inactive" && it.oldStatus !== "inactive"
                          ? "Inaktiválás"
                          : it.oldStatus !== "active" && it.newStatus === "active"
                            ? `Felvétel: ${rankName(it.newRank)}`
                            : (it.newRank ?? 0) > (it.oldRank ?? 0)
                              ? `Előléptetés: ${rankName(it.oldRank)} → ${rankName(it.newRank)}`
                              : `Lefokozás: ${rankName(it.oldRank)} → ${rankName(it.newRank)}`}
                      </td>
                      <td className="num muted">—</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}
