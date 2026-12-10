-- ============================================================================
-- THE HABITAT / The Shoot Book — Supabase schema
-- ----------------------------------------------------------------------------
-- What this file does:
--   Creates every table the Shoot Book app needs, turns on row-level
--   security (RLS) so only logged-in Jaycie (admin) can edit and Jacob
--   (team) can only view, and switches on Realtime + a public "covers"
--   storage bucket for section cover images. It also creates the
--   products + ideas tables for the Partnerships and Idea Bank tabs,
--   the brands table for the Brand Board tab, and the casting_profiles,
--   castings, casting_credentials, resources, and press tables for the
--   Casting Room, Resource Directory, and Press tabs.
--
-- How to use it:
--   In Supabase, open the SQL Editor, paste this whole file in, and press
--   Run. It is safe to run twice: the IF NOT EXISTS / DROP POLICY IF EXISTS
--   lines mean a second run will not create duplicates (the Realtime lines
--   at the bottom are the one exception — see the note there).
--
-- Roles used everywhere in this file:
--   'admin' = Jaycie — full edit access to everything.
--   'team'  = Jacob  — read-only viewer.
-- Do not use any other role value; the checks below only allow these two.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------

-- set_updated_at(): stamps updated_at with the current time on every edit.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- NOTE: is_admin() and handle_new_user() are defined below, after the
-- tables they read, so creating them never fails on a missing table.

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

-- profiles: one row per person who can log in. id must match their Auth id.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role text not null default 'team'
    check (role in ('admin', 'team')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- sections: the 6 concept sections of the book.
-- Expected names: Concepts, Poses, Atmosphere, Face, Hair, Style.
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  label text,
  cover_url text,
  cover_position text not null default 'center',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- cards: the concept cards. One row per image.
-- The frozen export only has image URLs; the extra columns below
-- (title, status, vibe, priority, intended_use, notes, pin_url, outfit,
-- hair, face, nails, pose, set, props) are the richer fields from the
-- live storyboard, left blank for Jaycie to fill in later.
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections (id) on delete cascade,
  image_url text not null,
  title text not null default '',
  status text not null default 'idea'
    check (status in ('idea', 'shot', 'posted')),
  vibe text not null default 'Unsorted',
  priority text,
  intended_use text,
  notes text,
  pin_url text,
  video_url text,
  outfit text,
  hair text,
  face text,
  nails text,
  pose text,
  set text,
  props text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One image may appear only once per section (this is what lets the
-- migrate script re-run without making duplicate cards).
create unique index if not exists cards_section_image_unique
  on public.cards (section_id, image_url);

-- shoots: photo shoots, including the Headshots shoot (is_headshots=true).
create table if not exists public.shoots (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  shoot_date date,
  call_time text,
  location text,
  status text not null default 'planned',
  arc text,
  notes text,
  team_notes text,
  is_headshots boolean not null default false,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- shoot_frames: the looks inside a shoot (the Headshots shoot has 3).
create table if not exists public.shoot_frames (
  id uuid primary key default gen_random_uuid(),
  shoot_id uuid not null references public.shoots (id) on delete cascade,
  look_name text not null,
  look_order integer not null default 0,
  notes text,
  shot boolean not null default false,
  posted boolean not null default false,
  checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One look name per shoot (lets the migrate script re-run safely).
create unique index if not exists shoot_frames_shoot_look_unique
  on public.shoot_frames (shoot_id, look_name);

-- equipment: the 27 gear items, grouped by department.
-- Expected dept values: Camera + Video, Lighting + FX, Audio + Recording,
-- Set + Backdrops, Grip + Support, Devices + Editing.
-- photo_key names the product photo; photo_data_uri holds the actual
-- image data for the 5 items that have product photos.
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  dept text not null,
  name text not null,
  qty text,
  details text,
  status text,
  owner text,
  notes text,
  photo_key text,
  photo_data_uri text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One item name per department (lets the migrate script re-run safely).
create unique index if not exists equipment_dept_name_unique
  on public.equipment (dept, name);

-- board_covers: the illustrated cover + banner for each equipment board.
-- The 12 board illustrations (6 departments x cover + banner) live here
-- as data URIs, instead of in the equipment table, so the frontend can
-- load one small row per board instead of pulling every illustration
-- with every gear item.
create table if not exists public.board_covers (
  id uuid primary key default gen_random_uuid(),
  dept text not null unique,
  cover_data_uri text,
  banner_data_uri text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- products: the TikTok Shop products that need content (Partnerships).
-- One row per showcase listing. The two medicube PDRN Pink Collagen Gel
-- listings are different items (1.9M vs 542K in stock) and stay separate.
-- have_it / filmed_it / incoming are three separate flags because a
-- product can be both have-it and filmed, while have-it and incoming
-- never overlap (incoming means it is still in the mail).
-- image_data_uri holds the 96x96 product thumbnail as a data URI.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  shop text not null,
  price text,
  image_data_uri text,
  have_it boolean not null default false,
  filmed_it boolean not null default false,
  incoming boolean not null default false,
  post_by text,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per listing name + shop (lets the migrate script re-run
-- without duplicating products).
create unique index if not exists products_name_shop_unique
  on public.products (name, shop);

-- ideas: video / content ideas attached to a product (Idea Bank).
-- status: idea (just an idea), planned (on the filming plan),
-- filmed (shot). voice_note_url holds a recorded idea, if one is
-- attached later (a link or a storage URL).
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  title text not null,
  body text,
  status text not null default 'idea'
    check (status in ('idea', 'planned', 'filmed')),
  voice_note_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One idea title per product (lets the migrate script re-run safely).
create unique index if not exists ideas_product_title_unique
  on public.ideas (product_id, title);

-- brands: every brand in one place (Brand Board tab).
-- lane: sent (sent her a product — seeded from the distinct shops in
-- products.json), partnered (done a deal or a post with), dream (dream
-- brands — seeded from her brand board), worked (worked with before),
-- purchased (she bought it herself — set from her Purchased ticks),
-- magazine (magazines from her board, kept by Instagram handle).
-- One row per brand name; a brand sits in its primary lane for now.
-- logo_data_uri holds a logo image as a data URI when one is uploaded
-- in the app; magazines start without a logo (their profile photos
-- live on the brand board itself).
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_data_uri text,
  lane text not null default 'dream'
    check (lane in ('sent', 'partnered', 'dream', 'worked', 'purchased', 'magazine')),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per brand name (lets the migrate script re-run safely).
create unique index if not exists brands_name_unique
  on public.brands (name);

-- casting_profiles: the three Casting Room profiles (Jaycie: The
-- Performer, Jacob: The Social Strategist, The J's) plus the audition
-- tapes. kind = 'profile' or 'tape'. person = 'jaycie', 'jacob' or
-- 'together'. best_rooms lists the shows that profile fits best.
-- reuse (tapes only) says what the tape is good for next.
create table if not exists public.casting_profiles (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'profile'
    check (kind in ('profile', 'tape')),
  person text not null default 'jaycie'
    check (person in ('jaycie', 'jacob', 'together')),
  title text not null,
  role text,
  body text,
  quote text,
  best_rooms text[] not null default '{}',
  reuse text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One profile/tape title per kind (lets the migrate script re-run safely).
create unique index if not exists casting_profiles_kind_title_unique
  on public.casting_profiles (kind, title);

-- castings: the casting pipeline — the shows in the Casting Room.
-- status: open (taking applications now), closed (casting done),
-- watch (no call announced, keep an eye on it). who lists who it is
-- for: 'jaycie', 'jacob', 'together'. facts is a JSON list of
-- [label, text] pairs (eligibility, video, timeline, filming…).
-- This table is internal to the hub — target-show lists never go on
-- any sendable or external page.
create table if not exists public.castings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  network text,
  status text not null default 'open'
    check (status in ('open', 'closed', 'watch')),
  status_label text,
  prize text,
  who text[] not null default '{}',
  who_label text[] not null default '{}',
  hot text,
  angle text,
  apply_url text,
  apply_label text,
  alt_url text,
  alt_label text,
  facts jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per show name (lets the migrate script re-run safely).
create unique index if not exists castings_name_unique
  on public.castings (name);

-- casting_credentials: the solo credentials for Jaycie and Jacob,
-- from their credentials pages. One row per person. details holds the
-- person's fields as JSON (Jaycie: music paragraph + tv_film list;
-- Jacob: television, music video, real estate, company, production).
create table if not exists public.casting_credentials (
  id uuid primary key default gen_random_uuid(),
  person text not null
    check (person in ('jaycie', 'jacob')),
  name text not null,
  details jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per person (lets the migrate script re-run safely).
create unique index if not exists casting_credentials_person_unique
  on public.casting_credentials (person);

-- resources: the people Jaycie knows (Resource Directory tab).
-- Seeded from the JAYCIE J Resource Directory sheet — one row per
-- name + category (Photographers, Videographers + Film, Makeup +
-- Beauty, Media + Podcasts, Music + Producers, Fashion + Styling,
-- Venues + Events, Other Resources, Dancers + Choreographers).
-- contact_url is the person's Instagram or site; photo_url is the
-- directory's photo link (may expire — the app shows initials then).
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  profession text,
  city text,
  state text,
  relationship text,
  specialty text,
  priority text,
  contact_url text,
  notes text,
  photo_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per name + category (lets the migrate script re-run safely).
create unique index if not exists resources_name_category_unique
  on public.resources (name, category);

-- press: Jaycie's press features (Press tab). Only real, verified
-- press goes here: Voyage MIA, Pixel Cinema, EDM.com, Maxim, and the
-- J.F. Golden Gram Awards nomination. url is null when no link was
-- verified — never guess a link.
create table if not exists public.press (
  id uuid primary key default gen_random_uuid(),
  outlet text not null,
  title text not null,
  year integer,
  url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per outlet + title + year (lets the migrate script re-run
-- safely).
create unique index if not exists press_outlet_title_year_unique
  on public.press (outlet, title, year);

-- dossier_sections: the sendable Representation Dossier, carried into the
-- hub Dossier tab as-is. One row per section (snapshot, watch, now
-- playing, highlights, acting, press & brands, testimonials, audience).
-- body is jsonb so each section keeps its own shape (links, rows, quotes).
-- The master dossier stays Jaycie-only and is NEVER loaded here.
create table if not exists public.dossier_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  title text not null,
  subtitle text,
  body jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per section key (lets the migrate script re-run safely).
create unique index if not exists dossier_sections_key_unique
  on public.dossier_sections (section_key);

-- dossier_venues: the 18 performance venues from the sendable dossier,
-- with the venue-photo management Jaycie built (Venue Photos Upload).
-- photo_url is null until Jaycie uploads a photo for that venue in-app.
create table if not exists public.dossier_venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  event text,
  event_date text,
  photo_url text,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per venue name (lets the migrate script re-run safely).
create unique index if not exists dossier_venues_name_unique
  on public.dossier_venues (name);

-- credentials: the three full credentials pages (Credentials tab).
-- person is 'jaycie', 'jacob', or 'the-js'. details is jsonb holding the
-- page's own fields (television & film credits, music, real estate,
-- company, production, etc.). Screen credits are title, network, year
-- only — never role titles.
create table if not exists public.credentials (
  id uuid primary key default gen_random_uuid(),
  person text not null,
  name text not null,
  title text,
  role text,
  details jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per person (lets the migrate script re-run safely).
create unique index if not exists credentials_person_unique
  on public.credentials (person);

-- music_items: the Music tab. kind is 'ep_mockup' (Before The Flood EP
-- Sonic Mockup 2 only — never #1) or 'beat_card' (Below Sea Level Beat
-- Card). body is jsonb so each item keeps its own shape. EP track titles
-- are undecided; never store agreed track names here.
create table if not exists public.music_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  subtitle text,
  body jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per kind + title (lets the migrate script re-run safely).
create unique index if not exists music_items_kind_title_unique
  on public.music_items (kind, title);

-- ----------------------------------------------------------------------------
-- Indexes (for the lookups the app does most often)
-- ----------------------------------------------------------------------------

create index if not exists sections_sort_order_idx
  on public.sections (sort_order);

create index if not exists cards_section_sort_idx
  on public.cards (section_id, sort_order);

create index if not exists cards_status_idx
  on public.cards (status);

create index if not exists shoot_frames_shoot_order_idx
  on public.shoot_frames (shoot_id, look_order);

create index if not exists shoots_headshots_idx
  on public.shoots (is_headshots);

create index if not exists equipment_dept_idx
  on public.equipment (dept);

create index if not exists equipment_dept_sort_idx
  on public.equipment (dept, sort_order);

create index if not exists products_sort_order_idx
  on public.products (sort_order);

create index if not exists ideas_product_sort_idx
  on public.ideas (product_id, sort_order);

create index if not exists ideas_status_idx
  on public.ideas (status);

create index if not exists brands_lane_sort_idx
  on public.brands (lane, sort_order);

create index if not exists casting_profiles_kind_sort_idx
  on public.casting_profiles (kind, sort_order);

create index if not exists castings_status_sort_idx
  on public.castings (status, sort_order);

create index if not exists resources_category_sort_idx
  on public.resources (category, sort_order);

create index if not exists press_year_sort_idx
  on public.press (year desc, sort_order);

create index if not exists dossier_sections_sort_idx
  on public.dossier_sections (sort_order);

create index if not exists dossier_venues_sort_idx
  on public.dossier_venues (sort_order);

create index if not exists credentials_sort_idx
  on public.credentials (sort_order);

create index if not exists music_items_kind_sort_idx
  on public.music_items (kind, sort_order);

-- ----------------------------------------------------------------------------
-- Functions that read the tables above (defined here so the tables exist)
-- ----------------------------------------------------------------------------

-- is_admin(): true when the currently logged-in user has role 'admin' in
-- the profiles table. SECURITY DEFINER lets it read profiles without
-- tripping over profiles' own security rules (which is what would cause
-- an infinite loop if the profiles rules called this function — so they
-- do not; see the profiles policies below).
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- handle_new_user(): when a new login is created in Supabase Auth, make a
-- matching profiles row for them with role 'team' by default. Jaycie's row
-- is then switched to 'admin' by hand (see SETUP.md, step 3).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    'team'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists sections_set_updated_at on public.sections;
create trigger sections_set_updated_at
  before update on public.sections
  for each row execute function public.set_updated_at();

drop trigger if exists cards_set_updated_at on public.cards;
create trigger cards_set_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

drop trigger if exists shoots_set_updated_at on public.shoots;
create trigger shoots_set_updated_at
  before update on public.shoots
  for each row execute function public.set_updated_at();

drop trigger if exists shoot_frames_set_updated_at on public.shoot_frames;
create trigger shoot_frames_set_updated_at
  before update on public.shoot_frames
  for each row execute function public.set_updated_at();

drop trigger if exists equipment_set_updated_at on public.equipment;
create trigger equipment_set_updated_at
  before update on public.equipment
  for each row execute function public.set_updated_at();

drop trigger if exists board_covers_set_updated_at on public.board_covers;
create trigger board_covers_set_updated_at
  before update on public.board_covers
  for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists ideas_set_updated_at on public.ideas;
create trigger ideas_set_updated_at
  before update on public.ideas
  for each row execute function public.set_updated_at();

drop trigger if exists brands_set_updated_at on public.brands;
create trigger brands_set_updated_at
  before update on public.brands
  for each row execute function public.set_updated_at();

drop trigger if exists casting_profiles_set_updated_at on public.casting_profiles;
create trigger casting_profiles_set_updated_at
  before update on public.casting_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists castings_set_updated_at on public.castings;
create trigger castings_set_updated_at
  before update on public.castings
  for each row execute function public.set_updated_at();

drop trigger if exists casting_credentials_set_updated_at on public.casting_credentials;
create trigger casting_credentials_set_updated_at
  before update on public.casting_credentials
  for each row execute function public.set_updated_at();

drop trigger if exists resources_set_updated_at on public.resources;
create trigger resources_set_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

drop trigger if exists press_set_updated_at on public.press;
create trigger press_set_updated_at
  before update on public.press
  for each row execute function public.set_updated_at();

drop trigger if exists dossier_sections_set_updated_at on public.dossier_sections;
create trigger dossier_sections_set_updated_at
  before update on public.dossier_sections
  for each row execute function public.set_updated_at();

drop trigger if exists dossier_venues_set_updated_at on public.dossier_venues;
create trigger dossier_venues_set_updated_at
  before update on public.dossier_venues
  for each row execute function public.set_updated_at();

drop trigger if exists credentials_set_updated_at on public.credentials;
create trigger credentials_set_updated_at
  before update on public.credentials
  for each row execute function public.set_updated_at();

drop trigger if exists music_items_set_updated_at on public.music_items;
create trigger music_items_set_updated_at
  before update on public.music_items
  for each row execute function public.set_updated_at();

-- New Auth user -> new profiles row (see handle_new_user above).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row-level security (RLS)
-- ----------------------------------------------------------------------------
-- Rule of thumb for the whole file:
--   admin ('admin')  -> can do everything (ALL) on every content table.
--   team  ('team')   -> can only read (SELECT) the content tables.
--   profiles         -> everyone logged in can read all profiles, but a
--                       person can only edit their OWN profile row.
--                       Profiles rules deliberately do NOT call is_admin()
--                       (that would loop back into this same table).
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.cards enable row level security;
alter table public.shoots enable row level security;
alter table public.shoot_frames enable row level security;
alter table public.equipment enable row level security;
alter table public.board_covers enable row level security;
alter table public.products enable row level security;
alter table public.ideas enable row level security;
alter table public.brands enable row level security;
alter table public.casting_profiles enable row level security;
alter table public.castings enable row level security;
alter table public.casting_credentials enable row level security;
alter table public.resources enable row level security;
alter table public.press enable row level security;
alter table public.dossier_sections enable row level security;
alter table public.dossier_venues enable row level security;
alter table public.credentials enable row level security;
alter table public.music_items enable row level security;

-- --- profiles ---
drop policy if exists profiles_read_all on public.profiles;
create policy profiles_read_all
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- No insert/delete policy on profiles: rows are created by the
-- handle_new_user trigger, and only an admin working in the Supabase
-- dashboard (bypassing RLS) or the service-role key should delete one.

-- --- sections ---
drop policy if exists sections_admin_all on public.sections;
create policy sections_admin_all
  on public.sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists sections_team_read on public.sections;
create policy sections_team_read
  on public.sections for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- cards ---
drop policy if exists cards_admin_all on public.cards;
create policy cards_admin_all
  on public.cards for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists cards_team_read on public.cards;
create policy cards_team_read
  on public.cards for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- shoots ---
drop policy if exists shoots_admin_all on public.shoots;
create policy shoots_admin_all
  on public.shoots for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists shoots_team_read on public.shoots;
create policy shoots_team_read
  on public.shoots for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- shoot_frames ---
drop policy if exists shoot_frames_admin_all on public.shoot_frames;
create policy shoot_frames_admin_all
  on public.shoot_frames for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists shoot_frames_team_read on public.shoot_frames;
create policy shoot_frames_team_read
  on public.shoot_frames for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- equipment ---
drop policy if exists equipment_admin_all on public.equipment;
create policy equipment_admin_all
  on public.equipment for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists equipment_team_read on public.equipment;
create policy equipment_team_read
  on public.equipment for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- board_covers ---
drop policy if exists board_covers_admin_all on public.board_covers;
create policy board_covers_admin_all
  on public.board_covers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists board_covers_team_read on public.board_covers;
create policy board_covers_team_read
  on public.board_covers for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- products ---
drop policy if exists products_admin_all on public.products;
create policy products_admin_all
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists products_team_read on public.products;
create policy products_team_read
  on public.products for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- ideas ---
drop policy if exists ideas_admin_all on public.ideas;
create policy ideas_admin_all
  on public.ideas for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists ideas_team_read on public.ideas;
create policy ideas_team_read
  on public.ideas for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- brands ---
drop policy if exists brands_admin_all on public.brands;
create policy brands_admin_all
  on public.brands for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists brands_team_read on public.brands;
create policy brands_team_read
  on public.brands for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- casting_profiles ---
drop policy if exists casting_profiles_admin_all on public.casting_profiles;
create policy casting_profiles_admin_all
  on public.casting_profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists casting_profiles_team_read on public.casting_profiles;
create policy casting_profiles_team_read
  on public.casting_profiles for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- castings ---
drop policy if exists castings_admin_all on public.castings;
create policy castings_admin_all
  on public.castings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists castings_team_read on public.castings;
create policy castings_team_read
  on public.castings for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- casting_credentials ---
drop policy if exists casting_credentials_admin_all on public.casting_credentials;
create policy casting_credentials_admin_all
  on public.casting_credentials for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists casting_credentials_team_read on public.casting_credentials;
create policy casting_credentials_team_read
  on public.casting_credentials for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- resources ---
drop policy if exists resources_admin_all on public.resources;
create policy resources_admin_all
  on public.resources for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists resources_team_read on public.resources;
create policy resources_team_read
  on public.resources for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- press ---
drop policy if exists press_admin_all on public.press;
create policy press_admin_all
  on public.press for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists press_team_read on public.press;
create policy press_team_read
  on public.press for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- dossier_sections ---
drop policy if exists dossier_sections_admin_all on public.dossier_sections;
create policy dossier_sections_admin_all
  on public.dossier_sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists dossier_sections_team_read on public.dossier_sections;
create policy dossier_sections_team_read
  on public.dossier_sections for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- dossier_venues ---
drop policy if exists dossier_venues_admin_all on public.dossier_venues;
create policy dossier_venues_admin_all
  on public.dossier_venues for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists dossier_venues_team_read on public.dossier_venues;
create policy dossier_venues_team_read
  on public.dossier_venues for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- credentials ---
drop policy if exists credentials_admin_all on public.credentials;
create policy credentials_admin_all
  on public.credentials for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists credentials_team_read on public.credentials;
create policy credentials_team_read
  on public.credentials for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- --- music_items ---
drop policy if exists music_items_admin_all on public.music_items;
create policy music_items_admin_all
  on public.music_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists music_items_team_read on public.music_items;
create policy music_items_team_read
  on public.music_items for select
  to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'team')
  ));

-- ----------------------------------------------------------------------------
-- Realtime (live updates: when Jaycie edits a card, Jacob's screen updates)
-- NOTE: if you run this file a second time, these 7 lines will report
-- "already a member of publication" — that is harmless, ignore it.
-- ----------------------------------------------------------------------------

alter publication supabase_realtime add table public.sections;
alter publication supabase_realtime add table public.cards;
alter publication supabase_realtime add table public.shoots;
alter publication supabase_realtime add table public.shoot_frames;
alter publication supabase_realtime add table public.equipment;
alter publication supabase_realtime add table public.board_covers;
alter publication supabase_realtime add table public.products;
alter publication supabase_realtime add table public.ideas;
alter publication supabase_realtime add table public.brands;
alter publication supabase_realtime add table public.casting_profiles;
alter publication supabase_realtime add table public.castings;
alter publication supabase_realtime add table public.casting_credentials;
alter publication supabase_realtime add table public.resources;
alter publication supabase_realtime add table public.press;
alter publication supabase_realtime add table public.dossier_sections;
alter publication supabase_realtime add table public.dossier_venues;
alter publication supabase_realtime add table public.credentials;
alter publication supabase_realtime add table public.music_items;
alter publication supabase_realtime add table public.profiles;

-- ----------------------------------------------------------------------------
-- Storage: public "covers" bucket for section cover images
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

-- Anyone on the internet can view a cover image (they are already public
-- on the GitHub Pages book); only an admin can upload, replace, or delete.
drop policy if exists covers_public_read on storage.objects;
create policy covers_public_read
  on storage.objects for select
  to public
  using (bucket_id = 'covers');

drop policy if exists covers_admin_insert on storage.objects;
create policy covers_admin_insert
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'covers' and public.is_admin());

drop policy if exists covers_admin_update on storage.objects;
create policy covers_admin_update
  on storage.objects for update
  to authenticated
  using (bucket_id = 'covers' and public.is_admin())
  with check (bucket_id = 'covers' and public.is_admin());

drop policy if exists covers_admin_delete on storage.objects;
create policy covers_admin_delete
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'covers' and public.is_admin());
