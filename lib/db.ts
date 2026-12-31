// =====================================================================
// Adatkezelés és szabályok. MINDEN jogosultság-ellenőrzés itt történik,
// így a weboldal megkerülésével sem lehet szabályt szegni.
// =====================================================================
import { randomUUID } from "node:crypto";
import { kv } from "./kv";
import { CATEGORIES, DEFAULT_LIMITS, DIVISIONS, PERM, RANKS, rankName, type Category } from "./ranks";
import type { LogItem, Member, PointItem, RankItem, Status } from "./types";

const K = {
  members: "pd:members",
  ver: "pd:members:ver",
  limits: "pd:limits",
  log: "pd:log",
  entries: (id: string) => `pd:entries:${id}`,
  ranklog: (id: string) => `pd:ranklog:${id}`,
};
const LOG_MAX = 1000;

export class RuleError extends Error {}

type Doc = Record<string, Member>;
export type Limits = Record<number, number>;

// ---------- Olvasás ----------
async function load(): Promise<{ members: Doc; ver: number; limits: Limits }> {
  const [m, v, l] = await kv().mget(K.members, K.ver, K.limits);
  return {
    members: (m as Doc) ?? {},
    ver: Number(v ?? 0),
    limits: { ...DEFAULT_LIMITS, ...((l as Limits) ?? {}) },
  };
}

export async function getState() {
  const { members, limits } = await load();
  return { members, limits };
}

export async function getMember(id: string): Promise<Member | null> {
  const { members } = await load();
  return members[id] ?? null;
}

export async function getEntries(id: string) {
  return kv().lrange<PointItem>(K.entries(id), 0, -1);
}

export async function getRankLog(id: string) {
  return kv().lrange<RankItem>(K.ranklog(id), 0, -1);
}

export async function getLog(limit = 300) {
  return kv().lrange<LogItem>(K.log, 0, limit - 1);
}

// ---------- Írás ütközésvédelemmel ----------
async function mutate<T>(fn: (members: Doc, limits: Limits) => T): Promise<T> {
  for (let i = 0; i < 6; i++) {
    const { members, ver, limits } = await load();
    const result = fn(members, limits); // RuleError-t dobhat
    if (await kv().cas(K.members, K.ver, ver, members)) return result;
    await new Promise((r) => setTimeout(r, 50 + Math.random() * 150));
  }
  throw new RuleError("Túl sok egyidejű módosítás, próbáld újra.");
}

async function writeLog(items: LogItem[]) {
  for (const it of items) {
    if (it.type === "point") await kv().lpush(K.entries(it.memberId), it);
    else await kv().lpush(K.ranklog(it.memberId), it);
    await kv().lpush(K.log, it);
  }
  if (items.length) await kv().ltrim(K.log, 0, LOG_MAX - 1);
}

// ---------- Segédfüggvények ----------
const now = () => new Date().toISOString();

function countRank(members: Doc, rank: number, exceptId?: string) {
  return Object.values(members).filter((m) => m.status === "active" && m.rank === rank && m.id !== exceptId).length;
}

function requireActive(actor: Member | null | undefined): asserts actor is Member & { rank: number } {
  if (!actor || actor.status !== "active" || !actor.rank) throw new RuleError("Nincs aktív tagságod.");
}

function canManage(actor: Member, target: Member) {
  const r = actor.rank ?? 0;
  return r >= PERM.MANAGE && actor.id !== target.id && (target.rank === null || target.rank < r || r === PERM.CHIEF);
}

function canAssign(actor: Member, rank: number) {
  const r = actor.rank ?? 0;
  return r === PERM.CHIEF || rank < r;
}

/** Státusz/rang módosítás + naplóbejegyzés. Ellenőrzi a ranglimitet. */
function applyRank(
  members: Doc,
  limits: Limits,
  target: Member,
  next: { status: Status; rank: number | null },
  actorId: string | null,
  skipLimit = false
): RankItem | null {
  const oldRank = target.rank;
  const oldStatus = target.status;
  const newRank = next.status === "active" ? next.rank : null;
  if (next.status === "active" && !newRank) throw new RuleError("Aktív tagnak rangot kell adni.");

  const rankChanged = newRank !== oldRank || (next.status === "active" && oldStatus !== "active");
  if (next.status === "active" && rankChanged && !skipLimit) {
    const used = countRank(members, newRank!, target.id);
    const max = limits[newRank!] ?? 0;
    if (used >= max) throw new RuleError(`A(z) ${rankName(newRank)} rang betelt (${used} / ${max} fő).`);
  }

  if (next.status === "active" && oldStatus !== "active" && !target.joinedAt) target.joinedAt = now();
  target.status = next.status;
  target.rank = newRank;
  if (rankChanged) {
    target.rankSince = next.status === "active" ? now() : null;
    target.points = 0;
    target.hours = 0;
  }
  if (next.status !== "active") target.rankSince = null;
  members[target.id] = target;

  if (oldRank === newRank && oldStatus === next.status) return null;
  return {
    type: "rank",
    id: randomUUID(),
    at: now(),
    actorId,
    memberId: target.id,
    oldRank,
    newRank,
    oldStatus,
    newStatus: next.status,
  };
}

// ---------- Belépés ----------
export async function upsertOnLogin(user: { id: string; name: string; avatarUrl: string | null }) {
  const chiefId = (process.env.FOKAPITANY_DISCORD_ID ?? "").trim();
  const events = await mutate((members, limits) => {
    const events: LogItem[] = [];
    const m: Member = members[user.id] ?? {
      id: user.id,
      discordName: user.name,
      avatarUrl: user.avatarUrl,
      characterName: null,
      rank: null,
      division: null,
      status: "pending",
      createdAt: now(),
      joinedAt: null,
      rankSince: null,
      points: 0,
      hours: 0,
      lastWarningAt: null,
    };
    m.discordName = user.name;
    m.avatarUrl = user.avatarUrl;
    members[m.id] = m;
    // A beállításokban megadott Discord-azonosító mindig Rendőrfőkapitány.
    if (chiefId && m.id === chiefId && (m.status !== "active" || m.rank !== PERM.CHIEF)) {
      if (!m.characterName) m.characterName = user.name;
      const ev = applyRank(members, limits, m, { status: "active", rank: PERM.CHIEF }, null, true);
      if (ev) events.push(ev);
    }
    return events;
  });
  await writeLog(events);
}

// ---------- Pont / óra rögzítése ----------
export async function addEntry(
  actorId: string,
  input: { memberId: string; category: string; hours?: number; amount?: number; reason: string }
) {
  const reason = input.reason.trim();
  const category = input.category as Category;
  const cat = CATEGORIES[category];
  if (!cat) throw new RuleError("Érvénytelen kategória.");
  if (!reason) throw new RuleError("Az indoklás kötelező.");
  if (reason.length > 500) throw new RuleError("Az indoklás legfeljebb 500 karakter lehet.");

  let amount: number;
  let hours: number | null = null;
  if (category === "hour") {
    const h = Number(input.hours);
    if (!Number.isFinite(h) || h <= 0 || h > 24) throw new RuleError("Az óraszám 0 és 24 között legyen.");
    hours = Math.round(h * 10) / 10;
    amount = Math.round(hours);
  } else if (category === "correction") {
    const a = Math.trunc(Number(input.amount));
    if (!Number.isFinite(a) || a === 0 || Math.abs(a) > 200) throw new RuleError("A korrekció -200 és 200 közötti, nem nulla szám legyen.");
    amount = a;
  } else {
    amount = cat.points!;
  }

  const item = await mutate((members) => {
    const actor = members[actorId];
    requireActive(actor);
    const target = members[input.memberId];
    if (!target || target.status !== "active") throw new RuleError("A tag nem található vagy nem aktív.");
    if (actor.rank < cat.minRank) throw new RuleError("Ehhez nincs jogosultságod.");
    if (target.id === actor.id) throw new RuleError("Saját magadnak nem adhatsz pontot.");

    target.points += amount;
    if (hours) target.hours = Math.round((target.hours + hours) * 10) / 10;
    const at = now();
    if (category === "verbal_warning" || category === "written_warning") target.lastWarningAt = at;

    const it: PointItem = {
      type: "point",
      id: randomUUID(),
      at,
      actorId: actor.id,
      memberId: target.id,
      category,
      amount,
      hours,
      reason,
    };
    return it;
  });
  await writeLog([item]);
}

// ---------- Tag adatainak módosítása ----------
function cleanName(s: string) {
  const v = s.trim();
  if (!v) throw new RuleError("A karakternév kötelező.");
  if (v.length > 60) throw new RuleError("A karakternév legfeljebb 60 karakter lehet.");
  return v;
}

function cleanDivision(s: string) {
  const v = s.trim();
  if (!v) return null;
  if (!DIVISIONS.includes(v)) throw new RuleError("Érvénytelen osztály.");
  return v;
}

function cleanRank(n: number) {
  if (!RANKS.some((r) => r.id === n)) throw new RuleError("Érvénytelen rang.");
  return n;
}

export async function updateMember(
  actorId: string,
  input: { id: string; rank: number; division: string; characterName: string }
) {
  const rank = cleanRank(input.rank);
  const division = cleanDivision(input.division);
  const characterName = cleanName(input.characterName);
  const events = await mutate((members, limits) => {
    const events: LogItem[] = [];
    const actor = members[actorId];
    requireActive(actor);
    const target = members[input.id];
    if (!target || target.status !== "active") throw new RuleError("A tag nem található vagy nem aktív.");
    if (!canManage(actor, target)) throw new RuleError("Ehhez a taghoz nincs jogosultságod.");
    if (!canAssign(actor, rank)) throw new RuleError("Csak nálad alacsonyabb rangot adhatsz.");
    target.division = division;
    target.characterName = characterName;
    const ev = applyRank(members, limits, target, { status: "active", rank }, actor.id);
    if (ev) events.push(ev);
    return events;
  });
  await writeLog(events);
}

export async function approveMember(
  actorId: string,
  input: { id: string; rank: number; division: string; characterName: string }
) {
  const rank = cleanRank(input.rank);
  const division = cleanDivision(input.division);
  const characterName = cleanName(input.characterName);
  const events = await mutate((members, limits) => {
    const events: LogItem[] = [];
    const actor = members[actorId];
    requireActive(actor);
    if (actor.rank < PERM.MANAGE) throw new RuleError("Ehhez nincs jogosultságod.");
    const target = members[input.id];
    if (!target || target.status === "active") throw new RuleError("A felhasználó nem található vagy már aktív.");
    if (!canAssign(actor, rank)) throw new RuleError("Csak nálad alacsonyabb rangot adhatsz.");
    target.division = division;
    target.characterName = characterName;
    const ev = applyRank(members, limits, target, { status: "active", rank }, actor.id);
    if (ev) events.push(ev);
    return events;
  });
  await writeLog(events);
}

export async function deactivateMember(actorId: string, id: string) {
  const events = await mutate((members, limits) => {
    const events: LogItem[] = [];
    const actor = members[actorId];
    requireActive(actor);
    const target = members[id];
    if (!target) throw new RuleError("A felhasználó nem található.");
    if (target.status === "inactive") throw new RuleError("Már inaktív.");
    if (target.status === "active" && !canManage(actor, target)) throw new RuleError("Ehhez a taghoz nincs jogosultságod.");
    if (target.status === "pending" && actor.rank < PERM.MANAGE) throw new RuleError("Ehhez nincs jogosultságod.");
    if ((process.env.FOKAPITANY_DISCORD_ID ?? "").trim() === target.id) throw new RuleError("A kijelölt Rendőrfőkapitányt nem lehet inaktiválni.");
    const ev = applyRank(members, limits, target, { status: "inactive", rank: null }, actor.id);
    if (ev) events.push(ev);
    return events;
  });
  await writeLog(events);
}

// ---------- Ranglimitek (csak Rendőrfőkapitány) ----------
export async function saveLimits(actorId: string, input: Record<number, number>) {
  const { members } = await load();
  const actor = members[actorId];
  requireActive(actor);
  if (actor.rank !== PERM.CHIEF) throw new RuleError("Csak a Rendőrfőkapitány módosíthatja.");
  const limits: Limits = {};
  for (const r of RANKS) {
    const v = Math.trunc(Number(input[r.id]));
    if (!Number.isFinite(v) || v < 0 || v > 200) throw new RuleError(`Érvénytelen limit: ${r.name}.`);
    limits[r.id] = v;
  }
  if (limits[PERM.CHIEF] < 1) throw new RuleError("A Rendőrfőkapitány limit legalább 1 legyen.");
  await kv().set(K.limits, limits);
}
