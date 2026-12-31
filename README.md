# PD Állománykezelő – telepítési útmutató

Weboldal a PD állományának kezeléséhez: Discordos belépés, névsor, rangok és ranglimitek, pontrendszer, haladásjelző, várólista és napló.

**Nem kell hozzá SQL, és programozni sem kell.** Minden adatot a Vercelhez egy kattintással hozzáadható adatbázis ment (Upstash Redis).

Amire szükséged lesz (mind ingyenes):
- **Discord-fiók**: a belépéshez
- **GitHub-fiók**: ide töltöd fel a fájlokat
- **Vercel-fiók**: ez futtatja az oldalt és tárolja az adatokat

Az egész kb. 15–20 perc.

---

## 1. Discord-alkalmazás létrehozása

1. Nyisd meg: https://discord.com/developers/applications → **New Application** → adj nevet (pl. „LSPD Panel”) → **Create**.
2. Bal oldalt **OAuth2**.
3. Másold ki a **Client ID**-t, és írd fel.
4. **Reset Secret** → másold ki a **Client Secret**-et is, és írd fel. (Ezt senkinek ne add oda!)
5. A **Redirects** résszel majd a 4. lépésben foglalkozunk, mert ahhoz kell a weboldal címe.

## 2. Fájlok feltöltése GitHubra

1. Regisztrálj vagy lépj be: https://github.com
2. Jobb fent **+** → **New repository** → név: `pd-panel`, legyen **Private** → **Create repository**.
3. Kattints az **uploading an existing file** linkre.
4. Csomagold ki a zip-et, nyisd meg a `pd-panel` mappát, és húzd be a **tartalmát** (az `app`, `components`, `lib` mappákat és a fájlokat, pl. `package.json`). Ne magát a külső mappát húzd be.
5. Lent **Commit changes**.

## 3. Weboldal létrehozása Vercelen

1. Nyisd meg: https://vercel.com → **Sign Up** → **Continue with GitHub**.
2. **Add New…** → **Project** → a `pd-panel` repó mellett **Import**.
3. Nyisd le az **Environment Variables** részt, és add hozzá ezeket:

   | Key | Value |
   |---|---|
   | `DISCORD_CLIENT_ID` | a Discordos Client ID |
   | `DISCORD_CLIENT_SECRET` | a Discordos Client Secret |
   | `PD_NAME` | a frakció neve, pl. `Los Santos-i Rendőrség` |

4. **Deploy**. 1–2 perc múlva kész. Kattints a **Continue to Dashboard**-ra, és jegyezd fel a weboldal címét (pl. `https://pd-panel.vercel.app`). Ezt a **Domains** résznél látod.

## 4. Adatbázis hozzáadása (ez menti az adatokat)

1. A Vercelen a projekted oldalán felül **Storage** fül.
2. **Create Database** (vagy **Browse Marketplace**) → válaszd az **Upstash** → **Upstash for Redis** lehetőséget → **Continue**.
3. Válaszd a **Free** csomagot, régiónak egy európait (pl. Frankfurt), adj nevet (pl. `pd-adatok`) → **Create**.
4. Ha megkérdezi, melyik projekthez csatlakozzon: a `pd-panel`, minden környezettel (Production, Preview, Development) → **Connect**.

A szükséges beállításokat a Vercel ilyenkor magától hozzáadja, nem kell semmit kimásolnod.

## 5. Discord-belépés címének beállítása

1. Vissza a Discord Developer Portalra → az alkalmazásod → **OAuth2** → **Redirects** → **Add Redirect**.
2. Írd be a weboldalad címét így:
   `https://pd-panel.vercel.app/api/auth/callback`
   (a saját címedet írd, a végén pontosan `/api/auth/callback` legyen).
3. **Save Changes**.

## 6. Saját magad beállítása Rendőrfőkapitánynak

1. Vercel → a projekted → **Deployments** → a legfelső mellett a **⋯** → **Redeploy** (hogy az adatbázis is aktív legyen).
2. Nyisd meg a weboldalt, és kattints a **Belépés Discorddal** gombra.
3. A „Jóváhagyásra vár” oldalon látod a **Discord-azonosítódat** (egy hosszú szám). Másold ki.
4. Vercel → **Settings** → **Environment Variables** → adj hozzá egy újat:

   | Key | Value |
   |---|---|
   | `FOKAPITANY_DISCORD_ID` | a kimásolt szám |

5. Újra **Deployments** → **⋯** → **Redeploy**.
6. A weboldalon **Kilépés**, majd lépj be újra. Mostantól Rendőrfőkapitány vagy.

**Kész!** Küldd el a linket az állománynak. Belépnek Discorddal, te pedig a **Várólista** menüben felveszed őket karakternévvel, ranggal és osztállyal.

> Ha bármelyik beállítás hiányzik, a weboldal kezdőlapja kiírja, hogy mi az.

---

## Ki mit tud csinálni

| Rang | Jogosultság |
|---|---|
| Mindenki | látja a saját haladását, a névsort, a ranglimiteket és a jogosultak listáját |
| Őrmestertől | szolgálati órát, pontot, figyelmeztetést ad másnak (magának nem) |
| Hadnagytól | felvesz a várólistáról, rangot és osztályt állít, inaktivál, korrekciós pontot ad, látja a naplót |
| Rendőrfőkapitány | bárkit bármilyen rangra állíthat, és a **Beállítások** menüben módosíthatja a ranglimiteket |

A rendszer kikényszeríti a szabályokat:
- Csak a saját rangodnál **alacsonyabb** rangú tagot módosíthatsz, és csak nálad alacsonyabb rangra.
- **Betelt rangra** nem lehet senkit tenni.
- Rangváltáskor az **idő, a pontok és az órák nulláról indulnak** (a régi bejegyzések látszanak, de nem számítanak).
- A pontértéket a kategória határozza meg. Egyedi értéket csak korrekcióként lehet adni, Hadnagytól.
- 1 szolgálati óra = 1 pont, egész számra kerekítve (pl. 3,5 óra = 4 pont).
- **Semmit nem lehet törölni.** Hibás bejegyzést korrekciós ponttal lehet kiegyenlíteni. Minden visszakereshető a **Naplóban**.
- A `FOKAPITANY_DISCORD_ID`-ben megadott személy mindig Rendőrfőkapitány marad, és nem inaktiválható. Ha átadod a posztot, írd át ezt a beállítást, majd Redeploy.

## Testreszabás

- **Ranglimitek**: a weboldalon, **Beállítások** menü (csak a Főkapitány látja).
- **Előléptetési feltételek, osztályok, rangnevek, pontértékek**: a `lib/ranks.ts` fájlban. GitHubon a fájlra kattintva a ceruza ikonnal szerkesztheted. Mentés után a Vercel 1–2 percen belül magától frissíti az oldalt.

## Hibaelhárítás

- **„A Discord elutasította a belépést”**: a Discordos Redirect cím nem egyezik pontosan (5. lépés). Figyelj a `https://`-re és a végén a `/api/auth/callback`-re.
- **A kezdőlap azt írja, hogy hiányzik valami**: pótold a Vercelen (Settings → Environment Variables), majd Redeploy.
- **„Ehhez nincs jogosultságod”**: a rangod nem elég, vagy a célszemély rangja nem alacsonyabb a tiédnél.
- **„Ez a rang betelt”**: előbb fel kell szabadítani egy helyet, vagy emelni kell a limitet a Beállításokban.
- **Saját domaint használsz** (nem `.vercel.app`): add hozzá a `APP_URL` beállítást a teljes címmel (pl. `https://pd.szervered.hu`), és a Discordos Redirectet is ezzel a címmel add meg.

## Helyi futtatás (nem kötelező, csak fejlesztéshez)

```bash
npm install
cp .env.example .env.local   # töltsd ki; adatbázis nélkül: ALLOW_FILE_STORE=1
npm run dev                  # http://localhost:3000
```
Ilyenkor a Discordos Redirectek közé add hozzá: `http://localhost:3000/api/auth/callback`
