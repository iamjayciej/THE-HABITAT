# THE HABITAT — illustrated life environments
Approved design direction (2026-12-15): an original interactive world, inspired by the spatial navigation of life simulation, anatomical exploration, fitness tracking and connected health records. Ivory parchment, antique gold linework, forest green, editorial typography, botanical illustrations. Avoid stacked administrative boxes.
## Implementation contract
- Artwork has no embedded text. Controls are real accessible HTML, placed over calibrated image coordinates, with keyboard focus and reduced-motion support.
- Keep existing authentication, role checks, records and private-space RLS. Artwork contains no personal data.
- Each environment has a distinct composition. Home: estate and pathways. Residence: dollhouse. Health: anatomical explorer. Family: interactive heirloom tree. Talent: editorial dossier. Discovery: connected paths. Pulse: living waveform.
- Home routes to existing workspaces via actual department navigation; Residence opens its own overview before entering rooms. Other departments retain their existing working views until individually redesigned.
- Use compressed WebP assets, load secondary art lazily, preserve original approved visual references separately, test touch, keyboard and small screens. Never fake metrics or imply undisclosed automation.
- Design source: approved concept boards generated December 15 and dedicated original estate/dollhouse illustrations. Treat these as the visual standard, not a requirement for pixel-identical UI at every viewport.

## Additional approved concept anchors
JAYCIE also approved the Home Management and Settings concepts: use an original interactive household floorplan with room-level actions and maintenance timelines; create a visual privacy/access control center showing private and shared space boundaries without changing authorization or exposing sensitive records. These screens are approved design references, not implemented changes.

## Immersion and framing
JAYCIE's direct feedback: artwork must feel like part of the application, not a picture placed on a page. Use a petite shared masthead, artwork blending into the surrounding canvas without rectangular frames, viewport-aware composition and functional scene controls. Future original illustrations should be designed with open/soft boundaries and no UI baked in. Prioritize an actual navigable environment over oversized images or decorative stacked components.

- Home and Residence should occupy the entire viewport on arrival. Avoid redundant Home titles: the compact THE HABITAT wordmark is sufficient. Overlay navigation on the world rather than placing it in a centered page-width frame; retain all interactive regions across aspect ratios.

- Use independent portrait and landscape illustrations where needed rather than stretching or cropping the main subject. Match the approved reference's complete composition, open callout labels with leader lines and anchored navigation. Keep one visible Home title; controls remain actual accessible buttons.

## Pulse — approved companion
Original warm gold firefly, translucent wings, little smile and breathing glow. Adaptive personality and attention; contextual conversational approach, speech bubbles, soft chime, natural rest; follows between departments and moves independently. User-approved future autonomy: notices upcoming appointments/deadlines, unfinished routines/tasks, suggests next steps, surfaces related records, prepares drafts/checklists/plans, quietly prioritizes activity, learns reminder timing and offers contextual help. Initial implementation uses existing authenticated reminder inbox, not an independent AI agent. No unauthorized cross-space access.

## Universal typography color
JAYCIE specified black text universally on the ivory interface. Force the light appearance regardless of device dark mode, use #000 for headings, body copy, captions, labels and controls, and retain gold for borders and decorative accents. Text-bearing dark surfaces should use ivory or a readable light semantic tint rather than reversing text to ivory. Do not recolor imagery or the original Pulse character artwork.

- Pulse sits in the lower-left viewport safe area (user's display has damage on the right). Keep his badge above him and anchor the speech bubble on the same side. The illustrated Home and Residence remain single-viewport scenes without document scrolling; other departments retain normal vertical scrolling.

- Shared visual foundation: use the Home's warm ivory family for the entire application canvas, page backgrounds, native app chrome and image viewer. Modal backdrops are translucent ivory; retain original artwork, photographic content, status distinctions, layout, navigation and gold accents. Navigation redesign is a separate discussion; do not change routes without agreement.

- Universal text means visually opaque black: native WebKit input text, placeholders, disabled control text and inactive mode labels must also remain black. Keep backgrounds, artwork and navigation entirely independent of text-color fixes.

- First approved environmental motion experiment: the Home fountain only. Animate flowing water, small splashes and ripples aligned to the existing portrait and landscape artwork; preserve original illustration, labels, navigation and Pulse. Respect reduced motion. No ambient audio or other scenery changes in this step.

## Navigation foundation — approved December 15
Global Home always returns to estate; a separate department overview control returns to the current department entrance. Enter Home buildings directly, avoid interim dropdowns. Existing Creative Studio entry is Shoot Book; Talent & Representation entry is Credentials; Discovery enters Opportunity Desk temporarily until its visual pathways overview is designed; Residence opens dollhouse. Local plain-text workspace navigation for Creative, Talent and Discovery; Residence child screens return directly to dollhouse. Current bottom rail replicated to ordinary screens for continuity; Explore, Care and Records destinations will be settled separately before changing the rail. Preserve existing authorized routes, history, unsaved draft safeguards and refresh behavior.

## Guiding principle — autonomy and the life of ease
**Your life belongs to you. Sharing parts of it is a choice, not an obligation.**

The Habitat is personal life infrastructure, designed to make participation in life easier rather than become another obligation to maintain. Support creative independence, wellbeing, learning, relationships, household life, heritage, recreation and long-term freedom without reducing them to productivity metrics. Design for clarity, low friction, meaningful automation and room for rest and joy. Preserve the distinction between personal and intentionally shared spaces; make access boundaries visible, understandable, and user-controlled. Shared use must not imply access to private work or records. Pulse assists without overriding personal agency. Apply these principles to future designs; they do not by themselves change existing permissions.

## Navigation design session — mockup review and next decisions

The three four-screen concept boards are the reference for navigation, not merely aesthetics. They show Home selected at the estate, Explore selected inside most interactive workspaces, Records selected in Family History, and Overview on the dollhouse. The agreed correction is a universal **Home** control that always returns to the estate, rather than relabeling it Overview in different contexts. Department overview/back links are separate, consistent, and explicit. Users should be able to enter a building with one tap, return to its entrance with one tap, or return to Home with one tap. Do not introduce mandatory intermediate menus. Preserve browser back/forward, current route on refresh, accessibility, and existing draft protection. The hamburger menu is an optional shortcut, not the primary experience.

### Proposed global destinations (not yet finalized or implemented)
- **Home:** illustrated estate and four directly accessible buildings.
- **Explore:** visual exploration of the Habitat's interconnected spaces. Candidate concepts: The Pathways (illustrated Louisiana grounds with direct destinations), The Grounds (expanded estate), and The Living Network (relationships among existing areas). The current leading proposal is to combine The Pathways and Living Network, without duplicating Home. Exact landing behavior and content remain open for review.
- **Care:** actionable view of existing care-related information: healthcare team, appointments, rituals, fitness and recovery, household maintenance and personal care. Do not create duplicate data sources.
- **Records:** permission-aware access to existing health and family history, credentials, Media Archive, personal documents and historical activity. Do not copy private records into a shared view or change authorization.
- Settings remains accessible through the top menu; Pulse remains a living companion rather than a navigation tab. Current Home/Explore/Residence/Settings rail is an interim implementation. Change it only after the destination behavior is agreed.

### Department experience reference
- Creative Studio: editorial entrance, direct plain-text tabs for Shoot Book, Idea Bank, Music, Productions (including Call Sheets), and Equipment. Existing Shoot Book is the initial entry.
- Talent & Representation: living portfolio; Credentials (including consolidated dossier information), Media Archive, Brand Board, Partnerships. No duplicate Dossier workspace. Existing Credentials is the initial entry.
- Discovery: dedicated illustrated illuminated pathways to Opportunity Desk and Resource Directory; Opportunity Desk is the temporary direct entry until this overview is designed.
- The Residence: spatial dollhouse with direct room entry, separate return to dollhouse; rooms are Health & Wellness, Family History, Kitchen & Recipes, Home Management, Personal Care & Routines.
- Health & Wellness: interactive body explorer; front/back, surface, muscles, bones and organs; contextual body/anatomy, movement, cycle, mind, nutrition, observations and accessible history; connect existing records rather than duplicating them. Healthcare team and appointment organization are priorities.
- Family History: heirloom tree and chronology (origins, heritage, generations, archive), interactive artifacts and records.
- Kitchen & Recipes / Bayou Blend: living cookbook with Pantry, Recipes, Shopping and Restock; refine its aesthetic separately, as the concept is not fully locked.
- Home Management: room-level floorplan, shared tasks and maintenance timeline.
- Personal Care & Routines: cyclical rituals, morning, evening and weekly views, not stacked administrative cards.
- Pulse: original animated golden firefly follows across environments, left safe area, real notification badge, contextual bubble and chime; expanded proactive abilities are planned and must be consent-aware.
- Settings: visual privacy/access control center; control, privacy, access, notifications, Live/Build and account. Private and shared areas clearly distinguished, with existing server-side access controls enforced.

### Living world and implementation rhythm
User wants real local time and weather reflected in the environment. That is a future feature requiring a reliable, permission-appropriate source and graceful fallback; do not fabricate weather or pretend current conditions are live. The fountain motion and Pulse character are the first motion experiments; other scenery motion is deferred. Keep motion lightweight, accessible and independently testable. Use the established cycle: design a small decision here, implement the agreed portion, commit, verify, document, then move to the next decision. Avoid changing visuals or functionality outside the approved scope. Prioritize navigation before full department restyling. Use the original approved three design boards as references; universal ivory surfaces and solid black text supersede any older mockup dark/reversed-text palette.

### Approved navigation direction (2026-12-15)
Atlas is the estate Home. Explore is The Pathways: Orbit (default, activity over time) plus Network (optional, meaningful links). Preserve all original department mockups; do not introduce duplicate departments or storage. Care and Records are shortcuts to existing authorized spaces; Settings stays in the header menu. The first Orbit rollout uses personal Pulse activity and the first Network rollout is limited to real Pulse category groupings; broader connected records and the exact scenic Pathways art are planned. Navigation first, living-environment motion second, department makeovers third, intelligent automation fourth, final refinement fifth. Privacy is enforced at every stage.

### Explore visual refinement
The original garden Pathways mockup remains the visual reference: one scene, two distinct activity perspectives, no fades. A dedicated gazebo/bayou landscape now supports the live Pulse-backed Orbit and initial Network, with luminous tracks and only visible category connections. Full cross-department intelligence, actual local time/weather and broader department makeovers are separate future phases.

### Current spatial navigation decision
Retire standalone Orbit and Network as distracting. Explore is the act of entering buildings and rooms, not a separate tab. Home is always global; department overview remains local. Body Explorer is the initial Health & Wellness room; the Health Binder is a distinct secondary view. Personal artwork stays in private storage; atlas illustrations are illustrative, not diagnostic.

### The Habitat as a living vision board
The architectural garden, canopy, formal planting, fountain and water, and connected buildings are intentional visual references for an aspirational personal sanctuary. Preserve the approved Home artwork and animated fountain. Use the existing Pulse creature to lead brief gold-trace camera transitions into actual rooms; avoid a separate Orbit/Network dashboard. Decorative beauty does not require a task or metric. No personal reference photography is published in the app repository.

### Wellness room navigation
Keep the avatar as the focus, with direct Care Team and Appointments access and an editorial Health Binder index. Use actual existing records, clear categories, and minimal visual chrome. Broad body-region associations may appear as explicitly related without implying a specific location. No duplicate health databases or decorative metrics.

### Pulse room and companion
Pulse stays full-size in the estate and dollhouse; inside rooms he occupies a reserved left navigation berth so content is unobstructed. His own room uses ivory, black text, gold accent lines and a warm creature-led header. Today shows actual attention and upcoming activity; ritual management, history and notification settings are separate destinations. Never delete reminder records merely to remove duplicate presentation.

### Care and Records
Care and Records are cross-department destinations, not new databases. Reuse the actual Residence wellness room and library art as integrated room scenery. Care surfaces recorded upcoming appointments and existing Pulse attention, then direct routes into the corresponding health subviews and rituals. Records is an editorial personal/career archive index linking to original binders. Use ivory/black/gold, fine dividers, no stacked cards. Keep one global Home and existing department overview routes.

### Calendar and ambient Pulse
Pulse owns the combined Calendar, with Personal and Team filtering. Productions displays Team Events on its existing calendar instead of a duplicate calendar system. Care, Home, and other contextual views are future connections; no automatic category inference or shared access by default. Native lock-screen and wearable Pulse concepts are future work. Keep the creature gentle and non-judgmental: suggest, celebrate, remind, rest; never manufacture tasks just because a free slot exists.


## Design standard — visual ease, not clerical work (approved December 16, 2026)

**The Habitat should make accessing information feel quick, easy and fun. A long list of things to scroll through feels intimidating, not helpful.**

This is a universal experience standard, not simply a Health & Wellness preference. It refines earlier language about avoiding stacked cards: JAYCIE enjoys cards. The problem is endless stacks of generic containers, walls of text and compulsory horizontal or vertical scrolling, not the card format itself.

- **Purposeful cards are encouraged.** Give cards a recognizable visual identity, a useful image, symbol, data visualization or clearly visible primary action when it helps. Cards should be invitations to interact, not merely decorative containers for text. A small collection, a focused detail card or a visual gallery can be preferable to a long list. Do not impose a single-card pattern on every department; choose the appropriate information density for the task.
- **Orientation before information.** Let the user see where they are, what is relevant and what they can do at a glance. Present the useful overview first, then reveal the associated records on demand. Use recognizable visuals, diagrams, meaningful progress indicators, spatial destinations and grouped content instead of repeating headings and rows.
- **Interaction over walls of text.** Turn large information sets into navigable, focused experiences: select a region, division, date, topic, image or record to reveal its details. Keep detail available and accessible, never discard it merely to simplify a screen. Avoid nested boxes, needless taps or hiding important actions behind menus.
- **Scroll is optional, not a discovery requirement.** Fit primary navigation and filters within the phone viewport; no mandatory sideways scrolling to find destinations or controls. Keep initial screens compact and progressively reveal collections, with actual item counts, accessible previous/next or relevant filtering when needed. Preserve normal scrolling when reading genuinely long notes or detailed records, and honor larger accessibility text.
- **Fun and visual stimulation have functional value.** Use subtle gold highlights, responsive feedback, meaningful imagery and lightweight animation to make interactions feel alive. Prioritize the approved estate, dollhouse, avatar and Pulse assets over filler imagery. Preserve reduced-motion behavior, legibility, responsive layout, data accuracy, privacy and accessibility. Avoid decorative gamification of healthcare, invented progress or unnecessary downloads.
- **Design for a life of ease.** The interface should invite exploration, reduce friction and support autonomy. Do not make the user maintain an administrative dashboard in order to live their life.

### Health & Wellness — current implementation and priority

Health & Wellness is the first department to bring to functional and visual completion before further department makeovers. The current implementation establishes the following patterns, subject to real-device visual refinement:

- Body Explorer: anatomy illustration remains clean by default. Tap the body or select Show regions to reveal interactive surface markers; selecting a region hides markers and opens contextual details. Mobile detail replaces the body view in place, with an explicit return to body. Desktop retains the side detail panel. Keep the approved anatomy imagery and private access boundaries.
- Care Team: visual care-division map and actual role-confirmation progress; division and status selection; focused provider-role cards rather than displaying the entire roster. Preserve all roles and record controls. Prospective provider evaluation is not equivalent to confirmed provider selection.
- Appointments: date-led focused cards, selectable visit views, direct consultation brief and optional private post-visit evaluation. Consultation topics are navigable one at a time, with original notes preserved. Keep appointment eligibility, PCP designation and the user's care decision distinct; do not make an automatic medical or provider decision.
- Health Binder: compact, selectable category cards with meaningful symbols and real record counts. Keep the underlying authorized record views intact.
- The last mobile refinement fits workspace navigation and filters to the viewport, uses small page sizes for collections, and keeps the warm ivory, black text, gold accents and existing original artwork. Physical iPhone visual testing and the live visit-review save flow remain to be verified.

### Review standard for future development
Before calling a screen complete, check whether its key task can be accomplished without unnecessary scrolling, whether the primary destinations are obvious, whether cards/visuals carry useful information, whether interaction actually improves discovery, and whether the experience feels inviting rather than clerical. Confirm on mobile and desktop, preserve existing data and permissions, and commit and document changes in substantial, resource-conscious batches. Do not move on to the next department merely because the previous one has an attractive mockup.

### Body Explorer — interactive anatomical atlas (December 16, 2026)
JAYCIE's original mockup establishes the goal: see the person and internal anatomy, zoom into a specific region, learn what it is, record observations, and revisit history. The artwork is the main interface, not an illustration beside a medical dashboard. Keep the existing private surface, muscle, bone and organ layers; reveal regions only on interaction, use a focused zoom and short educational card, and keep observation and history accessible without dumping every record onto the canvas. Mobile must retain a recognizable visual when a region is selected. General educational content is separate from personal observations and diagnosis, with trustworthy reference links. The current interactive layer switch and approximate regional zoom are implemented; a seamless transparent, registered overlay matching the original mockup is the next visual asset refinement, not yet implemented. Never imply the illustration represents a clinical scan or exact personalized anatomy.

### Scrollless workspaces — JAYCIE's preference (December 16, 2026)
The primary interactive workspace should feel like a complete, framed scene rather than a web page to scroll. Where the task permits, fit the primary visual, navigation, context and main actions into one viewport on mobile as well as desktop. Use side-by-side visual/contextual panels, selectable views, and paginated details to keep everything reachable without mandatory scrolling. Do not shrink readable text or clip important content for the sake of a rigid height; long documents, forms, larger accessibility text, and very short screens may scroll when needed. The Body Explorer is the first implementation of this standard: the avatar and region card coexist, and its focused history displays one observation at a time. The original avatar asset is replaceable; preserve the learning, observation and privacy architecture independently of image choices.
- A local feathered surface/muscle or surface/bone reveal is now available for selected, calibrated front/back landmarks. Full separate plates and the combined side illustration remain available. Treat the reveal as illustrative, not clinically registered; an improved consistently posed layered avatar may replace the assets later. True organ-overlay registration is not yet implemented.

### Body Explorer — organ study and observation context (December 16, 2026)
The atlas now includes an individual organ study pager with concise sourced learning cards. Front abdominal and pelvic studies use the already private digestive/reproductive illustration inspected in the original Symptom Explorer, calibrated as a small, feathered illustrative reveal or as an anatomy-only crop. Heart and lung cards use the available regional anatomy view without claiming individually registered overlays. Notes opened from an organ card may carry an optional editable anatomical-structure label within the existing private record; this describes the study context, not a diagnosis. The region history remains intact and displays these labels where present. The primary atlas is designed to remain in a single viewport; visual inspection on JAYCIE's iPhone remains necessary, with accessible overflow allowed for exceptional content. No exact personalized clinical registration is implied.

## Color law (Jaycie, 2026-12-16)
No dark backgrounds anywhere in THE HABITAT: no dark buttons, no dark navigation, no dark pages. Everything matches the Home page color story: ivory cream surfaces, black text, antique gold borders. Active/selected states stay ivory with a stronger gold border, never a dark fill. No pill buttons; controls use soft rectangular corners. Circular controls are only for true medallions/companion/edit badges.

## Living World architecture — Zahra handoff 2026-12-16
Locked/recovered: Pulse groundskeeper, five contextual modes (Groundskeeper, Personal Care, Nourishment, Residence, Creative Companion, Recovery; Concierge proposed), autonomy boundaries, golden pathways as connective tissue, Pulse intelligence traveling through it, rooms where life happens, real weather/time, Sims agency, privacy architecture, cohesive elevated scroll-less law.
Proposed elaborations, not individually approved: animation vocabulary, sample dialogue, weather treatments, room anchors, sound, implementation phases A-E.
Acceptance: enter estate and intuitively know where she is, where she can go, what she can do without managing interface. Pulse present not demanding. Weather authentic not distracting. Rooms distinct not disconnected.

## Control law (JAYCIE, 2026-12-18)
Text navigation is borderless and unboxed. Selected flat tabs may use one bottom indicator only. Outlined actions use one intentional perimeter, never an additional underline or internal decorative divider. Preserve keyboard focus, accessible hit targets, and existing medallions, artwork and companion controls. No stacked pills. Apply this rule to future rooms and controls.

## Navigation hierarchy
Show one immediate parent return at each depth. Named parent links supersede generic Back when both lead to the same destination. Nested room returns take precedence over department exits; Home and menu remain available. Preserve distinct overlay exits and draft protection. Empty-state messages belong only to genuinely empty collections, not populated rooms.

## Universal design consolidation — 2026-12-18
Shared runtime contract: `habitat-app/app/design-system.css` loaded after room styles. Cormorant Garamond display, Jost body, black text, existing ivory palette, antique gold, shared type scale and spacing tokens. Use these variables in new components; room-specific CSS owns spatial composition only. Preserve art, access, routes and data. Navigation text controls use no perimeter; action controls use one perimeter. No nested administrative boxes. Before accepting new work, check portrait/landscape, headings, controls, overlays, focus and overflow. Initial foundation is implemented; legacy CSS migration and authenticated visual audit remain outstanding. No database changes.
