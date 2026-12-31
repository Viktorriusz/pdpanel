import Link from "next/link";
import { notFound } from "next/navigation";
import Shell, { pendingOf } from "@/components/Shell";
import { NextRankBox, RankBadge, RankOptions } from "@/components/ui";
import { addPoints, deactivateMember, updateMember } from "@/app/actions";
import { requireMember } from "@/lib/auth";
import { getEntries, getRankLog, getState } from "@/lib/db";
import { CATEGORIES, categoryShort, DIVISIONS, PERM, rankName, type Category } from "@/lib/ranks";
import { computeStats, displayName, fmtDate, fmtDateTime } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; hiba?: string }>;
}) {
  const me = await requireMember();
  const { id } = await params;
  const flash = await searchParams;

  const [{ members }, entries, changes] = await Promise.all([getState(), getEntries(id), getRankLog(id)]);
  const m = members[id];
  if (!m) notFound();

  const myRank = me.rank;
  const isMe = m.id === me.id;
  const canAddPoints = myRank >= PERM.ADD_POINTS && !isMe && m.status === "active";
  const canManage = myRank >= PERM.MANAGE && !isMe && (m.rank === null || m.rank < myRank || myRank === PERM.CHIEF);
  const stats = computeStats(m);
  const sinceTs = m.rankSince ? new Date(m.rankSince).getTime() : Infinity;
  const who = (pid: string | null) => (pid ? displayName(members[pid]) : "Rendszer");

  const categories = (Object.keys(CATEGORIES) as Category[]).filter((c) => myRank >= CATEGORIES[c].minRank);

  return (
    <Shell me={me} active="allomany" flash={flash} pendingCount={pendingOf(members)}>
      <p className="small">
        <Link href="/allomany">← Vissza az állományhoz</Link>
      </p>
      <div className="page-head">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {m.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="avatar" style={{ width: 56, height: 56 }} src={m.avatarUrl} alt="" />
          )}
          <div>
            <h1>{displayName(m)}</h1>
            <div className="muted">
              <RankBadge rank={m.rank} /> &nbsp;{m.division ?? "Nincs osztály"}
              {m.status !== "active" && (
                <>
                  {" "}
                  &nbsp;<span className="badge b-bad">{m.status === "pending" ? "Várólistán" : "Inaktív"}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="stack">
          <div className="card">
            <h2>Adatok</h2>
            <dl className="kv">
              <dt>Discord</dt>
              <dd>{m.discordName}</dd>
              <dt>Belépett</dt>
              <dd>{fmtDate(m.joinedAt)}</dd>
              <dt>Jelenlegi rangban</dt>
              <dd>
                {fmtDate(m.rankSince)} óta ({stats.daysInRank} nap)
              </dd>
              <dt>Pont a rangban</dt>
              <dd className={stats.points < 0 ? "neg" : ""}>{stats.points}</dd>
              <dt>Óra a rangban</dt>
              <dd>{stats.hours}</dd>
              <dt>Utolsó figyelm.</dt>
              <dd>{fmtDate(stats.lastWarningAt)}</dd>
            </dl>
          </div>

          {m.status === "active" && (
            <div className="card">
              <h2>Előrelépés</h2>
              <NextRankBox stats={stats} />
            </div>
          )}

          {canAddPoints && (
            <div className="card">
              <h2>Pont vagy óra rögzítése</h2>
              <form action={addPoints}>
                <input type="hidden" name="member_id" value={m.id} />
                <div className="row">
                  <div className="field">
                    <label htmlFor="category">Kategória</label>
                    <select id="category" name="category" defaultValue="hour">
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORIES[c].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field" style={{ flex: "0 1 120px" }}>
                    <label htmlFor="hours">Óra (csak órához)</label>
                    <input id="hours" name="hours" type="number" step="0.5" min="0.5" max="24" placeholder="pl. 3" />
                  </div>
                  {myRank >= PERM.CORRECTION && (
                    <div className="field" style={{ flex: "0 1 140px" }}>
                      <label htmlFor="amount">Pont (csak korrekció)</label>
                      <input id="amount" name="amount" type="number" min="-200" max="200" placeholder="pl. -10" />
                    </div>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="reason">Indoklás (kötelező)</label>
                  <textarea id="reason" name="reason" required maxLength={500} placeholder="pl. Esti szolgálat, 18:00–21:00" />
                </div>
                <button type="submit">Rögzítés</button>
              </form>
            </div>
          )}

          {canManage && m.status === "active" && (
            <div className="card">
              <h2>Rang és beosztás</h2>
              <form action={updateMember}>
                <input type="hidden" name="id" value={m.id} />
                <div className="field">
                  <label htmlFor="character_name">Karakternév</label>
                  <input id="character_name" name="character_name" defaultValue={m.characterName ?? ""} required maxLength={60} />
                </div>
                <div className="row">
                  <div className="field">
                    <label htmlFor="rank">Rang</label>
                    <select id="rank" name="rank" defaultValue={m.rank ?? 1}>
                      <RankOptions maxExclusive={myRank} includeAll={myRank === PERM.CHIEF} />
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="division">Osztály</label>
                    <select id="division" name="division" defaultValue={m.division ?? ""}>
                      <option value="">— nincs —</option>
                      {DIVISIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="small muted" style={{ marginTop: 0 }}>
                  Rangváltáskor az új rangban töltött idő és a pontok nulláról indulnak. A ranglimitet a rendszer ellenőrzi.
                </p>
                <button type="submit">Mentés</button>
              </form>
              <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "18px 0" }} />
              <form action={deactivateMember}>
                <input type="hidden" name="id" value={m.id} />
                <p className="small muted" style={{ marginTop: 0 }}>
                  Kilépés, kirúgás vagy tartós inaktivitás esetén. A tag elveszíti a hozzáférést, a helye felszabadul. A
                  várólistáról később visszavehető.
                </p>
                <button type="submit" className="danger">
                  Inaktiválás
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <h2>Pontbejegyzések</h2>
            {entries.length === 0 ? (
              <div className="empty">Nincs bejegyzés.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Dátum</th>
                      <th>Bejegyzés</th>
                      <th className="num">Pont</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((e) => {
                      const old = new Date(e.at).getTime() < sinceTs;
                      return (
                        <tr key={e.id} style={old ? { opacity: 0.5 } : undefined}>
                          <td className="small muted">{fmtDateTime(e.at)}</td>
                          <td>
                            {categoryShort(e.category)}
                            {e.hours ? ` (${e.hours} óra)` : ""}
                            <div className="small muted">{e.reason}</div>
                            <div className="small muted">Rögzítette: {who(e.actorId)}</div>
                          </td>
                          <td className={`num ${e.amount >= 0 ? "pos" : "neg"}`}>
                            {e.amount > 0 ? "+" : ""}
                            {e.amount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="small muted">Halványan: korábbi rangban szerzett, már nem számít bele.</p>
              </div>
            )}
          </div>

          <div className="card">
            <h2>Rangtörténet</h2>
            {changes.length === 0 ? (
              <div className="empty">Nincs rangváltozás.</div>
            ) : (
              <table>
                <tbody>
                  {changes.map((c) => (
                    <tr key={c.id}>
                      <td className="small muted">{fmtDateTime(c.at)}</td>
                      <td>
                        {c.newStatus === "inactive" && c.oldStatus !== "inactive"
                          ? "Inaktiválva"
                          : c.oldStatus !== "active" && c.newStatus === "active"
                            ? `Felvéve: ${rankName(c.newRank)}`
                            : `${rankName(c.oldRank)} → ${rankName(c.newRank)}`}
                        <div className="small muted">Módosította: {who(c.actorId)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
