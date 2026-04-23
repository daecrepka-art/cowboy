import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* =========================================================================
   Supabase client (lazy, null-safe)
   -------------------------------------------------------------------------
   Set in .env.local (never commit):
     VITE_SUPABASE_URL=https://<project>.supabase.co
     VITE_SUPABASE_ANON_KEY=<anon-public-key>

   --- SQL schema (run once in Supabase > SQL editor) ---

   create table if not exists products (
     id            uuid primary key default gen_random_uuid(),
     slug          text unique not null,
     title         text not null,
     description   text,
     price         int  not null,
     badge         text,
     icon_name     text,        -- name of a lucide-react icon, e.g. 'Flame'
     accent        text,        -- tailwind gradient, e.g. 'from-rust-500 via-ember to-gold'
     featured      boolean default false,
     sort_order    int default 0,
     created_at    timestamptz default now()
   );

   create table if not exists courses (
     id            uuid primary key default gen_random_uuid(),
     slug          text unique not null,
     title         text not null,
     description   text,
     bounty        text,        -- e.g. '12 000'
     tag           text,        -- level: 'Начальный' / 'Средний' / 'Продвинутый' / 'Про'
     lessons       int default 0,
     hours         int default 0,
     crimes        text[] default '{}',
     sort_order    int default 0,
     created_at    timestamptz default now()
   );

   create table if not exists anime_episodes (
     id            uuid primary key default gen_random_uuid(),
     series_slug   text not null,
     number        int  not null,
     title         text not null,
     description   text,
     duration      text,
     thumbnail_url text,
     video_url     text not null,
     sort_order    int default 0,
     created_at    timestamptz default now(),
     unique (series_slug, number)
   );

   create table if not exists leads (
     id            uuid primary key default gen_random_uuid(),
     name          text not null,
     contact       text not null,
     message       text,
     source        text default 'cta',
     created_at    timestamptz default now()
   );

   -- public RLS: allow read on catalogs, insert-only on leads
   alter table products         enable row level security;
   alter table courses          enable row level security;
   alter table anime_episodes   enable row level security;
   alter table leads            enable row level security;

   create policy "products readable"        on products        for select using (true);
   create policy "courses readable"         on courses         for select using (true);
   create policy "anime_episodes readable"  on anime_episodes  for select using (true);
   create policy "leads insertable"         on leads           for insert with check (true);
   ========================================================================= */

const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!_client) {
    _client = createClient(url, key, {
      auth: { persistSession: false },
    });
  }
  return _client;
}

export const isSupabaseConfigured = (): boolean => Boolean(url && key);
