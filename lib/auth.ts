import { redirect } from "next/navigation";
import { getMember } from "./db";
import { storageConfigured } from "./kv";
import { getSessionUserId } from "./session";
import type { Member } from "./types";

export function discordConfigured() {
  return Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);
}

export function setupProblems() {
  const p: string[] = [];
  if (!discordConfigured()) p.push("DISCORD_CLIENT_ID és DISCORD_CLIENT_SECRET (Discord-alkalmazás adatai)");
  if (!storageConfigured()) p.push("Adatbázis: Vercel → Storage → Upstash Redis hozzáadása a projekthez");
  if (!process.env.FOKAPITANY_DISCORD_ID) p.push("FOKAPITANY_DISCORD_ID (a te Discord-azonosítód)");
  return p;
}

export async function getMe(): Promise<Member | null> {
  if (!storageConfigured()) return null;
  const id = await getSessionUserId();
  if (!id) return null;
  return getMember(id);
}

export async function requireMember(minRank = 1): Promise<Member & { rank: number }> {
  const me = await getMe();
  if (!me) redirect("/");
  if (me.status !== "active" || !me.rank) redirect("/varakozas");
  if (me.rank < minRank) redirect("/dashboard?hiba=" + encodeURIComponent("Ehhez nincs jogosultságod."));
  return me as Member & { rank: number };
}
