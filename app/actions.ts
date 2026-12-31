"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as db from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { RANKS } from "@/lib/ranks";

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

function go(path: string, kind: "ok" | "hiba", msg: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(msg)}`);
}

/** Lefuttat egy műveletet, a szabályhibát üzenetként visszaadja. */
async function run(path: string, okMsg: string, fn: (actorId: string) => Promise<void>) {
  const actorId = await getSessionUserId();
  if (!actorId) redirect("/");
  let error: string | null = null;
  try {
    await fn(actorId);
  } catch (e) {
    if (e instanceof db.RuleError) error = e.message;
    else {
      console.error(e);
      error = "Váratlan hiba történt, próbáld újra.";
    }
  }
  revalidatePath("/", "layout");
  if (error) go(path, "hiba", error);
  go(path, "ok", okMsg);
}

export async function addPoints(fd: FormData) {
  const memberId = str(fd, "member_id");
  await run(`/allomany/${memberId}`, "Bejegyzés rögzítve.", (actor) =>
    db.addEntry(actor, {
      memberId,
      category: str(fd, "category"),
      hours: Number(str(fd, "hours").replace(",", ".")),
      amount: Number(str(fd, "amount")),
      reason: str(fd, "reason"),
    })
  );
}

export async function updateMember(fd: FormData) {
  const id = str(fd, "id");
  await run(`/allomany/${id}`, "Adatok mentve.", (actor) =>
    db.updateMember(actor, {
      id,
      rank: Number(str(fd, "rank")),
      division: str(fd, "division"),
      characterName: str(fd, "character_name"),
    })
  );
}

export async function approveMember(fd: FormData) {
  const name = str(fd, "character_name");
  await run("/varolista", `${name || "A tag"} felvéve az állományba.`, (actor) =>
    db.approveMember(actor, {
      id: str(fd, "id"),
      rank: Number(str(fd, "rank")),
      division: str(fd, "division"),
      characterName: name,
    })
  );
}

export async function deactivateMember(fd: FormData) {
  const id = str(fd, "id");
  const back = str(fd, "return_to") || `/allomany/${id}`;
  await run(back, "Inaktiválva, a hely felszabadult.", (actor) => db.deactivateMember(actor, id));
}

export async function saveLimits(fd: FormData) {
  const input: Record<number, number> = {};
  for (const r of RANKS) input[r.id] = Number(str(fd, `limit_${r.id}`));
  await run("/beallitasok", "Ranglimitek mentve.", (actor) => db.saveLimits(actor, input));
}
