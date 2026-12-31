import Shell, { pendingOf } from "@/components/Shell";
import { RankBadge } from "@/components/ui";
import { saveLimits } from "@/app/actions";
import { requireMember } from "@/lib/auth";
import { getState } from "@/lib/db";
import { PERM, RANKS } from "@/lib/ranks";

export const dynamic = "force-dynamic";

export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; hiba?: string }>;
}) {
  const me = await requireMember(PERM.CHIEF);
  const flash = await searchParams;
  const { members, limits } = await getState();
  const active = Object.values(members).filter((m) => m.status === "active");
  const total = RANKS.reduce((s, r) => s + (limits[r.id] ?? 0), 0);

  return (
    <Shell me={me} active="beallitasok" flash={flash} pendingCount={pendingOf(members)}>
      <div className="page-head">
        <div>
          <h1>Beállítások</h1>
          <div className="muted">Csak a Rendőrfőkapitány látja.</div>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 560 }}>
        <h2>Ranglimitek</h2>
        <p className="small muted" style={{ marginTop: -6 }}>
          Hány fő lehet egyszerre az adott rangban. Ha a limitet a jelenlegi létszám alá csökkented, senki nem veszíti el a
          rangját, csak új embert nem lehet oda tenni, amíg a létszám a limit alá nem megy. Összesen: {total} fő.
        </p>
        <form action={saveLimits}>
          <table>
            <thead>
              <tr>
                <th>Rang</th>
                <th className="num">Jelenleg</th>
                <th className="num">Limit</th>
              </tr>
            </thead>
            <tbody>
              {RANKS.slice()
                .reverse()
                .map((r) => (
                  <tr key={r.id}>
                    <td>
                      <RankBadge rank={r.id} />
                    </td>
                    <td className="num">{active.filter((m) => m.rank === r.id).length}</td>
                    <td className="num" style={{ width: 110 }}>
                      <input
                        name={`limit_${r.id}`}
                        type="number"
                        min={r.id === PERM.CHIEF ? 1 : 0}
                        max={200}
                        defaultValue={limits[r.id] ?? 0}
                        style={{ textAlign: "right" }}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <div style={{ marginTop: 14 }}>
            <button type="submit">Mentés</button>
          </div>
        </form>
      </div>
    </Shell>
  );
}
