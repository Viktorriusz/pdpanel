// =====================================================================
// Tárolás. Éles környezetben Upstash Redis (Vercel Marketplace),
// helyi teszteléshez egy JSON-fájl (csak ha ALLOW_FILE_STORE=1).
// =====================================================================
import { Redis } from "@upstash/redis";
import fs from "node:fs";
import path from "node:path";

export interface KV {
  mget(...keys: string[]): Promise<unknown[]>;
  set(key: string, value: unknown): Promise<void>;
  /** Csak akkor írja a kulcsot, ha a verziószámláló értéke még `expected`. */
  cas(key: string, verKey: string, expected: number, value: unknown): Promise<boolean>;
  lpush(key: string, value: unknown): Promise<void>;
  lrange<T>(key: string, start: number, stop: number): Promise<T[]>;
  ltrim(key: string, start: number, stop: number): Promise<void>;
}

export function redisConfigured() {
  return Boolean(
    (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
      (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)
  );
}

export function storageConfigured() {
  return redisConfigured() || process.env.ALLOW_FILE_STORE === "1";
}

// ---------- Upstash Redis ----------
const CAS_SCRIPT = `
local v = redis.call('GET', KEYS[2])
if (v == false and ARGV[1] == '0') or v == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2])
  redis.call('INCR', KEYS[2])
  return 1
end
return 0`;

class RedisKV implements KV {
  private r = Redis.fromEnv();
  async mget(...keys: string[]) {
    return (await this.r.mget(...keys)) as unknown[];
  }
  async set(key: string, value: unknown) {
    await this.r.set(key, value);
  }
  async cas(key: string, verKey: string, expected: number, value: unknown) {
    const res = await this.r.eval(CAS_SCRIPT, [key, verKey], [String(expected), JSON.stringify(value)]);
    return Number(res) === 1;
  }
  async lpush(key: string, value: unknown) {
    await this.r.lpush(key, value);
  }
  async lrange<T>(key: string, start: number, stop: number) {
    return (await this.r.lrange(key, start, stop)) as T[];
  }
  async ltrim(key: string, start: number, stop: number) {
    await this.r.ltrim(key, start, stop);
  }
}

// ---------- Fájl (csak helyi teszteléshez) ----------
class FileKV implements KV {
  private file = path.join(process.cwd(), ".data", "store.json");
  private read(): Record<string, unknown> {
    try {
      return JSON.parse(fs.readFileSync(this.file, "utf8"));
    } catch {
      return {};
    }
  }
  private write(d: Record<string, unknown>) {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(d, null, 1));
  }
  async mget(...keys: string[]) {
    const d = this.read();
    return keys.map((k) => (k in d ? structuredClone(d[k]) : null));
  }
  async set(key: string, value: unknown) {
    const d = this.read();
    d[key] = value;
    this.write(d);
  }
  async cas(key: string, verKey: string, expected: number, value: unknown) {
    const d = this.read();
    if (Number(d[verKey] ?? 0) !== expected) return false;
    d[key] = value;
    d[verKey] = expected + 1;
    this.write(d);
    return true;
  }
  async lpush(key: string, value: unknown) {
    const d = this.read();
    d[key] = [value, ...((d[key] as unknown[]) ?? [])];
    this.write(d);
  }
  async lrange<T>(key: string, start: number, stop: number) {
    const list = ((this.read()[key] as T[]) ?? []).slice();
    return list.slice(start, stop < 0 ? undefined : stop + 1);
  }
  async ltrim(key: string, start: number, stop: number) {
    const d = this.read();
    d[key] = ((d[key] as unknown[]) ?? []).slice(start, stop + 1);
    this.write(d);
  }
}

let instance: KV | null = null;
export function kv(): KV {
  if (instance) return instance;
  if (redisConfigured()) instance = new RedisKV();
  else if (process.env.ALLOW_FILE_STORE === "1") instance = new FileKV();
  else throw new Error("Nincs adatbázis csatlakoztatva (Upstash Redis).");
  return instance;
}
