import { NextResponse, type NextRequest } from "next/server";
import { upsertOnLogin } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

function fail(req: NextRequest, msg: string) {
  const res = NextResponse.redirect(new URL("/?hiba=" + encodeURIComponent(msg), req.url));
  res.cookies.delete("pd_oauth_state");
  return res;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const saved = req.cookies.get("pd_oauth_state")?.value;
  if (!code || !state || !saved || state !== saved) return fail(req, "A belépés nem sikerült, próbáld újra.");

  const base = (process.env.APP_URL || req.nextUrl.origin).replace(/\/$/, "");

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID ?? "",
        client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
        grant_type: "authorization_code",
        code,
        redirect_uri: `${base}/api/auth/callback`,
      }),
    });
    if (!tokenRes.ok) {
      console.error("Discord token hiba", tokenRes.status, await tokenRes.text());
      return fail(req, "A Discord elutasította a belépést. Ellenőrizd a Redirect címet a Discord-alkalmazásban.");
    }
    const { access_token } = (await tokenRes.json()) as { access_token: string };

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!userRes.ok) return fail(req, "Nem sikerült lekérni a Discord-fiókodat.");
    const u = (await userRes.json()) as { id: string; username: string; global_name?: string | null; avatar?: string | null };

    await upsertOnLogin({
      id: u.id,
      name: u.global_name || u.username,
      avatarUrl: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128` : null,
    });

    const res = NextResponse.redirect(new URL("/dashboard", req.url));
    res.cookies.set(SESSION_COOKIE, await createSessionToken(u.id), sessionCookieOptions);
    res.cookies.delete("pd_oauth_state");
    return res;
  } catch (e) {
    console.error(e);
    return fail(req, "Váratlan hiba a belépéskor. Ellenőrizd, hogy az adatbázis csatlakoztatva van-e.");
  }
}
