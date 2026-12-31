import { redirect } from "next/navigation";
import { getMe, setupProblems } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ hiba?: string }> }) {
  const problems = setupProblems();
  if (problems.length === 0) {
    const me = await getMe();
    if (me) redirect(me.status === "active" ? "/dashboard" : "/varakozas");
  }
  const { hiba } = await searchParams;
  const pdName = process.env.PD_NAME ?? "PD Állománykezelő";

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="brand-mark">PD</div>
        <h1>{pdName}</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Állománykezelő rendszer. Belépés csak a frakció tagjainak.
        </p>
        {hiba && <div className="flash hiba">{hiba}</div>}
        {problems.length > 0 ? (
          <div className="flash hiba" style={{ textAlign: "left" }}>
            <strong>A beállítás még nincs kész.</strong> Hiányzik:
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div style={{ marginTop: 6 }}>A beállítás után a Vercelen indíts egy új telepítést (Redeploy).</div>
          </div>
        ) : null}
        {problems.length === 0 || problems.every((p) => p.startsWith("FOKAPITANY")) ? (
          <a className="btn discord-btn" href="/api/auth/login">
            Belépés Discorddal
          </a>
        ) : null}
        <p className="muted small" style={{ marginTop: 20 }}>
          Első belépés után a vezetőségnek jóvá kell hagynia a hozzáférésedet.
        </p>
      </div>
    </div>
  );
}
