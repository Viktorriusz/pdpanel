import { redirect } from "next/navigation";
import { getMe } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Waiting() {
  const me = await getMe();
  if (!me) redirect("/");
  if (me.status === "active") redirect("/dashboard");
  const noChief = !process.env.FOKAPITANY_DISCORD_ID;

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="brand-mark">PD</div>
        <h1>{me.status === "pending" ? "Jóváhagyásra vár" : "Nincs aktív tagságod"}</h1>
        <p className="muted">
          {me.status === "pending"
            ? "Beléptél, de a vezetőségnek még jóvá kell hagynia a hozzáférésedet. Szólj egy Hadnagynak vagy magasabb rangú vezetőnek, hogy nézze meg a várólistát."
            : "A tagságod inaktív. Ha vissza szeretnél térni, keresd a vezetőséget."}
        </p>
        <div className="card" style={{ background: "var(--bg)", textAlign: "left", marginTop: 16 }}>
          <div className="small muted">Discord-név</div>
          <div>{me.discordName}</div>
          <div className="small muted" style={{ marginTop: 8 }}>
            Discord-azonosító
          </div>
          <code style={{ fontSize: 16, userSelect: "all" }}>{me.id}</code>
        </div>
        {noChief && (
          <div className="flash ok" style={{ textAlign: "left", marginTop: 16 }}>
            <strong>Te vagy a Főkapitány?</strong> Másold ki a fenti azonosítót, és a Vercelen add meg{" "}
            <code>FOKAPITANY_DISCORD_ID</code> néven (Settings → Environment Variables), majd indíts egy Redeploy-t és
            lépj be újra.
          </div>
        )}
        <form action="/api/auth/logout" method="post" style={{ marginTop: 20 }}>
          <button className="secondary" type="submit">
            Kilépés
          </button>
        </form>
      </div>
    </div>
  );
}
