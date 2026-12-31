import { REQUIREMENTS } from "./ranks";
import type { Member } from "./types";

const DAY = 24 * 60 * 60 * 1000;

export type MemberStats = {
  points: number;
  hours: number;
  daysInRank: number;
  lastWarningAt: string | null;
  next: null | {
    rank: number;
    weeks: number;
    hoursNeeded: number;
    condition: string;
    decider: string;
    timeOk: boolean;
    hoursOk: boolean;
    cleanOk: boolean;
    cleanDays?: number;
    eligible: boolean;
  };
};

export function computeStats(m: Member): MemberStats {
  const daysInRank = m.rankSince ? Math.floor((Date.now() - new Date(m.rankSince).getTime()) / DAY) : 0;

  let next: MemberStats["next"] = null;
  const req = m.rank ? REQUIREMENTS[m.rank] : undefined;
  if (m.status === "active" && m.rank && req) {
    const timeOk = daysInRank >= req.weeks * 7;
    const hoursOk = m.hours >= req.hours;
    const cleanOk =
      !req.cleanDays || !m.lastWarningAt || Date.now() - new Date(m.lastWarningAt).getTime() >= req.cleanDays * DAY;
    next = {
      rank: m.rank + 1,
      weeks: req.weeks,
      hoursNeeded: req.hours,
      condition: req.condition,
      decider: req.decider,
      timeOk,
      hoursOk,
      cleanOk,
      cleanDays: req.cleanDays,
      eligible: timeOk && hoursOk && cleanOk,
    };
  }
  return { points: m.points, hours: m.hours, daysInRank, lastWarningAt: m.lastWarningAt, next };
}

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("hu-HU", {
    timeZone: "Europe/Budapest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("hu-HU", {
    timeZone: "Europe/Budapest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function displayName(m: Pick<Member, "characterName" | "discordName"> | null | undefined) {
  if (!m) return "—";
  return m.characterName || m.discordName || "Névtelen";
}
