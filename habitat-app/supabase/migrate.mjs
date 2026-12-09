// ============================================================================
// THE HABITAT / The Shoot Book — migrate.mjs
// ----------------------------------------------------------------------------
// Loads the frozen book data from ../data/*.json into Supabase.
//
//   node migrate.mjs            loads everything (writes to Supabase)
//   node migrate.mjs --dry-run  checks the JSON and prints counts only
//                               (writes nothing, needs no keys)
//
// Setup (run once, inside this supabase/ folder):
//   npm init -y
//   npm install @supabase/supabase-js
//
// Keys (never hardcode them, never commit them, never put them in the
// frontend — see SETUP.md):
//   SUPABASE_URL              e.g. https://YOUR_PROJECT.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY your project's secret service-role key
//
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node migrate.mjs
//
// Expected JSON files (all in ../data/):
//   sections.json      array of { name, label, cover_url, cover_position,
//                                 sort_order }
//                      e.g. { "name": "Concepts", "label": "Concepts",
//                             "cover_url": "https://…", "sort_order": 1 }
//   cards.json         array of { section, image_url, title?, status?,
//                                 vibe?, priority?, intended_use?, notes?,
//                                 pin_url?, outfit?, hair?, face?, nails?,
//                                 pose?, set?, props?, sort_order? }
//                      "section" is the section NAME (e.g. "Poses") —
//                      this script looks up the matching section_id.
//                      status must be idea / shot / posted (default idea).
//   headshots.json     the Headshots editorial content object, verbatim
//                      from the frozen export:
//                      { "masthead", "headline", "sub", "specs": [{a,b}],
//                        "looks": [{ "n": "01", "name": "Neutral",
//                                     "notes": "…" }], "take": [ … ],
//                        "diagrams": { "framing": [], "lighting": [] },
//                        "sections": [{ "number", "title", "items": [ … ],
//                                       "preset"? , "callout"? }],
//                        "footline", "card", "calendar", "book" }
//                      This script builds the single Headshots shoot from
//                      it: title "Headshots", arc = headline, notes = sub,
//                      frames = looks (3 expected), and the full editorial
//                      content is kept verbatim in shoots.details.
//   equipment.json     array of { dept, name, qty?, details?, status?,
//                                 owner?, notes?, photo_key?, sort_order? }
//                      dept must be one of: Camera + Video, Lighting + FX,
//                      Audio + Recording, Set + Backdrops, Grip + Support,
//                      Devices + Editing.
//   photos.json        the 5 equipment product photos, either as an object
//                      { "<photo_key>": "<WebP data URI>", … } or an array
//                      of { "photo_key": "…", "photo_data_uri": "…" }.
//                      photo_key must match equipment.json's photo_key.
//   illustrations.json the 12 board illustrations (6 departments x cover
//                      + banner), either as an object
//                      { "<dept>": { "cover_data_uri": "…",
//                                    "banner_data_uri": "…" }, … }
//                      or an array of { "dept": "…", "cover_data_uri": "…",
//                                       "banner_data_uri": "…" }.
//                      Stored in the board_covers table (one row per dept).
//   products.json      array of { name, shop, price?, image_data_uri?,
//                                 have_it?, filmed_it?, incoming?,
//                                 post_by?, notes?, sort_order? }
//                      The 56 TikTok Shop products (Partnerships tab).
//                      Upserted by (name, shop).
//   ideas.json         array of { product_name, shop, title, body?,
//                                 status?, voice_note_url?, sort_order? }
//                      Video/content ideas for a product (Idea Bank tab).
//                      "product_name" + "shop" name the product row.
//                      status must be idea / planned / filmed (default
//                      idea). May be an empty array — no seed ideas yet.
//                      Upserted by (product_id, title).
//   brands.json        array of { name, lane, logo_data_uri?, notes?,
//                                 sort_order? }
//                      The Brand Board (Brand Board tab). lane must be
//                      sent / partnered / dream / worked / magazine.
//                      'sent' rows come from the distinct shops in
//                      products.json; 'dream' rows are Jaycie's brand
//                      board; 'magazine' rows are the board's magazines,
//                      named by Instagram handle. Upserted by name.
//
// Load order: sections -> cards -> shoots + shoot_frames -> equipment ->
// board_covers -> products -> ideas -> brands. Everything is upserted in
// batches of 100, so re-running the script updates rows instead of
// duplicating them. (That relies on the unique indexes in schema.sql:
// sections.name, cards(section_id, image_url),
// shoot_frames(shoot_id, look_name), equipment(dept, name),
// board_covers.dept, products(name, shop), ideas(product_id, title),
// brands.name.)
// ============================================================================

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// NOTE: @supabase/supabase-js is imported lazily below, only for a real
// run — so `node migrate.mjs --dry-run` works before `npm install`.

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const BATCH_SIZE = 100;
const DRY_RUN = process.argv.includes('--dry-run');

const EXPECTED_DEPTS = [
  'Camera + Video',
  'Lighting + FX',
  'Audio + Recording',
  'Set + Backdrops',
  'Grip + Support',
  'Devices + Editing',
];
const CARD_STATUSES = ['idea', 'shot', 'posted'];

// --- small helpers ---------------------------------------------------------

function readJson(filename, { required = true } = {}) {
  const path = join(DATA_DIR, filename);
  if (!existsSync(path)) {
    if (required) throw new Error(`Missing file: ${path}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`Could not parse ${filename}: ${err.message}`);
  }
}

function chunk(array, size) {
  const out = [];
  for (let i = 0; i < array.length; i += size) out.push(array.slice(i, i + size));
  return out;
}

function fail(message) {
  console.error(`\nERROR: ${message}`);
  process.exit(1);
}

// Normalise the two accepted shapes for photos.json / illustrations.json
// (object keyed by id, or array of rows) into an array of rows.
function toRows(value, keyName) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([key, val]) => {
      if (typeof val === 'string') return { [keyName]: key, photo_data_uri: val };
      return { [keyName]: key, ...val };
    });
  }
  return [];
}

// --- validation ------------------------------------------------------------

const errors = [];
const warnings = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

console.log('Reading ../data/*.json …\n');

const sectionsRaw = readJson('sections.json');
const cardsRaw = readJson('cards.json');
const headshotsRaw = readJson('headshots.json');
const equipmentRaw = readJson('equipment.json');
const photosRaw = readJson('photos.json');
const illustrationsRaw = readJson('illustrations.json');
const productsRaw = readJson('products.json');
const ideasRaw = readJson('ideas.json', { required: false }) ?? [];
const brandsRaw = readJson('brands.json', { required: false }) ?? [];

check(Array.isArray(sectionsRaw), 'sections.json must be an array.');
check(Array.isArray(cardsRaw), 'cards.json must be an array.');
check(Array.isArray(equipmentRaw), 'equipment.json must be an array.');
check(Array.isArray(productsRaw), 'products.json must be an array.');
check(Array.isArray(ideasRaw), 'ideas.json must be an array.');
check(Array.isArray(brandsRaw), 'brands.json must be an array.');

const sections = Array.isArray(sectionsRaw) ? sectionsRaw : [];
const cards = Array.isArray(cardsRaw) ? cardsRaw : [];
const equipment = Array.isArray(equipmentRaw) ? equipmentRaw : [];
const products = Array.isArray(productsRaw) ? productsRaw : [];
const ideas = Array.isArray(ideasRaw) ? ideasRaw : [];
const brands = Array.isArray(brandsRaw) ? brandsRaw : [];
// headshots.json is the Headshots editorial content object (not a shoot
// row). Build the single Headshots shoot from it; the full editorial
// content is kept verbatim in shoots.details so the frontend can render
// the call sheet exactly as it looked.
const headshots = (headshotsRaw && typeof headshotsRaw === 'object' && !Array.isArray(headshotsRaw)) ? headshotsRaw : {};
const shoots = (headshots.looks ?? []).length > 0 ? [{
  title: 'Headshots',
  shoot_date: null,
  call_time: null,
  location: null,
  status: 'planned',
  arc: headshots.headline ?? null,
  notes: headshots.sub ?? null,
  team_notes: null,
  is_headshots: true,
  details: {
    masthead: headshots.masthead ?? null,
    specs: headshots.specs ?? [],
    take: headshots.take ?? [],
    sections: headshots.sections ?? [],
    footline: headshots.footline ?? null,
    card: headshots.card ?? null,
    calendar: headshots.calendar ?? null,
    book: headshots.book ?? null,
  },
  frames: (headshots.looks ?? []).map((l, i) => ({
    look_name: l.name,
    look_order: parseInt(l.n, 10) || i + 1,
    notes: l.notes ?? null,
    shot: false,
    posted: false,
    checklist: [],
  })),
}] : [];
const photos = toRows(photosRaw, 'photo_key');
const illustrations = toRows(illustrationsRaw, 'dept');

const sectionNames = new Set(sections.map((s) => s?.name).filter(Boolean));
sections.forEach((s, i) => {
  check(typeof s?.name === 'string' && s.name.trim() !== '', `sections[${i}]: missing name.`);
});
if (sections.length !== 6) {
  warnings.push(`sections.json has ${sections.length} sections (expected 6).`);
}

cards.forEach((c, i) => {
  check(typeof c?.image_url === 'string' && c.image_url.trim() !== '',
    `cards[${i}]: missing image_url.`);
  check(typeof c?.section === 'string' && sectionNames.has(c.section),
    `cards[${i}]: section "${c?.section}" is not in sections.json — add it there first.`);
  if (c?.status !== undefined) {
    check(CARD_STATUSES.includes(c.status),
      `cards[${i}]: status "${c.status}" must be one of: ${CARD_STATUSES.join(', ')}.`);
  }
});
if (cards.length !== 1123) {
  warnings.push(`cards.json has ${cards.length} cards (expected 1,123 concept cards).`);
}

check(typeof headshots.headline === 'string' && headshots.headline.trim() !== '', 'headshots.json: missing headline.');
check(Array.isArray(headshots.looks) && headshots.looks.length > 0, 'headshots.json: missing looks array.');
(headshots.looks ?? []).forEach((l, j) => {
  check(typeof l?.name === 'string' && l.name.trim() !== '',
    `headshots.json.looks[${j}]: missing name.`);
});
const frameCount = shoots.reduce((n, s) => n + (s?.frames?.length ?? 0), 0);
if (frameCount !== 3) {
  warnings.push(`headshots.json has ${frameCount} frames (expected 3 looks for Headshots).`);
}

const photoByKey = new Map(photos.map((p) => [p.photo_key, p.photo_data_uri]));
photos.forEach((p, i) => {
  check(typeof p?.photo_key === 'string' && p.photo_key.trim() !== '',
    `photos.json[${i}]: missing photo_key.`);
  check(typeof p?.photo_data_uri === 'string' && p.photo_data_uri.startsWith('data:'),
    `photos.json[${i}] (key "${p?.photo_key}"): photo_data_uri must be a data URI.`);
});
if (photos.length !== 5) {
  warnings.push(`photos.json has ${photos.length} photos (expected 5 product photos).`);
}

equipment.forEach((e, i) => {
  check(typeof e?.dept === 'string' && EXPECTED_DEPTS.includes(e.dept),
    `equipment[${i}]: dept "${e?.dept}" must be one of: ${EXPECTED_DEPTS.join(' | ')}.`);
  check(typeof e?.name === 'string' && e.name.trim() !== '', `equipment[${i}]: missing name.`);
  if (e?.photo_key && !photoByKey.has(e.photo_key)) {
    warnings.push(`equipment[${i}] ("${e.name}"): photo_key "${e.photo_key}" has no matching entry in photos.json — photo will be left empty.`);
  }
});
if (equipment.length !== 27) {
  warnings.push(`equipment.json has ${equipment.length} items (expected 27).`);
}

illustrations.forEach((b, i) => {
  check(typeof b?.dept === 'string' && EXPECTED_DEPTS.includes(b.dept),
    `illustrations.json[${i}]: dept "${b?.dept}" must be one of: ${EXPECTED_DEPTS.join(' | ')}.`);
});
if (illustrations.length !== 6) {
  warnings.push(`illustrations.json has ${illustrations.length} departments (expected 6 board covers).`);
}

const IDEA_STATUSES = ['idea', 'planned', 'filmed'];
const productKeys = new Set();
products.forEach((p, i) => {
  check(typeof p?.name === 'string' && p.name.trim() !== '',
    `products[${i}]: missing name.`);
  check(typeof p?.shop === 'string' && p.shop.trim() !== '',
    `products[${i}] ("${p?.name}"): missing shop.`);
  const key = `${p?.name ?? ''}|||${p?.shop ?? ''}`;
  check(!productKeys.has(key), `products[${i}]: duplicate (name, shop) "${p?.name}" / "${p?.shop}".`);
  productKeys.add(key);
  if (p?.image_data_uri !== undefined && p.image_data_uri !== null) {
    check(typeof p.image_data_uri === 'string' && p.image_data_uri.startsWith('data:'),
      `products[${i}] ("${p?.name}"): image_data_uri must be a data URI.`);
  }
  if (p?.have_it && p?.incoming) {
    warnings.push(`products[${i}] ("${p?.name}"): marked both have_it and incoming — have_it wins in the app, incoming is cleared on save.`);
  }
});
if (products.length !== 56) {
  warnings.push(`products.json has ${products.length} products (expected 56).`);
}

ideas.forEach((d, i) => {
  check(typeof d?.product_name === 'string' && d.product_name.trim() !== '',
    `ideas[${i}]: missing product_name.`);
  check(typeof d?.shop === 'string' && d.shop.trim() !== '',
    `ideas[${i}]: missing shop (needed to find the product).`);
  check(typeof d?.title === 'string' && d.title.trim() !== '',
    `ideas[${i}]: missing title.`);
  if (d?.status !== undefined) {
    check(IDEA_STATUSES.includes(d.status),
      `ideas[${i}]: status "${d.status}" must be one of: ${IDEA_STATUSES.join(', ')}.`);
  }
  if (!productKeys.has(`${d?.product_name ?? ''}|||${d?.shop ?? ''}`)) {
    errors.push(`ideas[${i}]: product "${d?.product_name}" / "${d?.shop}" is not in products.json — add the product first.`);
  }
});

const BRAND_LANES = ['sent', 'partnered', 'dream', 'worked', 'magazine'];
const brandNames = new Set();
brands.forEach((b, i) => {
  check(typeof b?.name === 'string' && b.name.trim() !== '',
    `brands[${i}]: missing name.`);
  check(typeof b?.lane === 'string' && BRAND_LANES.includes(b.lane),
    `brands[${i}] ("${b?.name}"): lane "${b?.lane}" must be one of: ${BRAND_LANES.join(', ')}.`);
  check(!brandNames.has(b?.name), `brands[${i}]: duplicate name "${b?.name}".`);
  brandNames.add(b?.name);
  if (b?.logo_data_uri !== undefined && b.logo_data_uri !== null) {
    check(typeof b.logo_data_uri === 'string' && b.logo_data_uri.startsWith('data:'),
      `brands[${i}] ("${b?.name}"): logo_data_uri must be a data URI.`);
  }
});
if (brands.length !== 151) {
  warnings.push(`brands.json has ${brands.length} brands (expected 151: 42 sent, 57 dream, 52 magazine).`);
}

warnings.forEach((w) => console.log(`WARNING: ${w}`));
if (errors.length > 0) {
  console.error('\nValidation failed — nothing was written. Fix these:');
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log('Validation passed.');
console.log(`  sections:      ${sections.length}`);
console.log(`  cards:         ${cards.length}`);
console.log(`  shoots:        ${shoots.length} (${frameCount} frames)`);
console.log(`  equipment:     ${equipment.length}`);
console.log(`  photos:        ${photos.length}`);
console.log(`  board covers:  ${illustrations.length}`);
console.log(`  products:      ${products.length}`);
console.log(`  ideas:         ${ideas.length}`);
console.log(`  brands:        ${brands.length}`);

if (DRY_RUN) {
  console.log('\n--dry-run: counts above are all that was checked. Nothing was written.');
  process.exit(0);
}

// --- Supabase client (service-role key: full access, keep it private) -----

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  fail('Missing SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY environment variables.\n'
    + 'Run it like this (replace the placeholders):\n'
    + '  SUPABASE_URL=YOUR_SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY node migrate.mjs');
}

let createClient;
try {
  ({ createClient } = await import('@supabase/supabase-js'));
} catch {
  fail('Could not load @supabase/supabase-js. Run this first, inside the supabase/ folder:\n'
    + '  npm init -y\n  npm install @supabase/supabase-js');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function upsertBatch(table, rows, onConflict) {
  let count = 0;
  for (const batch of chunk(rows, BATCH_SIZE)) {
    const { error } = await supabase.from(table).upsert(batch, { onConflict });
    if (error) fail(`Upsert into ${table} failed: ${error.message}`);
    count += batch.length;
  }
  return count;
}

const summary = {};

// 1. Sections (upsert by unique name) ---------------------------------------
console.log('\nLoading sections …');
const { data: sectionRows, error: sectionError } = await supabase
  .from('sections')
  .upsert(
    sections.map((s) => ({
      name: s.name,
      label: s.label ?? s.name,
      cover_url: s.cover_url ?? null,
      cover_position: s.cover_position ?? 'center',
      sort_order: s.sort_order ?? 0,
    })),
    { onConflict: 'name' },
  )
  .select('id, name');
if (sectionError) fail(`Sections upsert failed: ${sectionError.message}`);
const sectionIdByName = new Map((sectionRows ?? []).map((s) => [s.name, s.id]));
summary.sections = sectionRows?.length ?? 0;
console.log(`  sections upserted: ${summary.sections}`);

// 2. Cards (resolve section name -> section_id, upsert by section+image) ---
console.log('Loading cards …');
const cardRows = cards.map((c, i) => ({
  section_id: sectionIdByName.get(c.section),
  image_url: c.image_url,
  title: c.title ?? '',
  status: c.status ?? 'idea',
  vibe: c.vibe ?? 'Unsorted',
  priority: c.priority ?? null,
  intended_use: c.intended_use ?? null,
  notes: c.notes ?? null,
  pin_url: c.pin_url ?? null,
  outfit: c.outfit ?? null,
  hair: c.hair ?? null,
  face: c.face ?? null,
  nails: c.nails ?? null,
  pose: c.pose ?? null,
  set: c.set ?? null,
  props: c.props ?? null,
  sort_order: c.sort_order ?? i,
}));
summary.cards = await upsertBatch('cards', cardRows, 'section_id,image_key');
console.log(`  cards upserted: ${summary.cards}`);

// 3. Shoots + shoot_frames ---------------------------------------------------
console.log('Loading shoots + frames …');
summary.shoots = 0;
summary.frames = 0;
for (const shoot of shoots) {
  // Reuse the existing shoot if one with this title + headshots flag is
  // already there (titles are not unique in the schema, so no upsert).
  const { data: existing } = await supabase
    .from('shoots')
    .select('id')
    .eq('title', shoot.title)
    .eq('is_headshots', shoot.is_headshots ?? false)
    .limit(1)
    .maybeSingle();

  let shootId = existing?.id;
  if (!shootId) {
    const { data, error } = await supabase
      .from('shoots')
      .insert({
        title: shoot.title,
        shoot_date: shoot.shoot_date ?? null,
        call_time: shoot.call_time ?? null,
        location: shoot.location ?? null,
        status: shoot.status ?? 'planned',
        arc: shoot.arc ?? null,
        notes: shoot.notes ?? null,
        team_notes: shoot.team_notes ?? null,
        is_headshots: shoot.is_headshots ?? false,
        details: shoot.details ?? {},
      })
      .select('id')
      .single();
    if (error) fail(`Shoot "${shoot.title}" insert failed: ${error.message}`);
    shootId = data.id;
  }
  summary.shoots += 1;

  const frameRows = (shoot.frames ?? []).map((f, i) => ({
    shoot_id: shootId,
    look_name: f.look_name,
    look_order: f.look_order ?? i + 1,
    notes: f.notes ?? null,
    shot: f.shot ?? false,
    posted: f.posted ?? false,
    checklist: f.checklist ?? [],
  }));
  summary.frames += await upsertBatch('shoot_frames', frameRows, 'shoot_id,look_name');
}
console.log(`  shoots: ${summary.shoots}, frames: ${summary.frames}`);

// 4. Equipment (embed the product photo data URI from photos.json) ----------
console.log('Loading equipment …');
const equipmentRows = equipment.map((e, i) => ({
  dept: e.dept,
  name: e.name,
  qty: e.qty ?? null,
  details: e.details ?? null,
  status: e.status ?? null,
  owner: e.owner ?? null,
  notes: e.notes ?? null,
  photo_key: e.photo_key ?? null,
  photo_data_uri: e.photo_key ? (photoByKey.get(e.photo_key) ?? null) : null,
  sort_order: e.sort_order ?? i,
}));
summary.equipment = await upsertBatch('equipment', equipmentRows, 'dept,name');
console.log(`  equipment upserted: ${summary.equipment}`);

// 5. Board covers (illustrations, one row per department) --------------------
console.log('Loading board covers …');
const coverRows = illustrations.map((b) => ({
  dept: b.dept,
  cover_data_uri: b.cover_data_uri ?? b.cover ?? null,
  banner_data_uri: b.banner_data_uri ?? b.banner ?? null,
}));
summary.board_covers = await upsertBatch('board_covers', coverRows, 'dept');
console.log(`  board covers upserted: ${summary.board_covers}`);

// 6. Products (TikTok Shop products for the Partnerships tab) ---------------
console.log('Loading products …');
const productRows = products.map((p, i) => ({
  name: p.name,
  shop: p.shop,
  price: p.price ?? null,
  image_data_uri: p.image_data_uri ?? null,
  have_it: p.have_it ?? false,
  filmed_it: p.filmed_it ?? false,
  incoming: p.incoming ?? false,
  post_by: p.post_by ?? null,
  notes: p.notes ?? null,
  sort_order: p.sort_order ?? i,
}));
const { data: productIdRows, error: productError } = await supabase
  .from('products')
  .upsert(productRows, { onConflict: 'name,shop' })
  .select('id, name, shop');
if (productError) fail(`Products upsert failed: ${productError.message}`);
summary.products = productIdRows?.length ?? 0;
console.log(`  products upserted: ${summary.products}`);
const productIdByKey = new Map((productIdRows ?? []).map((r) => [`${r.name}|||${r.shop}`, r.id]));

// 7. Ideas (Idea Bank — resolve product by name + shop) ----------------------
console.log('Loading ideas …');
const ideaRows = ideas.map((d, i) => ({
  product_id: productIdByKey.get(`${d.product_name}|||${d.shop}`),
  title: d.title,
  body: d.body ?? null,
  status: d.status ?? 'idea',
  voice_note_url: d.voice_note_url ?? null,
  sort_order: d.sort_order ?? i,
}));
summary.ideas = await upsertBatch('ideas', ideaRows, 'product_id,title');
console.log(`  ideas upserted: ${summary.ideas}`);

// 8. Brands (Brand Board — one row per brand name) --------------------------
console.log('Loading brands …');
const brandRows = brands.map((b, i) => ({
  name: b.name,
  logo_data_uri: b.logo_data_uri ?? null,
  lane: b.lane,
  notes: b.notes ?? null,
  sort_order: b.sort_order ?? i,
}));
summary.brands = await upsertBatch('brands', brandRows, 'name');
console.log(`  brands upserted: ${summary.brands}`);

// --- summary ----------------------------------------------------------------

console.log('\nDone. Summary:');
console.log(`  sections:      ${summary.sections}`);
console.log(`  cards:         ${summary.cards}`);
console.log(`  shoots:        ${summary.shoots}`);
console.log(`  shoot frames:  ${summary.frames}`);
console.log(`  equipment:     ${summary.equipment}`);
console.log(`  board covers:  ${summary.board_covers}`);
console.log(`  products:      ${summary.products}`);
console.log(`  ideas:         ${summary.ideas}`);
console.log(`  brands:        ${summary.brands}`);
console.log(`  total cards in book (concepts + Headshots looks): ${summary.cards + summary.frames}`);
