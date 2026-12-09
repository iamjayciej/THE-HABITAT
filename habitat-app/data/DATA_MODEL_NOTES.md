# DATA MODEL NOTES — Shoot Book extraction (2026-12-08)

Source: `the-shoot-book-github.html` (frozen GitHub Pages export, 3,359,700 bytes,
SHA-256 `2a1e593b8871a182c71f7ac9eb9a3b318793615eec2f79dfc93c5de99e312aa0`).
Extracted read-only; the source file was not modified and the live repo was not touched.

## What this export contains

- **6 sections, 1,123 concept cards** — Concepts 354, Poses 109, Atmosphere 77,
  Face 22, Hair 106, Style 455. Every card is an image URL only (or, see gaps, one
  embedded data URI). Cards are in section order, `sort_order` is the index inside
  the section.
- **Section covers** — one cover URL per section, each cover is also a card inside
  its own section. `cover_position` is set only for Hair (`50% 12%`); all others
  are null in the export.
- **Equipment — 27 items** across 6 departments (Camera + Video 3, Lighting + FX 11,
  Audio + Recording 6, Set + Backdrops 2, Grip + Support 3, Devices + Editing 2).
  Fields present: dept, name, qty, details, status, owner, notes, photo.
  Only 5 items have a photo; the other 22 have `photo_key: null` and the book
  falls back to the department's banner drawing for them.
- **PHOTOS — 5 WebP data URIs**, keyed by original filename, all byte-identical
  to the source (verified verbatim against the HTML):
  - `1796742872589-1wwf2ian.png` — 108,491 chars (GoPro Black)
  - `1796741412973-03c7uovz.png` — 186,091 chars (XTRA MUSE camera)
  - `1796741670050-trivmjfu.jpg` — 83,375 chars (Projection spotlight)
  - `1796741578338-xf0ygy3l.jpg` — 90,471 chars (LED panel lights)
  - `1796741286290-35qs1ljj.jpg` — 14,099 chars (White backdrop)
- **ILLUS — 6 departments × [cover, banner] = 12 WebP data URIs.** These are the
  ink-illustration drawings used as board covers / item fallbacks, not product photos.
- **Headshots call sheet** — the only call sheet in the export. Masthead `JAYCIE J`,
  headline `New headshots. JAYCIE J now, not a throwback.` (with "now" emphasised),
  sub `Call sheet · Headshots · Planning · No date set yet`, 4 quick specs, 3 looks
  (Neutral / Glam / Smile) with notes, 6-item "take" list, numbered sections
  01 Camera (5 items), 02 Light (4), 03 Backdrop (2), 04 Shot list (rendered from
  the looks + take), 05 Edit (1 item + preset: Brightness ↑ a little, Warmth ↑ a
  little, Contrast ↓ a little, Sharpness ↑ a little), 06 Test shot (callout:
  `Take a test shot first, then fix in this order: Light → Pose → Outfit.`).
  Footline `Headshots · JAYCIE J`. The shoot has **no date**; it sits in the
  "Not on the calendar yet — no date set" tray. The calendar has no dated shoots.
- **Book chrome** — headline `Stop scrolling. / Start shooting.`, stat boxes
  Looks ready to shoot 3 / Looks shot 0 / Posted 0. The 3 ready looks are the
  Headshots looks, which is why `total_with_headshots` in meta.json is 1,126.
- **Detail field labels** (from `DETAIL_FIELDS`, no values stored in the export):
  What it is for, Vibe, Outfit / look, Pose, Hair, Face / makeup, Nails,
  Set / atmosphere, Props, Notes.
- **Equipment tab sub-line** (rendered per board in the export):
  `{n} items · drawings show the type; a photo on an item is that item itself`,
  plus the link `Open the original inventory sheet` to the Google Sheet
  `https://docs.google.com/spreadsheets/d/14ekIrvauQOyCsxYnSBjefd-eA2Xn2UrhVX9YKPdMXLQ/edit?usp=drivesdk`
  (not extracted into a JSON file; recorded here only).

## What lives ONLY in the live Muse storyboard database (absent here)

- **Card titles** — the export has no per-card title at all. Cards are bare URLs.
- **Status (idea / shot / posted)** — the export has no per-card status; the only
  status-like data is the hardcoded stat boxes (3 ready / 0 shot / 0 posted).
- **Vibe groups** — no grouping/labels beyond the 6 section names.
- **Per-field notes / photos** — `DETAIL_FIELDS` are labels only; every card's
  detail sheet is blank in this export. No per-card notes, no per-card extra photos.
- **Pin URLs** — cards carry only the `i.pinimg.com/736x/...` image URL; the
  original Pinterest pin/board URLs are not in the export.
- **Shoot dates** — no dated shoots; Headshots is undated and in the tray.
- **Anything else** (e.g. per-card ordering beyond array order, cover choices beyond
  the six cover URLs) is not in this file.

The new schema must support all of the above as fillable fields (title, status,
vibe group, the 10 detail fields, per-card photos, pin URL) so Jaycie can fill
them in; this export seeds them as empty/absent.

## Gaps found in this export (migrated exactly, not fixed)

1. **Duplicate image URLs across sections (2).** Kept as-is — no card was dropped.
   - `https://i.pinimg.com/736x/d5/79/5a/d5795abf63269c7666d90127308ead0e.jpg`
     appears at Concepts #168 and Poses #108.
   - `https://i.pinimg.com/736x/3f/53/9e/3f539e142a1d8159ae486bb0c5f67d44.jpg`
     appears at Poses #81 and Hair #105.
   Unique URLs: 1,121 of 1,123 cards. Jaycie's Dec 8 rule was "if duplicates are
   found anywhere, include only one copy" — the new app should decide whether to
   de-duplicate on import or keep both placements.
2. **Atmosphere card #76 (sort_order 76, the last Atmosphere card) is not a
   Pinterest URL.** Its `image_url` is an embedded `data:image/jpeg;base64,...`
   data URI (120,967 chars), migrated byte-identical. It has no pin URL and no
   `i.pinimg.com` address; it will need a real image URL or a re-upload if the
   new app expects hosted URLs.
3. **No framing or lighting diagrams.** The task brief mentioned diagram labels,
   but this export contains no diagram elements or labels at all — framing and
   lighting guidance exists only as checklist text in Headshots sections 01
   (framing: "Frame from mid-chest up with a little space above her head") and 02
   (light positions). `diagrams.framing` and `diagrams.lighting` are therefore
   empty arrays in headshots.json; do not treat that as missing data to invent.
4. **22 of 27 equipment items have no photo** (`photo_key: null`). Their details /
   status / owner / notes are present, but there is no product photo to show.
5. **Equipment `qty` is free text** — values include numbers (`1`), `TBD`, and
   `Multiple`. Do not coerce to integer.
6. **Counts differ from the live book's 1,126-card total in memory.** This frozen
   export has 1,123 concept cards (Concepts 354 here). `total_with_headshots`
   (1,123 + 3 Headshots looks) = 1,126, which matches the live book's headline
   number only by coincidence of the same 3 looks — do not use 1,126 as the card
   count. Card count is 1,123.
