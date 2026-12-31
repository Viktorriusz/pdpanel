export type Status = "pending" | "active" | "inactive";

export type Member = {
  id: string; // Discord felhasználói azonosító
  discordName: string;
  avatarUrl: string | null;
  characterName: string | null;
  rank: number | null;
  division: string | null;
  status: Status;
  createdAt: string; // első belépés
  joinedAt: string | null; // első felvétel
  rankSince: string | null; // jelenlegi rang kezdete
  points: number; // pontok a jelenlegi rangban
  hours: number; // szolgálati órák a jelenlegi rangban
  lastWarningAt: string | null;
};

export type PointItem = {
  type: "point";
  id: string;
  at: string;
  actorId: string;
  memberId: string;
  category: string;
  amount: number;
  hours: number | null;
  reason: string;
};

export type RankItem = {
  type: "rank";
  id: string;
  at: string;
  actorId: string | null; // null = rendszer (pl. főkapitány beállítás)
  memberId: string;
  oldRank: number | null;
  newRank: number | null;
  oldStatus: Status;
  newStatus: Status;
};

export type LogItem = PointItem | RankItem;
