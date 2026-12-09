# THE HABITAT / The Shoot Book — live editable app

This folder is the live, editable version of The Shoot Book. Jaycie logs in
and edits in real time (concept cards, call sheets, equipment). Jacob logs
in with his own account and sees her updates instantly. No republishing,
no going through Wren.

**Status: not live yet.** The code is here, but it needs a free Supabase
project first. Follow `supabase/SETUP.md` — five plain-language steps.
Until then, the read-only GitHub Pages book at the repo root (`index.html`)
stays the shared copy. Do not point anyone here until the app is tested
end to end on Jaycie's phone.

## What is in here

- `index.html`, `app.js`, `style.css` — the app. Static files, hosted by
  GitHub Pages from this folder. Supabase JS loads from a CDN. Paste the
  Supabase project URL and anon key into the CONFIG block at the top of
  `index.html` (marked `YOUR_SUPABASE_URL` / `YOUR_ANON_KEY`).
- `supabase/schema.sql` — creates the tables, the login rules (Jaycie
  `admin` can edit everything, Jacob `team` can only view), Realtime, and
  the public `covers` bucket for cover images.
- `supabase/migrate.mjs` — loads the book data from `data/` into Supabase.
  Run `node migrate.mjs --dry-run` first to check the counts, then run it
  for real. Needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the
  environment. Never put the service-role key in the app or on GitHub.
- `supabase/seed.sql` — template only. Use `migrate.mjs` instead.
- `supabase/SETUP.md` — the five setup steps, in plain language.
- `data/` — the book data, migrated exactly from the frozen GitHub Pages
  export on Dec 8, 2026: 6 sections, 1,123 concept cards (Concepts 354,
  Poses 109, Atmosphere 77, Face 22, Hair 106, Style 455), the Headshots
  shoot with 3 looks (Neutral, Glam, Smile), 27 equipment items, 5 product
  photos and 12 board illustrations as WebP data URIs. Total in the book:
  1,126 (1,123 cards + 3 Headshots looks).

## Known gaps (migrated exactly, not fixed)

- 2 image URLs appear twice across sections (kept as separate cards, per
  the "never drop a card" rule; the book's one-copy rule is a decision for
  Jaycie, not something the migration enforces).
- One Atmosphere card is an embedded JPEG data URI, not a Pinterest URL.
- The frozen export has no standalone framing/lighting diagram graphics;
  the Headshots guidance for those lives as checklist text in sections 01
  (Camera) and 02 (Light), and the app renders that text.
- The Headshots sub line ("No date set yet") and tray card text are stored
  copy, not computed — when Jaycie sets a date, she should edit those
  lines too.
- Card titles, statuses, vibes, and per-field notes are blank in the
  export; the schema supports them and Jaycie fills them in by editing.
