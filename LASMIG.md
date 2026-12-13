# Vem tappade? – så får du upp sidan på nätet

Sidan består av vanliga filer (HTML, CSS, JavaScript) och en gratis databas hos Supabase. Du behöver två gratiskonton. Räkna med ungefär 20 minuter första gången.

## Prova först på datorn

Kartan visas inte om du dubbelklickar på filen, eftersom kartservern kräver en riktig webbadress. Snabbaste testet är att dra mappen till https://app.netlify.com/drop. Då får du en tillfällig adress där allt fungerar i demoläge: det du lägger upp sparas bara i din egen webbläsare.

## Steg 1: Skapa databasen (Supabase, gratis)

1. Gå till https://supabase.com och skapa ett konto.
2. Tryck **New project**. Ge det namnet `vem-tappade`, välj ett lösenord och region **Europe (Stockholm)** om den finns, annars Frankfurt.
3. När projektet är klart: gå till **SQL Editor → New query**, klistra in hela innehållet i `supabase.sql` och tryck **Run**. Då skapas tabellen, bildmappen och säkerhetsreglerna.
4. Gå till **Project Settings → API** (heter ibland **API Keys**). Kopiera:
   - **Project URL** (ser ut som `https://abcdefgh.supabase.co`)
   - nyckeln som heter **anon public** eller **Publishable key**. Använd aldrig den som heter `service_role` eller `secret` – den får inte ligga på en webbsida.
5. Öppna `config.js` och klistra in värdena mellan citattecknen. Spara.

## Steg 2: Lägg upp sidan (Netlify, gratis)

1. Gå till https://app.netlify.com och skapa ett konto.
2. Välj **Add new site → Deploy manually**.
3. Dra hela mappen `vem-tappade` till rutan.
4. Efter några sekunder får du en adress, t.ex. `https://glad-vante-123.netlify.app`. Under **Site configuration → Change site name** kan du byta till t.ex. `vem-tappade.netlify.app`.

Nu är sidan live. Öppna den på telefonen och prova att lägga upp något.

Ändrar du något i filerna senare drar du bara mappen dit igen under **Deploys**.

## Steg 3 (valfritt): Egen adress

Vill du ha t.ex. `hittativellinge.se` köper du domänen hos en svensk registrar (Loopia, One.com, Binero m.fl.), ofta runt 100–200 kr första året. Koppla den sedan i Netlify under **Domain management → Add a domain** och följ instruktionerna.

## Bra att veta

- **Vem som helst kan lägga upp.** Det är meningen, men det betyder att någon kan skriva dumheter. Du ser och raderar inlägg i Supabase under **Table Editor → fynd**, och bilder under **Storage → bilder**.
- **Säkerhetsreglerna** gör att besökare bara kan läsa, lägga upp och markera något som hämtat. De kan inte ändra eller radera andras inlägg, och nålar utanför Vellinge kommun nekas.
- **Bilder** skalas ner i telefonen innan uppladdning, och platsinformationen som mobilkameror sparar i bildfilen tas bort.
- **Gratisgränser:** Supabase gratisnivå räcker gott för en kommun. Ett gratisprojekt pausas om ingen använder det på en vecka; då trycker du **Restore** i Supabase.
- **Kartan** kommer från OpenStreetMap. Den visas bara när sidan ligger på en riktig webbadress; öppnar du filen direkt från datorn blockeras kartbilderna. Blir sidan riktigt stor bör man byta till en kartleverantör med egen nyckel (t.ex. MapTiler, som har en gratisnivå).
- **Värdesaker** som plånböcker och mobiler kan alltid också lämnas till polisen som hittegods. Det står i sidfoten.

## Filerna

| Fil | Vad den gör |
|---|---|
| `index.html` | Själva sidan |
| `style.css` | Utseendet |
| `app.js` | Kartan, uppladdning och listan |
| `config.js` | Dina Supabase-uppgifter |
| `supabase.sql` | Databas och säkerhetsregler, körs en gång |
| `favicon.svg` | Ikonen i webbläsarfliken |

Vill du ändra något, till exempel hur länge inlägg ligger kvar (21 dagar) eller vilka saker man kan välja, står det överst i `app.js`.
