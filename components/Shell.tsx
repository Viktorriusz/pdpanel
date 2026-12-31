import Link from "next/link";
import { PERM, rankName } from "@/lib/ranks";
import { displayName } from "@/lib/stats";
import type { Member } from "@/lib/types";

type Props = {
  me: Member;
  active: "dashboard" | "allomany" | "varolista" | "naplo" | "beallitasok";
  pendingCount?: number;
  children: React.ReactNode;
  flash?: { ok?: string; hiba?: string };
};

export default function Shell({ me, active, pendingCount = 0, children, flash }: Props) {
  const r = me.rank ?? 0;
  const canManage = r >= PERM.MANAGE;
  const pdName = process.env.PD_NAME ?? "PD Állománykezelő";

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/dashboard" className="brand">
            <span className="brand-mark">PD</span>
            {pdName}
          </Link>
          <nav className="nav">
            <Link href="/dashboard" className={active === "dashboard" ? "active" : ""}>
              Áttekintés
            </Link>
            <Link href="/allomany" className={active === "allomany" ? "active" : ""}>
              Állomány
            </Link>
            {canManage && (
              <Link href="/varolista" className={active === "varolista" ? "active" : ""}>
                Várólista{pendingCount > 0 && <span className="count">{pendingCount}</span>}
              </Link>
            )}
            {canManage && (
              <Link href="/naplo" className={active === "naplo" ? "active" : ""}>
                Napló
              </Link>
            )}
            {r === PERM.CHIEF && (
              <Link href="/beallitasok" className={active === "beallitasok" ? "active" : ""}>
                Beállítások
              </Link>
            )}
          </nav>
          <div className="userbox">
            {me.avatarUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="avatar" src={me.avatarUrl} alt="" />
            )}
            <div>
              <div>{displayName(me)}</div>
              <div className="muted small">{rankName(me.rank)}</div>
            </div>
            <form action="/api/auth/logout" method="post">
              <button className="secondary" type="submit">
                Kilépés
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container">
        {flash?.ok && <div className="flash ok">{flash.ok}</div>}
        {flash?.hiba && <div className="flash hiba">{flash.hiba}</div>}
        {children}
      </main>
    </>
  );
}

export function pendingOf(members: Record<string, Member>) {
  return Object.values(members).filter((m) => m.status === "pending").length;
}
