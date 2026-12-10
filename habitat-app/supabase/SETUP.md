# THE HABITAT / The Shoot Book — Supabase setup

Plain-language setup for Jaycie. No jargon, no accounts to invent, nothing to buy. The free Supabase plan is enough for this.

You will need: the files in this folder (`schema.sql`, `migrate.mjs`) and the data files in the `data/` folder next to it (`sections.json`, `cards.json`, `equipment.json`, `photos.json`, `illustrations.json`, `headshots.json`, `products.json`, `ideas.json`, `brands.json`, `castings.json`, `resources.json`, `press.json`). If any `data/` file is missing, stop — the migrate script will tell you which one.

## 1. Create a free Supabase project

1. Go to supabase.com and click **Start your project** (or **Sign in** if you already have an account).
2. Click **New project**.
3. Give it a name like `the-habitat`. Pick any password for the database and save it somewhere safe — that is a different password from your login.
4. Wait a couple of minutes while it sets up. Leave the page open when it finishes.

## 2. Run the database setup file

1. In your new project, click **SQL Editor** in the left-hand menu, then **New query**.
2. Open `schema.sql` from this folder, copy the whole file, and paste it into the query box.
3. Click **Run**. You should see a success message.
4. Note: if you ever run it a second time, the lines about Realtime will say "already a member of publication." That is harmless — ignore it.

This creates all the tables (sections, cards, shoots, shoot frames, equipment, board covers, profiles, plus the `products` and `ideas` tables for the Partnerships and Idea Bank tabs, the `brands` table for the Brand Board tab, and the `casting_profiles`, `castings`, `casting_credentials`, `resources`, and `press` tables for the Casting Room, Resource Directory, and Press tabs), the read-only rule for Jacob, and a public `covers` bucket for cover images.

## 3. Create the two logins and set who can edit

1. In the left-hand menu, click **Authentication**, then **Users**, then **Add user**.
2. Add Jaycie's account with her email and a password she chooses. Repeat for Jacob's account with his email and a password he chooses.
3. Now set Jaycie as the editor. Go back to **SQL Editor**, open a new query, and run these two lines, replacing the email placeholders with the real emails you just used:

```sql
update public.profiles set role = 'admin' where email = 'JAYCIE_EMAIL_HERE';
update public.profiles set role = 'team' where email = 'JACOB_EMAIL_HERE';
```

4. Check it worked: run `select email, role from public.profiles;` — Jaycie should say `admin`, Jacob should say `team`. Jacob can view everything and change nothing; Jaycie can change everything.

## 4. Load the book data

This step needs Node on your computer (the thing that runs JavaScript). If you do not have it, install it from nodejs.org first, then come back here.

1. Open a terminal and go into this `supabase/` folder.
2. Install the one helper the script needs (run once):

```bash
npm init -y
npm install @supabase/supabase-js
```

3. Check the data first without writing anything:

```bash
SUPABASE_URL=YOUR_SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY node migrate.mjs --dry-run
```

It will print the counts it found (6 sections, 1,123 cards, 1 shoot with 3 looks, 27 equipment items, 5 photos, 6 board covers, 56 products, 0 ideas, 151 brands, 7 casting profiles/tapes, 10 casting shows, 2 casting credentials, 298 resources, 5 press). If it reports a missing file or a mistake, fix that file and run it again.

4. When the dry run looks right, run it for real — same command, without `--dry-run`:

```bash
SUPABASE_URL=YOUR_SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY node migrate.mjs
```

It prints a count summary at the end. You can run it again any time — it updates rows instead of duplicating them.

If you only want to load the new products, ideas, brands, casting, resources, and press (the Shoot Book is already loaded), the same command is safe to re-run: it updates the existing rows and adds the new tabs' data, without touching the book. This is the one load for everything — run it once, after all the tabs are built, not once per tab.

Where to find the two values: in Supabase, click **Settings** (bottom left), then **API**. The project URL is at the top; the service-role key is listed as the `service_role` key. Replace `YOUR_SUPABASE_URL` and `YOUR_SERVICE_ROLE_KEY` with those real values.

## 5. Connect the app

1. In that same **Settings → API** page, copy two things: the **Project URL** and the **`anon` `public` key**.
2. Paste them into the app's config file, where it asks for the Supabase URL and the anon key:

- Supabase URL → `YOUR_SUPABASE_URL`
- Anon key → `YOUR_ANON_KEY`

3. Save, and open the app. Log in as Jaycie to edit; Jacob logs in with his own account to view.

## What NOT to share

- **Never share the service-role key.** It can change everything, bypassing the read-only rule. It stays in step 4 only — never in the app, never on GitHub, never in a screenshot or message.
- The **anon key** is safe to put in the app's config. It only lets people do what the login rules allow (Jaycie edits, Jacob views, strangers see nothing).
- Do not paste either key into a chat, email, or public page.
