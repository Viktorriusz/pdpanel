import { rankName, rankTier, RANKS } from "@/lib/ranks";
import type { MemberStats } from "@/lib/stats";

export function RankBadge({ rank }: { rank: number | null }) {
  const tier = rankTier(rank);
  if (!tier) return <span className="badge b-muted">Nincs rang</span>;
  return <span className={`badge tier-${tier}`}>{rankName(rank)}</span>;
}

export function Progress({
  label,
  value,
  max,
  unit,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 100));
  const done = value >= max;
  return (
    <div className="progress">
      <div className="progress-top">
        <span>{label}</span>
        <span className={done ? "pos" : "muted"}>
          {value} / {max} {unit}
        </span>
      </div>
      <div className={`bar ${done ? "done" : ""}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function NextRankBox({ stats }: { stats: MemberStats }) {
  const n = stats.next;
  if (!n) {
    return (
      <p className="muted small">
        Innen tovább nincs automatikus előléptetés: magasabb rang csak kinevezéssel jár.
      </p>
    );
  }
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span>
          Következő rang: <strong>{rankName(n.rank)}</strong>
        </span>
        {n.eligible ? (
          <span className="badge b-ok">Mérhető feltételek teljesítve</span>
        ) : (
          <span className="badge b-muted">Folyamatban</span>
        )}
      </div>
      <Progress label="Idő a rangban" value={Math.min(stats.daysInRank, n.weeks * 7)} max={n.weeks * 7} unit="nap" />
      <Progress label="Szolgálati óra a rangban" value={Math.min(stats.hours, n.hoursNeeded)} max={n.hoursNeeded} unit="óra" />
      {n.cleanDays && (
        <p className="small" style={{ margin: "6px 0" }}>
          {n.cleanOk ? (
            <span className="pos">✓ {n.cleanDays} napja nincs figyelmeztetés</span>
          ) : (
            <span className="neg">✗ {n.cleanDays} napon belül figyelmeztetést kapott</span>
          )}
        </p>
      )}
      <p className="small muted" style={{ margin: "8px 0 0" }}>
        További feltétel: {n.condition}
        <br />
        Döntéshozó: {n.decider}
      </p>
    </div>
  );
}

export function RankOptions({ maxExclusive, includeAll }: { maxExclusive: number; includeAll?: boolean }) {
  return (
    <>
      {RANKS.filter((r) => includeAll || r.id < maxExclusive).map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </>
  );
}
