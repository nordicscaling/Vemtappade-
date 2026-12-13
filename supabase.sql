-- Vem tappade?: databas och säkerhetsregler.
-- Klistra in allt i Supabase -> SQL Editor -> New query, och tryck Run. Det räcker att göra det en gång.

-- 1. Tabellen med fynd
create table if not exists public.fynd (
  id          uuid primary key default gen_random_uuid(),
  skapad      timestamptz not null default now(),
  sak         text not null check (char_length(sak) between 1 and 30),
  text        text not null default '' check (char_length(text) <= 120),
  lat         double precision not null check (lat between 55.33 and 55.57),   -- bara inom Vellinge kommun
  lon         double precision not null check (lon between 12.76 and 13.25),
  ort         text not null default '' check (char_length(ort) <= 40),
  bild        text check (bild is null or char_length(bild) <= 200),
  status      text not null default 'kvar' check (status in ('kvar', 'hamtad')),
  hamtad_tid  timestamptz
);
create index if not exists fynd_status_skapad on public.fynd (status, skapad desc);

-- 2. Säkerhet: besökare (utan inloggning) får läsa, lägga upp och markera som hämtad. Inget annat.
alter table public.fynd enable row level security;

drop policy if exists "alla kan läsa" on public.fynd;
create policy "alla kan läsa" on public.fynd
  for select to anon, authenticated using (true);

drop policy if exists "alla kan lägga upp" on public.fynd;
create policy "alla kan lägga upp" on public.fynd
  for insert to anon, authenticated
  with check (status = 'kvar' and hamtad_tid is null);

drop policy if exists "alla kan markera som hämtad" on public.fynd;
create policy "alla kan markera som hämtad" on public.fynd
  for update to anon, authenticated
  using (status = 'kvar')
  with check (status = 'hamtad');

-- Besökare får bara ändra status och tid, aldrig text, bild eller plats. Och de får inte radera något.
revoke update, delete on public.fynd from anon, authenticated;
grant select, insert on public.fynd to anon, authenticated;
grant update (status, hamtad_tid) on public.fynd to anon, authenticated;

-- 3. Bilder: en publik mapp där besökare får ladda upp små jpg-bilder (högst 2 MB), men inte ändra eller radera.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bilder', 'bilder', true, 2097152, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];

drop policy if exists "alla kan ladda upp bilder" on storage.objects;
create policy "alla kan ladda upp bilder" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'bilder');

-- 4. Städning (valfritt): radera fynd som är äldre än 60 dagar. Kör den här raden då och då,
--    eller schemalägg den under Database -> Cron om du vill.
-- delete from public.fynd where skapad < now() - interval '60 days';
