import Shell, { pendingOf } from "@/components/Shell";
import { RankOptions } from "@/components/ui";
import { approveMember, deactivateMember } from "@/app/actions";
import { requireMember } from "@/lib/auth";
import { getState } from "@/lib/db";
import { DIVISIONS, PERM } from "@/lib/ranks";
import { fmtDateTime } from "@/lib/stats";
import type { Member } from "@/lib/types";

export const dynamic = "force-dynamic";

function ApproveForm({ p, myRank, label }: { p: Member; myRank: number; label: string }) {
  return (
    <form action={approveMember} className="row" style={{ alignItems: "flex-end" }}>
      <input type="hidden" name="id" value={p.id} />
      <div className="field">
        <label>Karakternév</label>
        <input name="character_name" defaultValue={p.characterName ?? ""} required maxLength={60} placeholder="pl. John Smith" />
      </div>
      <div className="field">
        <label>Rang</label>
        <select name="rank" defaultValue={1}>
          <RankOptions maxExclusive={myRank} includeAll={myRank === PERM.CHIEF} />
        </select>
      </div>
      <div className="field">
        <label>Osztály</label>
        <select name="division" defaultValue="Járőrszolgálat">
          <option value="">— nincs —</option>
          {DIVISIONS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div className="field" style={{ flex: "0 0 auto" }}>
        <button type="submit">{label}</button>
      </div>
    </form>
  );
}

export default async function WaitingList({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; hiba?: string }>;
}) {
  const me = await requireMember(PERM.MANAGE);
  const flash = await searchParams;
  const { members } = await getState();
  const all = Object.values(members);
  const pending = all.filter((m) => m.status === "pending").sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  const inactive = all.filter((m) => m.status === "inactive").sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <Shell me={me} active="varolista" flash={flash} pendingCount={pendingOf(members)}>
      <div className="page-head">
        <div>
          <h1>Várólista</h1>
          <div className="muted">Akik beléptek Discorddal, de még nincs hozzáférésük.</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Jóváhagyásra vár ({pending.length})</h2>
        {pending.length === 0 ? (
          <div className="empty">Nincs várakozó.</div>
        ) : (
          pending.map((p) => (
            <div key={p.id} style={{ borderTop: "1px solid var(--border)", padding: "14px 0" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                {p.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar" src={p.avatarUrl} alt="" />
                )}
                <div>
                  <strong>{p.discordName}</strong>
                  <div className="small muted">
                    Discord ID: {p.id} · Belépett: {fmtDateTime(p.createdAt)}
                  </div>
                </div>
                <form action={deactivateMember} style={{ marginLeft: "auto" }}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="return_to" value="/varolista" />
                  <button type="submit" className="secondary">
                    Elutasítás
                  </button>
                </form>
              </div>
              <ApproveForm p={p} myRank={me.rank} label="Felvétel" />
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h2>Korábbi tagok ({inactive.length})</h2>
        <p className="small muted" style={{ marginTop: -6 }}>
          Inaktivált vagy elutasított felhasználók. Ha valaki visszatér, innen újra felvehető.
        </p>
        {inactive.length === 0 ? (
          <div className="empty">Nincs korábbi tag.</div>
        ) : (
          inactive.map((p) => (
            <div key={p.id} style={{ borderTop: "1px solid var(--border)", padding: "14px 0" }}>
              <div style={{ marginBottom: 8 }}>
                <strong>{p.characterName ?? p.discordName}</strong>
                <span className="small muted"> · {p.discordName}</span>
              </div>
              <ApproveForm p={p} myRank={me.rank} label="Visszavétel" />
            </div>
          ))
        )}
      </div>
    </Shell>
  );
}
