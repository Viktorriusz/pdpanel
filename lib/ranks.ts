// =====================================================================
// Rangok, alapértelmezett limitek, előléptetési feltételek, pontkategóriák.
// A ranglimiteket a weboldalon is lehet állítani (Beállítások, Főkapitány).
// =====================================================================

export type Tier = "beosztott" | "altiszt" | "tiszt" | "parancsnoksag";

export const RANKS: { id: number; name: string; tier: Tier }[] = [
  { id: 1, name: "Járőr II", tier: "beosztott" },
  { id: 2, name: "Járőr III", tier: "beosztott" },
  { id: 3, name: "Járőrvezető", tier: "beosztott" },
  { id: 4, name: "Tizedes", tier: "altiszt" },
  { id: 5, name: "Őrmester", tier: "altiszt" },
  { id: 6, name: "Törzsőrmester", tier: "altiszt" },
  { id: 7, name: "Hadnagy", tier: "tiszt" },
  { id: 8, name: "Százados", tier: "tiszt" },
  { id: 9, name: "Parancsnok", tier: "parancsnoksag" },
  { id: 10, name: "Főparancsnok", tier: "parancsnoksag" },
  { id: 11, name: "Főkapitány-helyettes", tier: "parancsnoksag" },
  { id: 12, name: "Rendőrfőkapitány", tier: "parancsnoksag" },
];

export const TIER_LABEL: Record<Tier, string> = {
  beosztott: "Beosztott állomány",
  altiszt: "Altisztek",
  tiszt: "Tisztek",
  parancsnoksag: "Parancsnokság",
};

export function rankName(id: number | null | undefined) {
  if (!id) return "—";
  return RANKS.find((r) => r.id === id)?.name ?? "—";
}

export function rankTier(id: number | null | undefined): Tier | null {
  if (!id) return null;
  return RANKS.find((r) => r.id === id)?.tier ?? null;
}

// Alapértelmezett ranglimitek (45 fős állomány)
export const DEFAULT_LIMITS: Record<number, number> = {
  1: 8, 2: 7, 3: 6, 4: 5, 5: 4, 6: 3, 7: 4, 8: 3, 9: 2, 10: 1, 11: 1, 12: 1,
};

// Jogosultsági szintek (rang azonosító)
export const PERM = {
  ADD_POINTS: 5, // Őrmestertől: pontot adhat
  MANAGE: 7, // Hadnagytól: rangot, osztályt állíthat, jóváhagy, naplót lát
  CORRECTION: 7, // Hadnagytól: korrekciós pontot adhat
  CHIEF: 12,
};

// Előléptetési feltételek: kulcs = JELENLEGI rang
export const REQUIREMENTS: Record<
  number,
  { weeks: number; hours: number; condition: string; decider: string; cleanDays?: number }
> = {
  1: { weeks: 2, hours: 15, condition: "Kvíz + FTO-értékelés, próbaidő vége", decider: "FTO + Őrmester" },
  2: { weeks: 3, hours: 30, condition: "Gyakorlati vizsga, 30 nap figyelmeztetés nélkül", decider: "Hadnagy", cleanDays: 30 },
  3: { weeks: 3, hours: 40, condition: "5 vezetett járőrpáros + ajánlás", decider: "Százados" },
  4: { weeks: 4, hours: 50, condition: "Altiszti vizsga + interjú", decider: "Százados + Parancsnok" },
  5: { weeks: 4, hours: 60, condition: "3 irányított akció + megbízott műszak", decider: "Parancsnok" },
  6: { weeks: 5, hours: 70, condition: "Tiszti vizsga + vezetőségi interjú", decider: "Főparancsnok + Fk.-helyettes" },
};

export const DIVISIONS = [
  "Járőrszolgálat",
  "Közlekedésrendészet",
  "Bűnügyi osztály",
  "Különleges egység",
  "Légi egység",
  "Kutyás egység",
  "Belső ellenőrzés",
  "Oktatás / FTO",
];

export type Category =
  | "hour"
  | "training"
  | "action"
  | "commendation"
  | "verbal_warning"
  | "written_warning"
  | "correction";

export const CATEGORIES: Record<Category, { label: string; points: number | null; minRank: number }> = {
  hour: { label: "Szolgálati óra (+1 / óra)", points: null, minRank: PERM.ADD_POINTS },
  training: { label: "Gyakorlóest (+5)", points: 5, minRank: PERM.ADD_POINTS },
  action: { label: "Sikeres akció / nyomozás (+5)", points: 5, minRank: PERM.ADD_POINTS },
  commendation: { label: "Elismerés (+10)", points: 10, minRank: PERM.ADD_POINTS },
  verbal_warning: { label: "Szóbeli figyelmeztetés (−15)", points: -15, minRank: PERM.ADD_POINTS },
  written_warning: { label: "Írásbeli figyelmeztetés (−30)", points: -30, minRank: PERM.ADD_POINTS },
  correction: { label: "Korrekció (egyedi érték)", points: null, minRank: PERM.CORRECTION },
};

export function categoryShort(c: string) {
  const map: Record<string, string> = {
    hour: "Szolgálati óra",
    training: "Gyakorlóest",
    action: "Akció / nyomozás",
    commendation: "Elismerés",
    verbal_warning: "Szóbeli figyelmeztetés",
    written_warning: "Írásbeli figyelmeztetés",
    correction: "Korrekció",
  };
  return map[c] ?? c;
}
