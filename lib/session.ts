import { SignJWT, jwtVerify } from "jose";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "pd_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 nap

function secret() {
  // Ha nincs külön SESSION_SECRET, a Discord titkos kulcsából képezzük.
  const base = process.env.SESSION_SECRET || `${process.env.DISCORD_CLIENT_SECRET ?? ""}:pd-session`;
  return new Uint8Array(createHash("sha256").update(base).digest());
}

export async function createSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function getSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
