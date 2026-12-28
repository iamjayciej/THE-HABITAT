# THE HABITAT — Development continuity

Updated 2026-12-14. Read this file before beginning any new development session. Update it after each verified change. This is a public-safe engineering handoff; never include personal records, private plans, credentials, or sensitive data here.

## Current phase: refinement, not reconstruction
- Existing migration and consolidation are accepted as complete; no specific missing migrated record has been identified. Do not repeat either without evidence of a defect.
- Preserve the current menu, hierarchy, working editing controls, and existing data. Shoot Book, Credentials and Brand Board are not current redesign priorities.
- Live application: `habitat-app/app/index.html`, `app.js`, `style.css`. Root index is legacy. Use GitHub and Supabase, not Netlify. Do not change repository visibility without approval.
- Original HTML prototypes and recordings are references to elevate, not templates to reproduce literally.

## Immediate priorities
1. Music: rethink the artist experience; image-led profile, discography, screen credits and career material, with artwork and platform logos. Avoid dense text and pill tabs. Confirm exact section architecture against existing data and reference designs.
2. Press and Media Archive: editorial layouts, publication identities, imagery and clear hierarchy.
3. Partnerships: accurate brand logos, product images and links; preserve existing organization.
4. Global UX: replace remaining pill navigation with professional alternatives; replace ubiquitous overflow editing with the approved Live/Build interaction model; preserve the approved menu; improve navigation, responsive behavior, load speed and storage efficiency.

## Later phases
- Expand Discovery and Residence only after refinement. Keep historical records separate from active tracking; privacy is owner-controlled, household and cookbook sharing explicit.
- Integrations: Google Calendar synchronization; Pinterest approval pending. Do not claim either is connected until verified.
- Home and coordination layer: Mission Board, Orbit, Needs, Network and other previously discussed coordination concepts; incorporate existing automation workflows and relevant Notion functionality without duplicating systems. Exact specifications should be recovered from prior design sources before implementation.
- **Future feature research: Vision Engine (2026-12-19; exploratory, not implemented).** A dedicated interactive visual ambition map uses resident-defined visions as destinations and reveals actionable, adaptable pathways, prerequisites, resources, relationships, and verified opportunities. Cross-vision dependencies can show how one action advances several goals. Explore existing Atlas/Orbit/Network/Missions and Pulse/Discovery integration before introducing new entities. Preserve private dream records in protected storage; no personal ambitions in public source. Actualization mode and a freely imaginative mode remain proposed. Mobile-first, scrollless-first progressive disclosure, accessible touch targets, restrained animation and reduced-motion support; the existing color/control law remains in effect. Start with one validated pathway and user-approved actions; no automatic commitments, fabricated progress metrics, imposed age gates, or guarantee of outcomes. Conversation-only prototypes exist; no live data or implementation authorization.

## Security and verification
- Legacy source files remain in public repository; current application reads relevant records from Supabase. Historical exposure and account-level access tests remain outstanding. Do not upload sensitive records until access controls are verified. Do not delete source assets without confirming preservation.
- Keep sensitive information in protected storage, not source code or public documentation.
- Each change: inspect current implementation, make narrowly scoped changes, verify commit and deployment separately, document unresolved issues. Never report a visual or access test as passed unless actually performed.
- Do not reopen accepted decisions or announce work as completed when only planned. Update this handoff with commit references and current next action.

## Next action
Refine Live/Build controls and contextual toolbar, then establish the Free Will foundation. See the revised sequence below; retain editorial refinement as parallel work.

## 2026-12-14 refinement pass
- CSS commit `b1b2716196b519ba15a66cc8037afeda4cf77d1c`: transparent overflow ellipses with 44px touch targets; flat interactive filter controls. Department menu unchanged. Live visual verification pending.

## Live / Build Mode decision
Approved: Live is the default experience, including ordinary logging and workflow actions. Build exposes structural editing and customization. Mode is session-local, independent per user, and never changes permissions. Initial implementation hides existing quiet-edit menus and shared addAdminAction controls in Live, exposes them in Build with text Edit affordances, and resets on session change. Remaining direct edit controls and operational add-action classification require audit; no drag/drop or layout customization yet. JS syntax checked; live browser verification pending. JS commit `2370c86768f855dccb4e3eb1f0a05ae5e63b3d38`.

- Build Mode second pass: classify operational project creation, linking equipment, opportunity creation and navigation as Live actions; hide direct image fit, cover selection, identity editing and named structural action groups in Live. Existing Residence entry creation retained. JS syntax passed; authenticated visual and interaction testing still pending. Residence record reading currently opens its existing editor and needs a dedicated reader before full mode separation.

- Residence reader added in `cdb8f3df34dc8f6dc9562b7402889b7369363c86`: record titles open read-only notes/category and authenticated attachment downloads, with editing exposed in Build. Existing editor and record creation retained. No database or permission changes. JS syntax passed; browser and account-level tests pending.

- Overlay mode controls: collection and detail overlays now expose the same session mode switch, synchronized with the main header; editor overlay excluded to protect in-progress editing. JS syntax passed. Browser verification pending. Commit `e24d2cc5ec5d04e43d0b227949668117175319fd`.


## 2027 product doctrine — agreed direction, 2026-12-14
**Manual by choice. Automatic by design.** The Habitat is a living environment supporting life, not another dashboard requiring continuous administration. Preserve the existing departments and consolidated data. New cross-cutting capabilities should connect them rather than duplicate them. The priorities below supersede the earlier next-action ordering, not the outstanding editorial work.

### Operating model
- Live Mode: ordinary interaction, reading, logging, activity sessions and operational actions.
- Build Mode: Sims-inspired compact tool palette and contextual structural editing, organization, privacy and customization. Replace the oversized mode/edit controls; avoid ubiquitous ellipses. Layout editing and component catalog are proposed, not implemented.
- Free Will: user-facing name for authorized autonomous operation, not necessarily a separate navigation mode. Support manual, assisted and automatic behaviors, with configurable permissions, triggers, pause/override and activity history. Exact levels remain configurable design proposals.
- Needs: individualized measures and self-reported capacity; unknown data stays unknown. Never infer emotions from device or calendar data. Shared needs are separate from private individual needs.
- Rhythm & Rituals: flexible daily rhythms, protected personal time, intentional shared time, recurring rituals and activity logging. Avoid punitive streaks or rigid schedules.
- Aspirations & Skills: connect everyday practice to long-term development.
- Mission Board, Living Network, The J's and Story Progression: coordinate execution, relationships, shared life and longitudinal development. Integrate existing structures before creating new ones.

### Interaction and autonomy requirements
- Mobile and desktop delivery with per-person preferences, quiet hours and digest options. Investigate PWA manifest, service worker and Web Push; verify browser/OS support and permission flows. Notification actions may require opening a deep link on some platforms.
- Ritual notifications should support Doing it now (start/log session), Already done (complete), Remind me later (reschedule), Skip today (dismiss occurrence). Shared availability suggestions require voluntary responses.
- Support scheduled, conditional, event-driven, context-aware and sequential workflows. Authorized follow-up steps should continue without repeated prompts. Persist workflow state, retry safely, deduplicate deliveries, log outcomes and expose failures; never silently claim success.
- Proposed backend: Supabase-backed workflow state, scheduler/worker, event handling and push subscriptions, with server-side authorization and protected secrets. Evaluate feasibility and security before implementation. Realtime alone is not background execution.
- Calendar integration: individual and shared availability, optional busy-only disclosure, voluntary plan updates, protected time and shared coordination. No surveillance or enforcement of another person's leisure, sleep or behavior.
- Health/device integrations require separate consent and secure supported data paths; existing ChatGPT connections do not automatically expose data to the web app.
- Existing scheduled assistant workflows (Morning Studio, Opportunity Desk, Weekly Executive Board Meeting) should be incorporated where technically supported, without duplicating delivery or claiming integration before verification.

### Revised development sequence
1. Refine Live/Build visual controls and contextual toolbar; verify authenticated behavior.
2. Design and establish secure Free Will workflow foundation, including persistent execution and audit.
3. PWA and mobile/desktop notification delivery with response handling.
4. Calendar integration and shared availability.
5. Personalized Needs and capacity.
6. Rhythm and Rituals.
7. The J's shared coordination layer.
8. Interactive books and immersive experiences; continue editorial Music, Press/Media Archive and Partnerships refinement as parallel work where appropriate.
9. Connect existing assistants/workflows and relevant external integrations.
10. Story Progression.

All new capabilities above are design direction, not verified implementations. Exact UI, schemas, scheduling, permission defaults and integration contracts remain to be designed and tested. Keep private lifestyle, relationship and health details out of this public handoff. Existing migration, security caveats and outstanding verification remain in force.

### Compact mode controls — implementation pass
Replaced large mode buttons with synchronized Live/Build icon selector and large Edit labels with discreet pencil affordances. JS syntax passed. Commits `1f2c99a3b591185a35e40c1ed2fee01837831c21`, `5580bc8bc49f0ce6872c81495bd7bce0abd5afdf`, asset versions `build-53` / `build-87` in `b157446a7593e225359d9beb52823c074aa67f7e`. No database or permission changes. Authenticated visual testing and contextual toolbar remain outstanding; this is not yet full Build Mode customization.

- Contextual Build toolbar first pass: synchronized Select (browse) and Edit (reveal existing authorized editors) tools in main and overlay views. Select hides quiet-edit menus and build-only markers; existing direct structural controls still require audit. No new write paths or permissions. JS syntax passed. Commits `929c1fffe88baf37f1a16d1becb5f7927153d9b8`, `0f45264a91747996e09f434144cbbe5b645ebde7`, `59deee6ddc252731a94a65a92ca7b28c79e74f47` (assets build-54/build-88). Authenticated testing pending; Move, Style, Privacy and layout editing not implemented. Next: Free Will foundation design and security review.

### Free Will foundation — database phase 1
Applied Supabase migration `habitat_free_will_restricted_foundation`: isolated `habitat_engine` schema with workflows (disabled by default, ritual reminder only), runs (unique workflow/due time and composite owner FK), and activity history. RLS enabled on all three; verified anon/authenticated SELECT denied, authenticated INSERT denied, schema usage denied, all tables empty. No existing data or policies changed. No scheduler installed, no worker, no client API, no notification delivery or personal data access. Next: security walkthrough and controlled synthetic lifecycle tests, advisors review, scoped worker and owner API design before enabling any real workflow.

- Free Will due queue: applied `habitat_free_will_due_queue`. Restricted invoker function queues up to 50 enabled due workflows, locks rows with skip locked, deduplicates workflow/due time, logs queued event and clears consumed due timestamp atomically. Verified empty queue, denied anon/authenticated execution, rollback test with temporary synthetic workflow linked to an existing account (one queued run, second call zero, one activity event); all three tables remain empty. No scheduler activated, recurrence, delivery worker, retry or owner API yet. Next security/advisors review before scheduled activation.

- Security hardening: migration `habitat_restrict_legacy_function_access` revoked direct client execution of two trigger functions, removed anonymous access to role helpers, retained authenticated role checks and owner-scoped privacy RPCs, converted timestamp trigger to invoker. Verified grants; security advisor anonymous definer warnings 4 to 0, authenticated 6 to 4. Simulated authenticated role checks and privacy status query for both existing accounts passed; full browser and cross-account mutation/storage tests pending. Registration settings, leaked-password protection, repository exposure and scheduler activation remain pending. No account roles or existing data changed.

- Free Will heartbeat: applied `habitat_free_will_heartbeat`, installed pg_cron and registered active five-minute queue-only job `habitat-free-will-queue`. Verified job configuration; first scheduled execution must be checked in cron.job_run_details. Runs as postgres (least-privilege scheduler role still to evaluate), fixed SQL only; no enabled workflows, delivery or external access. Add bounded scheduler log retention before scaling. User confirmed saving available Auth settings; screenshots showed secure email/password changes and minimum length 12; Pro-only leaked-password protection deferred. Registration toggles not independently verified.

- Free Will worker: verified two successful automatic queue checks. Applied internal worker migration: restricted inbox with unique run reference, invoker process_due function, bounded batch, enabled check, atomic inbox creation and activity transitions. Synthetic rollback test verified queue-to-inbox success and no duplicates; no retained test data. Scheduler update requests queue then worker and seven-day pruning of its own cron logs; verify configuration and subsequent execution. Internal inbox only, no client API, push, recurrence, retries or external delivery. Scheduler remains privileged fixed SQL; least-privilege review pending.

- Free Will first personal interface: migration `habitat_free_will_owner_controls` adds daily local-time recurrence, title, response records, owner/member-checked authenticated RPCs for create/list/pause/respond; anonymous execution denied. Synthetic rollback test passed cross-owner read/pause/respond denial, queue-to-inbox and snooze. Frontend commits `19d7ea132063e929dbb0de3707dee88c0991a9ec`, `4f1e3ec147f34f0861a8a596c586083dddd6a501` add Free Will header entry and private form inbox, daily creation, pause and four response actions. JS syntax passed. Started records response only, not timed session; paused workflows cannot yet resume, inbox refresh on reopening/action, no push or background client refresh. Browser deployment and authenticated interaction pending. Public definer RPCs intentionally narrow, owner-checked, further advisors/least privilege review required. No personal workflow enabled by development. Work in batches, user tests at meaningful milestones.

- Ritual editing/resume: migration `habitat_free_will_edit_resume` adds owner/member-checked edit RPC with anonymous access revoked; preserves timezone and recalculates next due time. Client commits b2e8d18cee2138e55ab44a561b01a62e8b2d3e9a and 99f808f69a98476618379c6f1d8173b0c08b738f add edit/resume and cache refresh. JS syntax checked; interim native prompts, authenticated browser verification pending. Activity tracking, automatic refresh and preferences remain next.


## 2026-12-14 — Free Will coordinated batch (sessions, history, notification foundation)
- Applied Supabase migrations `habitat_free_will_sessions_preferences` and `habitat_free_will_push_storage`. Reproducible SQL and rollback tests are in `habitat-app/migrations/free_will_sessions_preferences.sql`, `free_will_push_storage.sql` and `free_will_synthetic_tests.sql`. Do not reapply existing migrations.
- Reused the existing inbox/run/workflow relationship: server-generated start/completion/abandon timestamps, one response per inbox occurrence, atomic owner-scoped finish, no invented duration for Already done or historical starts recorded before this batch. Legacy started responses can be resolved with unknown duration. Final elapsed seconds derive from server timestamps; active display is a client-clock estimate.
- Existing `free_will_list` and `free_will_respond` updated, with new `free_will_finish` and `free_will_preferences` RPCs. Active sessions and 50 most recent resolved events are private; pending inbox/active sessions capped at 100 each and workflows at 200. No unbounded client polling; panel refreshes every minute only while open/visible and not processing an action; active timer updates locally.
- Notification preference form persists instant/digest/off, IANA timezone, optional quiet hours, digest time and mobile/desktop category choices per account. Default external delivery is Off. These are stored preferences only; no external delivery behavior is active.
- PWA shell: manifest, scoped service worker (no fetch handler, no private cache), generic notification payload and authenticated Free Will deep link. No permission prompt or automatic subscription. Generic notification action opens the private inbox; actual background response actions are not implemented. The new provisional monogram is an app icon, not a brand redesign. Native installation and notification behavior on iOS and desktop remain unverified.
- Restricted server-side subscription and delivery-receipt tables installed, with composite owner constraint, unique subscription endpoint, unique per-subscription delivery key, RLS deny-by-default and no client grants. Hourly expiry/revocation cleanup job registered; synthetic prune test passed; first scheduled cleanup execution not yet independently observed. No actual subscriptions, delivery jobs, registration endpoint, VAPID secrets, server-side sender or digest/quiet-hour enforcement exist yet. No push was sent. Next implement consent-gated device registration and a server-only sender with provider endpoint validation, secure VAPID secret provisioning, bounded claim/retry, delivery preference eligibility, 404/410 revocation and generic payloads; activate only after explicit user consent and supported-device verification.
- Client commits: session/history/preferences `d02ccc2343e99b0a8addbc0104bf3544dc1a3fb5`; PWA files `0b869d567afd495dca0484a2c04a7cc7ee856056`, `3bfaaeae6886be0ba72860a8128140cca92ce7cc`, `5657ebca0115bd5a764383773c7dbda1047f73e8`; authenticated deep link `571ee6986bdf34200407ca7ac9bd4ad8c35d6913`; scoped CSS `5d061e9059b83fe8563ffe29f0fe0a89b0dc0e53`; manifest and cache version `freewill-91` in `63c34dc7060289dd7c0b6efd49a5e34f29f50183`. Main re-read and file contents matched; Node syntax validation passed for app.js and sw.js. Previous auto-refresh commit is incorporated.
- Verification: SQL rollback tests passed duplicate start/finish, timed duration, untimed done, abandonment, skip, snooze + one queued follow-up, cross-admin active/history/mutation isolation, preference persistence and separation, anonymous execution denial, restricted schema usage denial, push receipt duplicate/cross-owner denial and subscription expiration cleanup. Synthetic tests removed/rolled back. Existing five-minute scheduler active; nine successful recent executions observed. New cleanup job active, zero subscriptions and receipts. Security advisor reviewed: intentional restricted-schema RLS-with-no-policy findings and authenticated owner-scoped definer RPC warnings remain; no anonymous definer grants added. Existing leaked-password protection warning and public history audit remain outstanding.
- Authenticated browser verification passed on GitHub Pages after `freewill-91` rollout: panel loads, preference fields enabled with defaults, synthetic ritual created, synthetic reminder started, active session survived reload, completed duration appeared in history and exactly matched DB (7 seconds); removed only the synthetic workflow and its cascading test records, verified zero retained test records and clean panel. Direct authenticated Free Will deep link verified. No real ritual or preference was changed. No second physical device or mobile viewport test, no live preference save, no actual push test; database rollback tests cover preference persistence and two-admin authorization.
- **Next milestone:** finish the server-side push sender and consent registration before the immersive Home/coordination batch. Recover previous Orbit, Needs and Rhythm specifications before locking Home; do not introduce duplicate navigation or departments. Existing menu, department structure and infrastructure preserved. No Netlify used.


## 2026-12-14 — Free Will Web Push delivery implementation
- Applied `habitat_free_will_push_delivery`, `habitat_free_will_push_schedule`, and `habitat_free_will_push_one_time_invocation`; reproducible source and rollback tests in `habitat-app/migrations/free_will_push_delivery.sql`, `free_will_push_schedule.sql`, `free_will_push_one_time_invocation.sql`, `free_will_push_delivery_tests.sql`. Do not reapply existing migrations.
- Consent registration/status/revoke RPCs require authenticated Habitat membership, saved enabled preference for selected device class, validated HTTPS push provider, validated URL-safe key formats, unique endpoint ownership and a ten-device account cap. Direct subscription/key reads remain denied. The existing inbox remains independent of push.
- New trusted sender `habitat-free-will-push` deployed as Supabase Edge Function version 2; source `habitat-app/functions/habitat-free-will-push/index.ts` (commit `1b4c39c41641038f8d75f9ffcc40a19f3e477499`). JWT gateway verification disabled deliberately because the function independently checks an authenticated user token against Auth and membership for public-key configuration, or consumes a short-lived single-use scheduler token for worker calls. Service-only RPCs cannot be executed by anon/authenticated. Server-generated VAPID key pair stored in Supabase Vault; only public key returned to a verified member. No secrets in source. Provider destinations restricted to exact FCM, Mozilla and Apple push hosts; redirects prohibited. Generic encrypted payload only, no private titles, ids or contents.
- Scheduler runs every five minutes. pg_net is managed by Supabase and its grant revocation did not take effect under project postgres; replaced the original persistent scheduler credential with an expiring single-use 90-second capability, stored only as a digest in restricted RLS storage, consumed atomically. Old worker secret deleted. No persistent credentials in the network queue. Database schema/queue privilege warning remains a platform grant consideration; no network queue exposure established through Data API.
- Delivery eligibility is per owner, linked subscribed device, current mode, device-class flag, local IANA timezone, quiet hours (including overnight), enabled ritual and unanswered reminder created after consent within preceding 24 hours. Instant deduplicates per inbox, digest per local date. Bounded ten-job batches, atomic receipt claim, transient HTTP 429/5xx retry up to three attempts, 404/410 revoke, interrupted/ambiguous network outcomes not retried to limit duplicates. No external delivery when Off, even with a connected device. No precise-time guarantees, five-minute scheduling cadence.
- Client commits `84ed739a9d43881ccd91a7505521470008bb690e` (explicit per-device enable permission, status, disconnect and best-effort disconnect on sign-out) and `8d54536ac745860a47d4238c2e4aace2101bed95` (cache version `freewill-92`). Main source re-read matched. Node syntax passed. No permissions requested automatically. Native iOS Home Screen installation and physical-device permission/receipt test are still needed. No user preference or real ritual changed.
- SQL rollback tests passed registration and owner isolation, endpoint rejection, receipt claims and duplicate suppression, backoff, retry attempt, Off suppression, digest and quiet-hours gating, 404/410 revocation, service-only grant checks, nonce expiration and replay denial. Actual scheduled Edge worker returned HTTP 200 with zero claimed jobs; two scheduled invocations succeeded. Offline encrypted payload generation using real Web Push library and synthetic public key returned HTTP 200/encrypted true; unauthorized worker request HTTP 401. No request sent to a push provider in tests. Zero registered devices, delivery receipts or synthetic workflows remain. Security advisor: private RLS tables without client policies intentional, authenticated scoped definer RPC warnings remain, leaked-password protection and public historical audit remain open.
- User-facing verification of the `freewill-92` Pages rollout was pending at first browser check (old version still served); verify before claiming UI deployment. **Next:** test on explicitly opted-in physical device when user is ready; Home/coordination implementation may proceed while user-controlled device testing is pending. Do not generate a notification or subscribe on anyone's behalf.

- Follow-up live rollout: authenticated GitHub Pages served `freewill-92`; Free Will opened with preferences enabled, device type selector and connect/disconnect controls visible. The cloud browser had notifications blocked at device level, and the app rendered the blocked status and disabled connection as expected. No preference/permission change, subscription, or notification was made. A genuine opted-in physical device is the remaining delivery acceptance test.

## 2026-12-14 — Pulse follow-up and friction-first direction
- Physical iPhone test notification confirmed by user. Earlier scheduled delivery failed; automatic scheduled delivery remains unverified. Edge worker v3 added redacted diagnostics; v4 added authenticated, rate-limited device test using service-only claim RPC. Client test commit `29fb620`; ritual inline name/time editor `8fbaa7b`; digest/quiet-hours validation `3853e70`. Deployed Edge changes still need source reconciliation with repository.
- Shared admin form deletion added in `11da7ba`; specialized editors and universal deletion coverage remain open. Existing RLS preserved.
- Focused response view, collapsed history and refresh behavior `a7c95de`; menu entry replaces persistent square `ad7bfb0`; push copy `5c8dc97`; notification title `3cf4a3e`. User selected Pulse as public name; visible rename and menu icon `5faf8dc`, `c037426`, `6f8d5c0`. Internal RPC names retained. Generic rotating push copy `e773f0b` is provisional; user prefers contextual Sims-inspired humor, not motivational slogans.
- Private title-based contextual classification and copy `953480e`; upcoming daily schedule `e6c3cf0`. These are source-verified, not live-device verified. Contextual lock-screen content, editable categories, targeted reminder routing and needs inference are not implemented.
- User dislikes current Pulse layout and clutter. Prioritize redesign and consolidation before feature expansion: current objective and concise upcoming activities; secondary actions, rhythm management, history and settings on demand. Preserve existing functionality, owner privacy, and one backend. No new departments or redundant data.
- Product principle: automate administration, preserve agency. Reduce manual entry and interaction friction without fabricating completion, promoting inactivity, or replacing personal/medical decisions. Health-derived needs must use authorized evidence, show unknown when data is unavailable, and remain owner-private even from other admins.
- Native iOS feasibility is exploratory only: actionable notifications, HealthKit, widgets and app icon are potential benefits. Capacitor/native companion, signing, distribution and costs require verification; no paid enrollment or native implementation authorized. Continue web friction fixes first. Icon redesign (gold H, black, magnolias, Spanish moss) deferred pending image generation availability. No Netlify.

## Living product philosophy — established 2026-12-14

Maintain this as a dated, cumulative record of principles discovered through development conversations, alongside technical milestones. Preserve original wording where possible, distinguish founder-approved principles from proposed interpretations, and record how each affects product decisions. Append refinements rather than silently rewriting history.

### 2026-12-14 — Agency, ease and intentional living
- **Automate the administration. Preserve the agency.** Reduce logistical friction, not personal responsibility. Never manufacture completion or confuse convenience with accomplishment.
- **Complex infrastructure. Simple experience.** What The Habitat knows need not all be visible at once. Consolidate before expanding the interface.
- **A life of ease is not a life without effort.** The Habitat removes unnecessary friction so that effort can be directed toward living, creating, growing and becoming.
- **You are the playable character. The Habitat is the infrastructure supporting you.** Sims-inspired interaction should encourage intentional action, not passive dependence or judgment.
- **Privacy and autonomy are foundational.** Personal health information remains owner-controlled; missing evidence stays unknown rather than becoming invented scores.

These principles arose from JAYCIE's concerns about clutter, notification friction and whether passive automation could encourage laziness. The formulations above are collaborative working language, not a claim that every phrase is a verbatim founder quotation.

### 2026-12-14 — Ambient intelligence and the intelligent estate
- **Ease is a form of care.** Reduce shared household mental load without transferring the entire burden of maintaining the system to one person.
- **“I want to get back to my life and not just manage how I want my life to be.”** Founder statement establishing the purpose of passive, event-driven assistance.
- The Bayou Blend's reported recipe/inventory/shopping reconciliation is a motivating example of interconnected intelligence. Its implementation was not independently inspected in this session.
- Long-term founder vision: The Habitat as the operational intelligence of the House of J's estate, connecting household information and eventually authorized physical systems. This is exploratory, not an implementation commitment.
- Disney's Smart House (1999) serves as a cultural reference and caution: intelligence serves the household, never governs its occupants. Preserve manual overrides, explicit authorization for consequential actions, transparent activity, privacy boundaries and independent operation of essential physical systems.
- Favor event-driven reconciliation over repeated prompts; distinguish observed facts, inferred needs and actions requiring consent. No new integrations or physical controls implemented in this entry.

### 2026-12-14 — Human sovereignty and responsible optimism
- **Intelligence should expand human capability without diminishing human sovereignty.** Favor voluntary, reversible, understandable technology with meaningful consent, manual alternatives and user control.
- Technological optimism and critical scrutiny can coexist. Evaluate benefits, environmental costs, accessibility, safety and concentration of power together; neither uncritical adoption nor blanket rejection is a design principle.
- Black Mirror is a cultural caution about surveillance, coercion and loss of autonomy. For The Habitat, prioritize non-invasive interfaces and authorized integrations; no implanted technology is proposed.
- Include affected users in decisions about intelligent systems. Treat environmental efficiency and data minimization as engineering responsibilities. These are working product principles, not claims about particular companies or policies.


### 2026-12-15 — Residence Health Binder / navigation cleanup
- Health & Wellness now has eight record categories, a care-team directory with division and provider fields, appointment status/date, editable records, attachments and owner-space selection. Reuses the existing RLS-protected Residence tables; no private data in the repository or client storage.
- Pulse excluded from page-tab selection so opening it does not navigate to #null. Department menu now occupies its own layout row; cached tab loading status clears on the early-return path.
- Other Residence sections and Bayou Blend are unchanged. No new database schema or external service introduced. Browser interaction and real-device push delivery require separate verification.


### 2026-12-15 — Illustrated Home and Residence
- Added production estate and dollhouse WebP artwork, real room hotspots, accessible contextual department links, animated gold markers with reduced-motion support, and Pulse shortcut.
- Added Residence overview to existing tab/history routing. Existing records and privacy controls remain untouched; no database changes. Other areas remain unchanged.
- Established DESIGN_SYSTEM.md; next environment redesigns should follow approved visual direction.

### 2026-12-15 — Immersive framing refinement
- Compact shared masthead with Live/Build and department controls on the same row. Home and Residence use viewport-aware sizing, mobile full-width artwork, feathered art edges blended into the page, floating Pulse, and lighter hotspot labels. Existing route and permissions unchanged.

### 2026-12-15 — Full-screen world canvas
- Home and Residence now use a viewport-sized, edge-to-edge canvas with a responsive calibrated map layer, continuous artwork-derived background, overlay masthead and controls, and no duplicate Home title. Existing room routes and backend are unchanged.

### 2026-12-15 — Match approved world mockup proportions
- Added dedicated landscape production illustrations calibrated independently from mobile maps; responsive picture sources select the correct artwork. Visual hotspots now use gold leader lines and open typography. Added functional bottom navigation to the two worlds; Home title remains singular. No data changes.

### 2026-12-15 — Pulse firefly companion
- Preserved original vector geometry, colors, floating, wing flutter and glow. Global authenticated companion follows all existing routes; hides during editing and sign-out, supports reduced motion, contextual tap bubble, quiet-hours rest and real outstanding reminder count. Existing Pulse panel handles all reminder responses and settings. Soft chime can be enabled in-session by a user gesture; only new reminders while visible and outside quiet hours can chime. No background sound or new notification subscriptions. No database changes. Other department layouts remain unchanged. Future autonomous capabilities are tracked in DESIGN_SYSTEM.md; not yet implemented.

### 2026-12-15 — Universal black typography
- Removed conflicting device dark-mode palette; all four application stylesheets and generated inline text now use black ink on light surfaces. Converted legacy dark text-bearing controls and labels to light surfaces; preserve imagery, layouts, behavior and data. Updated stylesheet and app script version keys to refresh cached assets. No database changes.

### 2026-12-15 — Pulse position and viewport stability
- Moved the original Pulse companion and speech bubble to the left safe area, keeping his badge and animation intact. Moved his DOM anchor outside the app canvas to avoid riding its scroll/clipping context; existing authenticated visibility and reminder logic remain unchanged. Locked document scrolling only for the illustrated Home and Residence, including safe-area padding and short landscape viewport sizing. Ordinary department and overlay scrolling remains enabled. No data or permission changes.

### 2026-12-15 — Preserve ivory Home plaques
- Explicitly keep the four Home department labels opaque ivory with black text in all interaction states. No changes to layout, typography, artwork, navigation, Pulse, or other rooms.

### 2026-12-15 — Ivory foundation across all screens
- Applied existing warm ivory canvas to the document root, full-height body, photo viewer and transient dialog backdrops. Matched native PWA manifest theme color to the ivory app shell. Fixed remaining legacy ivory menu text in inline styles to black. Retained artwork, all layouts, navigation, privacy, Pulse and data. Updated relevant asset URLs; no database changes. Native iOS appearance may require reopening the PWA to pick up manifest changes.

### 2026-12-15 — Enforce black text including iOS native controls
- Added final universal black CSS color/WebKit text-fill declarations excluding SVG descendants; explicitly set placeholders and disabled controls to black. Removed remaining text-bearing opacity dimming for mode labels, account caption, calendar and disabled controls. No background, artwork, route, layout, Pulse or data modifications. Desktop computed text colors for Home, menu and Settings were black before this hardening; real iPhone verification remains required.

### 2026-12-15 — Animated estate fountain
- Added two transparent, pointer-inert fountain motion layers calibrated to the original 1122×1402 portrait and 1672×941 landscape estate artwork. CSS water currents, splashes and ripples loop in place without re-encoding the artwork or altering the world layout. Reduced-motion preference leaves the static illustration intact. No navigation changes, background changes, audio, new dependencies or database changes.

### 2026-12-15 — Navigation foundation, first implementation
- Replaced Home building submenu clicks with direct existing department routes (Shoot Book, Credentials, Opportunity Desk, Residence). Removed unused Home popover. Added contextual department overview links and plain horizontal workspace navigation driven by the existing permitted menu tabs, rather than new data routes. Added persistent current bottom rail to ordinary screens while leaving the actual Explore behavior and Care/Records decisions for the next design step. Existing route, draft safeguards, role permissions, artwork, backgrounds, and Pulse remain intact. Discovery's final dedicated pathways overview is not yet designed or implemented.

### 2026-12-15 — Product purpose and design guardrails
- Recorded the autonomy and life-of-ease principle in DESIGN_SYSTEM.md. The system should make real-world participation easier, protect independent work and intentionally shared spaces, and support user agency. Documentation only; no application or access-control changes.

### 2026-12-15 — Consolidated navigation mockup review and design backlog
- Added the complete recent navigation discussion, approved global Home/contextual return rule, proposed Explore/Care/Records destinations, department-specific visual references and deferred living-environment requirements to DESIGN_SYSTEM.md. Distinguished temporary routing and implemented animation/Pulse from open design decisions. Recorded the agreed design-and-implementation rhythm. Documentation only; no new routes, visuals or permission changes.

### 2026-12-15 — Live navigation verification
- Confirmed in the authenticated desktop browser that direct Home entry opens Shoot Book, Credentials and Opportunity Desk (temporary Discovery entrance). Verified Creative Studio workspace switching (Idea Bank), context return to Shoot Book, universal Home, Residence entry, Personal Care & Routines and context return to the dollhouse. Pulse retained its badge. Final Explore/Care/Records destinations and real-device mobile verification remain pending. No application or permissions changes.

### 2026-12-15 — Global navigation / Pathways foundation
- Replace Explore's menu action with an actual hash route; universal Home, Explore, Care and Records rail on world and workspace pages. Care and Records open shortcut indexes linking existing authorized pages; Settings remains in the top menu. Preserve contextual department returns, unsaved-edit guard, original world artwork and Pulse.
- Explore defaults to Orbit. First data source is the existing owner-scoped free_will_list RPC (active sessions, unresolved reminders and enabled daily rituals). Network groups actual rituals by the existing Pulse category classifier; it is NOT a fully linked cross-department knowledge graph. No duplicated storage, schema or permission changes. Lightweight animated gold paths honor reduced-motion. Illustrative landscape artwork, calendar/project sources, rich department redesign and broader Network remain future work.
- Static JS parsing and navigation assertions passed before commit. Authenticated desktop and mobile interaction still require verification.

### 2026-12-15 — Home artwork clarity
- JAYCIE requested the complete Home photo without fade. Removed the CSS masks, blurred artwork extension and opacity/filter effects on Home only. Fit each original portrait/landscape illustration within the header-to-navigation viewport, retaining its intrinsic aspect ratio and matching hotspot/fountain reference geometry. Original assets, intentional painted ivory margins, navigation and Pulse unchanged. Some ivory space is expected on screens whose aspect ratio differs from the illustration. Live mobile visual verification pending.

### 2026-12-15 — Global routes live verification
- Authenticated desktop verified Home > Explore (Orbit defaults and displays real active/attention Pulse items), Network switch (real grouped categories), Care, Records and Home return. Pulse was present throughout. New Home framing CSS was committed but the browser still served nav-2 stylesheet at test time, so its final appearance remains pending Pages deployment and phone verification.

### 2026-12-15 — Correct Home scale
- JAYCIE reported the contain framing made the estate too small. Restored edge-to-edge cover framing inside the global header/navigation, still without CSS fading or blurred extension. Maintained the image aspect ratio and shared fountain/hotspot coordinate system; on narrow portrait screens, nudge the lower two label plaques inward to avoid edge clipping. The photo is intentionally cropped at opposite edges on mismatched viewport ratios rather than shrunk or stretched. Home only. Mobile visual check pending.

### 2026-12-15 — Explore living environment (Pathways)
- Added a dedicated original full-bleed garden artwork (optimized 1120x1400 WebP, 477,964 bytes) to Explore only. Restored the mockup's visual atmosphere with crisp scene art, ivory/black real activity labels and moving glowing gold tracks. Orbit uses two moving points on elliptical tracks; Network only displays connections for present category nodes. Reduced motion hides moving points and disables animated track strokes. Pagination is separate from detail so item selection cannot erase next/previous controls. Existing Pulse list RPC, access checks, no-copy storage and all other departments are unchanged. Static JS parse passed; live verification pending.

### 2026-12-15 — Private Body Explorer and simplified world navigation
- Continued the prior anatomy rollout rather than rebuilding it. Private atlas storage policy now grants read access only to the explicitly enrolled owner account, with no new rights on general attachments. Verified owner can see all 10 illustration objects and the other admin can see zero under simulated authenticated RLS. Replaced signed URLs with authorized private downloads. No personal imagery or account details added to public source.
- Retired standalone Orbit/Network page and Explore footer entry per design decision; preserved Home, Care, Records, department overview, and existing world journey cues. Body Explorer is a dedicated responsive room with a separate Health Binder entry, layer/view selectors, regional observation history and granular left/right region selection. Surface hotspots are approximate illustration landmarks, not diagnostic mapping. Combined side anatomical image and alternate organ image remain stored but not yet mapped to layer controls. Existing records and broader region associations are preserved.

### 2026-12-15 — Estate-to-room camera journey
- Replaced the simple hotspot arrival glow with a short (~920 ms) public-art-only camera sequence: existing Pulse sprite follows a dotted gold route from the fountain or Residence entry, then the camera approaches the selected destination. The current estate art, fountain, navigation destinations, permissions, and private records remain unchanged. The route is illustrative; it is not a full 3D walkable model. Only fires after the existing authorized destination actually opens, and never delays or intercepts navigation. Reduced motion, account changes/logout, viewport resize, and document visibility cancel or omit it. JS parse verified; live animation review pending.

### 2026-12-15 — Wellness room: coordinated navigation and records
- Dedicated persistent Body Explorer, Care Team, Appointments and Health Binder navigation inside Health & Wellness. Replaced binder tile grid with a compact editorial index and next recorded appointment direct link. Appointments grouped by scheduled upcoming, to schedule, past dates to follow up, and visit history without inferring attendance. Existing private records are unchanged; explicitly broad region observations are displayed separately as related, not reclassified. Shared-with-me view hides write controls. Surface points with no recorded observations visually quieter; all remain interactive. No new public images, schema changes, or external medical guidance. Static JS validation passed; visual deployment review pending.

## 2026-12-15 — Pulse room and companion placement
- Pulse separates Today, Rituals, History and Settings into live views instead of displaying schedule management alongside upcoming reminders. The shower ritual audit found one enabled 09:20 schedule and no unresolved shower entries at inspection; no reminder data was changed. Existing response actions, preferences, device registration and history are retained. Reuses the approved creature in the room hero. Inner pages reserve the left footer berth for a compact companion; Home and Residence remain unchanged. Static JS parse checked; authenticated visual verification pending.

## 2026-12-15 — Care and Records connected rooms
- Replaced the two placeholder doorways with illustrated, responsive rooms using crops of the approved Residence artwork. Care reads the signed-in user's own scheduled/confirmed appointments and pending Pulse count, with safe empty/error states and no health or reminder writes. Body Explorer, Care Team, Appointments and Health Binder shortcuts select the exact existing health view; Family History, Credentials and Media Archive open existing destinations. Records has no additional data fetch. Private previews clear on app logout; no peer records exposed. Verified static JS syntax; authenticated visual/data review pending.

## 2026-12-15 — Google Calendar foundation
- Pulse Calendar provides monthly agenda, All/Personal/Team views, two separate OAuth slots, per-account calendar selections and disconnect. Productions overlays Team Events on the existing shoot calendar, preserving the shoot workflow. Added server-side read-only Google authorization, one-time state/PKCE and encrypted refresh credentials, with owner checks via authenticated Edge Function. RLS plus denied anon/authenticated table privileges verified; security advisor's policy-free RLS notices are intentional (service role only). Backend deployed; source and applied migration recorded. OAuth credentials and user consent are pending; background sync and calendar-based Pulse push are not implemented. No Google events written or imported. Future native Pulse widget/Live Activity is conceptual, not deployed.

## 2026-12-15 — Calendar connection verification and mobile viewport containment
- Confirmed both owner-specific Google connections and selected calendars (4 personal, 1 team), and verified live personal events in Pulse. Team filter loaded without error but no events displayed in the checked period; background sync remains unimplemented.
- Scoped mobile viewport/overflow containment to widths up to 700px; kept existing full-bleed world artwork, navigation, and Pulse positioning unchanged. Added shrink/wrap guards for calendar controls and long labels and disabled automatic text inflation without disabling pinch zoom. Commit 4a5b318d72ef6b5192475d13c6b613eeb25ea0a9. Actual iOS device validation pending.

## 2026-12-15 — Pulse compact room and foreground calendar awareness
- Added an owner-scoped in-memory seven-day Google Calendar horizon with upcoming events and possible timed overlaps. Shared five-minute request cache between Today and ambient companion; selection/disconnect/sign-out invalidate caches. Generic companion cue for an event within 30 minutes, optional existing chime on transition while active; no Google event mutations, persistent calendar cache, notification payload details, or background push. Team Events stays within Productions with cache recovery and expiry.
- Compact responsive Pulse hero and tabs, agenda timeline, actionable reminder grid, condensed upcoming rituals. Suppress repeated Today/Next Ritual labels while an occurrence is already pending/in progress; no reminder history deleted. Read-only database duplicate audit found no exact duplicates in current owner’s active workflows/pending entries.
- Local JavaScript syntax and synthetic tests passed for upcoming events, duplicate mirrors, conflicts, timing, request coalescing, account changes and invalidation. Physical iPhone and authenticated live view verification pending. Background calendar reminders remain a future backend task.

## 2026-12-15 — Universal Pulse source alerts
- Existing reminder workflow/inbox/push engine extended with opt-in one-shot source reminders, unique owner/source keys, expiration and distinct acknowledgment controls. Personal calendar and team calendar checked server-side every ten minutes for timed events starting within 30 minutes; door-to-push time also depends on existing five-minute queue/delivery and quiet hours. Generic calendar titles only; Google event content is not persisted. One-use token, service-role-only enqueue and stale-connection rejection; no widened Google scopes. Existing calendar UI unchanged.
- Dated healthcare appointments (owner's own records only), tracked casting/opportunity deadlines, shoots, project milestones, sessions, posts, ISO partnership deadlines, and explicitly dated home/kitchen records feed the same scheduler. Date-only sources eligible from 9 AM local the preceding day or day-of; no retroactive alert for past dates. Career scope restricted to opted-in admins; shared household access checked at scan; only the requesting owner opted in. Existing delivery settings unchanged. All-day Google events and ambiguous yearless text dates not guessed. Household/kitchen edit form gains optional reminder date; Products gains full deadline date field without silently changing legacy text.
- Source alerts can be opened, acknowledged or dismissed, and switched off under Pulse Settings. Calendar badge avoids double-counting a pending calendar alert. No new user-facing calendar, feed, or database.
- DB migrations 20261215213945 and 20261215214151 applied; tested service-only authorization, one-use token replay rejection, duplicate suppression, stale account version guard, invalid/ambiguous date rejection with rolled-back test rows. Calendar worker returned HTTP 200, partial=false, queued=0 (no qualifying immediate events). Cron jobs active. Security advisor only intentional policy-free RLS notice for private worker-token storage. Existing registered mobile device was found on instant delivery, but one prior delivery failed; device-receipt test still needed. No fabricated alerts sent. 

### Appointment form refinement
- Removed Website from appointment create/edit and detail views; kept phone and other fields. Website remains available on Care Team records; previously saved appointment URLs are preserved in data. Bumped health-binder script cache version.


## 2026-12-16 — Catch-up audit and consultation-room refinement
- Audited eight intervening commits: changes limited to health-binder.js, app.js and the health-binder script URL. The intervening work added 12-hour ritual displays and a linked consultation briefing. No new migrations, world-art, navigation or privacy changes were found.
- Corrected the owner's private primary-care role to Researching and recorded the current candidate as prospective, preserving the previous preferred physician history. Provider names and personal medical details remain in private database records only; no personal record data was added to repository files. The existing scheduled appointment and all consultation notes were left unchanged.
- Refined the existing private appointment briefing into a responsive editorial reader: simple topic index, one active topic, previous/next controls, direct appointment return and owner-only editing. Mobile index collapses; desktop shows the index alongside the reading area. Original notes remain unchanged; recognized topic headings group their continuation lines, and unmatched text is preserved. No new routes, storage, external medical claims or permissions. Fixed app.js query version to deliver the prior 12-hour time adjustment and bumped health JS/CSS cache versions.
- Pulse investigation: department and calendar cron jobs successfully executed; the appointment reminder was queued and its run succeeded, but Apple's push endpoint returned HTTP 400. A later scheduled delivery and test were accepted on the same active device; reason for the intermittent 400 is not captured beyond status. No key rotation, credential exposure, registration reset, duplicate pushes or unverified retry changes. Physical device receipt remains unverified.
- JS syntax check and six synthetic consultation parser assertions passed. Mobile visual review and end-to-end receipt test remain pending.

## 2026-12-16 — Wellness interaction batch
- Clarified the owner's private appointment and care-role records: patient-reported insurer confirmation of visit eligibility is separate from unresolved PCP designation/Provider Relations follow-up. No physician names, insurance details or health notes added to source or public documentation.
- Body Explorer: surface markers are hidden by default. Tap the illustration or the accessible Show regions control to reveal; selecting a region or switching views hides them again. Region chooser and original private imagery remain intact. Non-surface and shared-with-me restrictions unchanged.
- Care Team: real role-confirmation progress ring, selectable care divisions, and status filters over existing records. Appointments: chronological date-led timeline, existing visit status groups as selectable filters, direct consultation briefing, and optional structured visit review. Review stores patient-entered criteria, next-step choice and notes on the existing private appointment record, never automatically establishing care or marking a visit completed. Existing edit/deletion/attachment controls remain.
- Health record edits and review saves now use the existing updated_at field for optimistic concurrency and update its value; review rereads the latest authorized record and merges only its review field. No private data in query filters; no schema changes or new storage. Verified existing health records have timestamps. Bumped health JS/CSS version.
- JavaScript syntax checked. Mobile visual and actual review save testing remain pending; no production test review inserted.

## 2026-12-16 — Wellness focused browsing, no long record stacks
- Fitted health workspace, status filters and body-related navigation to the viewport with wrapping rather than horizontal scroll. Reduced duplicative headings and compacted mobile atlas controls. Mobile region selection opens its detail in place with a return-to-body action; the untouched illustration remains the initial focus. Desktop side-panel layout and private atlas access retained.
- Care Team defaults to a single division; mobile shows one meaningful provider-role card at a time with explicit record count and Previous/Next, desktop up to three per page. Appointments default to the first populated status grouping and mobile displays one visit card (desktop up to three); other record categories are also paginated. All records, status choices, editing, deletion, and review controls remain accessible. Binder index uses clickable compact cards with category symbols and counts instead of a long row-by-row directory.
- Kept the warm ivory and black/gold palette and existing imagery. No database writes, new images, new dependencies, or privacy changes. JS syntax verified. Actual iPhone layout verification pending.

## 2026-12-16 — Pulse scroll stability
- User reported companion glitching during scrolling. Replaced repeated document-wide :has-based placement rules with an explicit companion placement value synchronized to workspace navigation visibility. Kept the fixed left berth, full world sprite, notification badge and bubble positions.
- Isolated the companion host's viewport compositing layer; passive document/visual viewport scroll and resize listeners pause only his ambient float, wing and halo animations during movement, restoring the same animation phase after 200 ms of stillness. Avoided redundant per-second mood, accessibility-label and placement writes. No changes to notification schedules, artwork, data, permissions, navigation or the animation of other elements. Incremented CSS/JS cache versions.
- Static JS syntax verified; iPhone-specific rendering still needs physical-device verification.

### 2026-12-16 — Body Explorer: interactive anatomical learning
- Kept existing private artwork, RLS, records and department routes. Reworked the figure-first atlas with layer/view controls, on-demand region markers, region zoom, layer-specific educational cards, an observation action and paginated existing history (including clearly indicated broader associations). Selecting a different layer retains the chosen region when the approximate landmark is available. The full-body control clears focus; image downloads are reused only in the current room instance. No data migrations or public personal imagery.
- Landmark coordinates are approximate; layer assets are independent illustrations, not a medically registered composite or diagnostic model. Learning text describes general anatomy, with references to MedlinePlus and OpenStax Anatomy & Physiology 2e. Actual asset-specific registration, seamless transparent anatomy overlay and physical iPhone layout testing remain follow-up work. JS syntax and synthetic DOM interaction checks passed; Chromium was unavailable for visual verification.

### 2026-12-16 — Body Explorer: regional reveal and viewport layout
- Inspected original Symptom Explorer embedded front/back surface, muscle and bone illustrations; their byte sizes match corresponding private storage objects. Added normalized per-plate landmarks and a feathered localized surface-to-muscle/bone reveal for supported front/back regions, plus full-plate toggle. Local alignment is illustrative, not a medical scan or exact registration; unsupported regions retain the full anatomy plate. Added existing combined side anatomy view with explicit label. No new imagery, storage objects, access grants or medical records were created.
- Reflowed the Body Explorer only into a viewport-sized workspace; body and selected education/history remain side-by-side on phones and desktop, while global navigation remains available. One observation per history page; add observation opens existing form. Long content or accessibility/very short screens may still scroll rather than clipping. Other health workspaces retain normal scrolling. JS syntax and mock-DOM interaction tests passed (reveal, full plate, history, observation region, image reuse, shared-space guard); actual iPhone CSS fit and artwork rendering still require live verification.

### 2026-12-16 — Body Explorer organ study and final functional pass
- Reused existing private Front organs.webp (original embedded artwork inspected) for localized front digestive/pelvic reveals and anatomy-only zooms, with paginated organ education for liver, gallbladder, stomach, small intestine, large intestine, uterus, ovaries/tubes, heart and lungs. Chest study uses a regional illustration, not a fabricated organ-specific registered overlay. Sources include NIDDK, NHLBI and NCI/MedlinePlus. No storage or RLS changes.
- Added optional editable structure label in the existing health observation JSON and reader; no schema migration or new record store. Region history remains one record at a time. Added nearest-landmark tap behavior when region markers are visible and refined compact pager controls.
- Syntax and synthetic DOM interaction tests passed: reveal, independent anatomy plate, organ paging, regional chest study, organ/region observation context, history, cache and private-space guard. Browser executable unavailable in workspace; physical iPhone viewport/rendering and real observation write still need confirmation. All alignment is illustrative. No personal images committed to GitHub.

## 2026-12-16 — Family History, presentation pass, and Music EPK
- Residence Family History is an illustrated heirloom room over the same private records used by clinical Family History. Sixteen register entries were reconciled and imported once; private photographs render through authenticated Blob URLs. Archive presentation groups shared and crop-duplicate photographs to 23 unique cards while profiles retain their associated images. Unknown family information remains unknown.
- Private-access migration was applied and verified: shared private records are read-only for household members, collaborative writes are area-scoped, and record-scoped storage policies govern private attachments. Family photographs and sensitive data remain outside public source and public storage.
- Consultation Before/During/After, Care Philosophy, clinical prompts, and discussion checkmark persistence were live-verified. A minor unsaved-changes prompt after phase switching remains noted.
- Body Explorer gained prominent ivory Full body return controls, figure-tap return, blended ivory plate backgrounds, and a corrected private front-organ plate with visible heart and lungs. Chest organ paging was live-verified.
- Credentials restored visual identity: performance map with readable Miami cluster, venue thumbnails, boxed casting credits, square/portrait headshots, and Press consolidated into Media Archive without duplicate presentation.
- Music now leads directly with the EPK: smaller square photo, facts beside it, Spotify and Instagram logos, underlined Booking link, and the at-a-glance bio. Discography is a horizontal cover-art rail with tap-to-play Spotify snippets and underlined full-track links. Music Videos follow; Producer Brief remains last and collapsed.
- Repetitive bottom navigation was removed. Departments remain in the hamburger and estate buildings, Care and Records sit under The Residence, Pulse keeps his own bottom-left berth, and a small fountain medallion returns Home from deep rooms.
- Live verification passed for Archive count, map cluster, Casting cards, EPK venue count and alignment, discography rail and snippet playback, Pulse placement, and fountain medallion. Physical iPhone Family History review remains pending.

### 2026-12-16 — Living World handoff received
Zahra supplemental handoff reconciled. Pathways connective tissue, Pulse traveling intelligence, rooms where life happens. Pulse modes and autonomy recovered; animation/dialogue/weather/anchors/phases proposed. Next phases: spatial continuity, Pulse behavioral intelligence, environmental continuity, room maturation, cross-environment intelligence.


## 2026-12-17 — Navigation restoration, batch 1
- Commit `58d9f80dfabc10458a3ccd4b5dec383f1fc524f5`: scoped viewport-safe department menu, wrapping workspace links, visible back control and mobile header containment in app/index.html.
- Verified main branch source and all nine world hotspots retained. No artwork, plaque coordinates, routing logic, Pulse behavior or private data changed.
- Authenticated mobile visual verification and deployment confirmation pending. Next: Pulse behavioral rehabilitation.

## 2026-12-17 — Pulse rehabilitation, batch 2
- Consolidated autonomous approach lifecycle in pulse-creature.js; removed competing legacy observers and timers from world.js; unified companion positioning and viewport-safe bubble in pulse-creature.css.
- Automatic approach cooldown 120 seconds, message timeout 8.5 seconds, route settling 1.8 seconds. Quiet hours, menu/overlay suppression and manual interaction preserved. Removed unconditional session greeting and count-driven repeated animations; new reminders trigger approaches instead.
- Asset versions behavior-2. Main source re-fetched and verified. Push delivery backend untouched. Authenticated visual/runtime testing and deployment confirmation pending.

## 2026-12-17 — Discovery consolidation and university campus, batches 3–4
- Opportunity Desk moved to Talent & Representation; Resource Directory remains independently accessible. Existing data and routes retained. Former Discovery hotspot now opens university; nine hotspots retained.
- University campus: six expandable academic rooms, eight faculties, academic pathways, research trails and portfolio roadmap. Static public-safe framework only; no personal clinical records, private credentials or user-specific progress stored in source. Exact charter archive pending full source recovery; current charter explicitly labeled summary. No persistent academic editing or progress storage yet.
- Main source re-fetched and verified across index.html, app.js and world.js. Live authenticated testing pending.

## 2026-12-17 — University visual refinement
- Read DESIGN_SYSTEM.md; replaced stacked campus accordions with six unboxed icon entrances and individual reading rooms, compact masthead, antique gold linework and explicit local return. Existing academic content retained. Commit c76d76673b58581ffd8a703c8a25ded3348dd006.
- Source verified six entrances, six rooms and local controller. Original architectural illustration, richer room-specific visual compositions and authenticated mobile testing remain pending. No new storage or permission changes.

- Estate-only plaque refinement: compact transparent editorial labels, reduced offsets, no decorative plaque backing. Existing hotspot coordinates, artwork and Residence untouched. Commit d07b163ac12de10b3acf5439669b7f62da05a0d7; source verified, mobile visual check pending.

- University architectural entrance: original inline SVG collegiate hall with six arches, celestial motif and botanical accents; existing HTML entrances and room content retained. No new image downloads, data or permission changes. Commit 32a0c7203319e1844d0f35e5a0bd873821ece908; source verified, actual viewport alignment and deployment pending.

- University mobile screenshot exposed undersized detached SVG and excessive masthead. Scoped explicit scene grid, SVG dimensions and compact typography; retained keyboard focus and all room controls. Commit 4e67c28c7b9d0a32b210eb72b8631ae8b955f56b; source verified, corrected live appearance pending.

- User clarified visual priority is individual academic rooms, not entrance. Changed founding label to EST 2026; added distinct room emblems, charter typography, faculty symbols, pathway timeline, expandable research volumes, opportunity links and numbered dossier roadmap. Commit ea53adda5b135e7764752c1a4c5fd63f715e2888. Source verified; mobile visual testing pending; original charter archive and persistent academic editing remain outstanding.

- Coordinated visual correction: Estate labels hidden by default with accessible names and focus/hover reveal; Pulse companion centered and whole-body animation disabled (wing animation and reminder logic retained); university entrance replaced by connected Explore/Actualize/Cultivate vision map linking all six existing rooms. Commit 86cb8f82e0bcff686ed66f70b4dba2aea2266842. Source verified; mobile usability, Pulse visual alignment and deployment pending. No database changes. Touch-only discoverability of unlabeled estate dots needs review; academic map remains static, not progress tracking.

- Restored always-visible compact ivory/gold Estate plaques with offset leader lines and separate landscape placement. Replaced university entrance with interactive eight-faculty celestial explorer; faculty selection expands matching existing faculty, other five rooms accessible below. Commit b04b63f00476decbc250dbdc08dc90f40e12d90e; source verified, live alignment and touch usability pending. No data or permission changes.

- Pulse viewport berth raised to 38–64px plus safe area at rest, 58–100px on attention, compact landscape exception and bounded bubble. CSS commit 6cd68c4fbf194ce14f1d505ac039adf5c026e151, cache commit 6237aea5dabaf234531759c72eaf8f707a1f7d5b. Source verified; device rendering pending. No notification logic changes.

## 2026-12-17 — Pulse sensory arrival, first implementation
- Independent welcome on authenticated opening or return after 15 minutes hidden; center flight, original artwork, gold welcome halo, amber attention rings, stronger synthesized chimes and audio-enable preview. Resting tap opens Pulse room. Commits ef232fb3bc1df937427c1402a9a674d3e421741b, 1935d67b8608bd45b9085a8341b8a30b2bda974b, 243e95e3067c16c71dca3edc10b8c98a302e42df. Source re-fetched; authenticated runtime and iOS audio testing pending. Accomplishment trigger, persistent audio controls and calendar redesign remain outstanding. No database changes.

- Sensory continuation: confirmed ritual Complete and Already done RPC success trigger emerald/gold celebration on visible Pulse room avatar, with original four-note chime. Added device-local volume and audio preference, three sound previews and gesture-based audio resume. Commits 3c936e00637e909a42fb7a7fcee1f41bf692f4d2, aaff94e4c97984facd14cb2b77fbd1e0f6f5f5d8, f0ddd7c86b3298532c238347c77740e346ab84e1, 22713d1ea83b4a0b326bac64cf76dccdb98cd4ab. Source verified; runtime and iOS audio pending. Other department completion events and calendar redesign pending. No database changes.

- Pulse quarters first pass: consolidated repeated late companion size/position overrides into shared dimensions and one viewport contract; flat underlined room navigation overrides global boxed buttons. Preserved shared color law, Residence rules, original artwork and sensory states. Commits 110df14687659aab1f84a640c00b77512782c3a6 and 7b72630eb9b34daba81fbae6f1d495a8751741e1. Main source verified; authenticated rendering and deployment pending. Earlier base CSS and calendar redesign remain for further consolidation. No database or private record changes.

- Pulse calendar quarters-2: daily agenda includes all current-day events (including earlier commitments), deduplicated, followed by up to three upcoming events. Explicit 12-hour time, compact flat date grid, today indicator, accessible month arrows and adjacent-month selection. Existing read-only Google Calendar connection and Production Team Events scope preserved. Commits 906a9db9c2bee6e6215141776c74e783d3e775f0, fd16db2f54d2c064366bb3fbf3520e70afb69306, 2444c87e315f77a80517345005baf51c2271bc07. Source verified; authenticated runtime/deployment pending. No calendar event writes, schema or permissions changes. Accomplishment ledger remains pending.

- Pulse quarters-3: Today's accomplishments in Today view derived from existing returned ritual history, excluding abandoned sessions and source reminders when kind is present. Emerald check, completion time in 12-hour format. No new records or storage. Commits 2a76aeec88bfd6f1c625b584364cfb3d9abce00d, 18fa2253a51a9f85b2263cb47d668848610cb12b, e3a6e367e209add8ce7359a67b02cd3837f7e8b5. Source verified. Runtime, history payload kind availability, history limits and deployment not verified. Cross-department accomplishments remain pending.

- Dec 17 acceptance corrections: Resource Directory icon restored, generic family attachment panel removed, existing gallery portrait selection and direct Edit photographs action added, zero focal coordinates preserved. In-app Back now closes overlay first, then returns to logical department parent or estate rather than browser history. Browser history itself unchanged. Commits 20bc91c390914b7195025951cab08aaa8fdeadb9, 7eb16dfdab8aa9ad85ba69936afbef15829d1cb3, 430d31ca4f7c07e5d5352d7e077ca6b7a69b8d59, a53bf628834f321ee710909d722acd604017a4b0 and room-back-1. No record deletion or permission changes. Runtime pending; full gallery editing and health navigation still pending.

- Heirloom edit-4: existing gallery thumbnails, editable captions and explicit remove-from-gallery checkboxes applied on profile save. Removal detaches metadata only; original private storage objects retained. Existing portrait promotion and upload preserved. Commits 4818793ff3b87e8e2144e56af0e896d2bcda56c6 and 8c4c3929370b3ad9788076b4e7c21891ee218ac3; source verified, authenticated save and rendering pending. No existing records changed during deployment.

- Health-nav-1: four workspace destinations retained on Body Explorer and Binder index; inside a record category replace repeated workspace navigation with local Health Binder return. Flat workspace tabs, existing category filters and access checks retained. Commits b9389eb39bc97bace639db6c26a17c8e4c7e5086, 0f74748181bfab94d68528f1660acb2262bc14bd, e7b5567b7871e281357a78546f2f33fbe533edb5. JS and cache source verified; live rendering pending. No medical data changes.

- University academic orbit: six academic-development destinations replace eight faculty shortcuts; faculty content preserved in Intellectual Atlas. Reading Room shell added (no persistence yet), Founding Charter separate link, animated SVG celestial rings with reduced-motion override. Commit b9228e191ae7752003ee4f93cbe4835f7f58e5a5; room ordering and navigation targets source verified. Live layout, reading records and exact charter recovery pending.

- User-directed sequence: Pulse, healthcare referrals, Clinical Journal, JAYCIE UNIVERSITY, Family Tree, whole-world integration. Pulse quarters-4 adds compact illustrated companion alcove to existing room, preserving sensory hooks, agenda, rituals and preferences. Commits 020aac322c8048ef101f7f6751e994ac91900ce6, 4edf80a108a578711d6280f49b5cd16c40889864, 904e52ddeb21781c271b910970c6d63219ae3bd4. Source and cache reference verified; authenticated visual testing pending. No data or permission changes.

- Pulse welcome-audio-1: default audio opt-in unless explicitly muted, ordinary pointer/touch/key interaction resumes audio, pending welcome chime may play within 15 seconds of greeting after unlock; quiet hours, volume and hidden-document guards retained. Commits 593bad9b0e9b38a312ec765a5717ca6bdca2f8ba and 3a05aff93cbb3a0036f62100b11154bc80ea4f46. Source verified; iOS autoplay and actual audio timing require device test.

- Referral-desk-1: collapsible coordination ledger in Healthcare Team and Appointments, derived from existing private care-role status records, with read and owner-only edit links. No clinical priority inferred, no appointments booked or records mutated. Commits 6e94a1d817244c0062ea753b88c3b67fcb4e768e, c90c656b86f069d0cf217395929356fc96b68506, 14bfc9c78b6c4e80b034780b438b5d3260fed0cd. Source verified; authenticated rendering and status coverage pending. Explicit sequencing and dependency fields remain to implement.

- Referral-desk-2: owner editor persists personal scheduling order, clinician-confirmed urgency, dependencies and authorization/readiness on existing care records; ledger sorts by personal order, preserves existing status options. Commits 3600aaa16b74fe65daf33191dd7535cbcb718986 and ca754394e8423911a85523017ea8b71c8127fd5f. Source verified; authenticated save and rendering pending. No clinical order inferred, no appointments booked or records changed during deployment.

- Clinical-journal-2: structured clinical type/date/source and optional numeric biomarker/unit/reference interval in existing private record editor; explicit category takes precedence over title heuristic; empty journal remains accessible. Commits 1ec976ede9c9ee5584b197ff2c0da77d4c79cbe7 and 5309c1627e82850fc0599d57394e1e30547e7d4d. Source verified, authenticated save/render pending. No clinical records imported or changed. Trends and source reconciliation outstanding.

- Clinical-journal-3: private biomarker history selector and responsive SVG trend chart using dated numeric results, grouped by case-normalized name and exact unit. Exact values, source and reported reference intervals listed; no automatic range interpretation or unit conversion. Commits 2c65e7344efaf87f0ce904ff90b3b30517bb63e5 and 639e288fc39209e7bbf5427616f6063b07004e88. JavaScript syntax and cache verified; authenticated runtime and data import pending. No health data written.

- Clinical import: populated existing unshared private health space with source-keyed numeric clinical observations from connected provider summary, retaining dates, units and available reported intervals. Verified counts and distinct source keys in database. No personal measurements or identifiers committed to repository. Historical and nonnumeric observations, diagnostic documents and authenticated UI verification remain outstanding.

- Clinical journal: imported source-keyed diagnostic report text and completed immunization summary into existing unshared private health space; verified category counts. No private report contents committed to GitHub. Historical observations and authenticated UI testing remain outstanding.


### 2026-12-18 — Health Binder Call Desk
Added a reusable Call Desk category, editable phone, script, questions, notes, status and follow-up date, plus click-to-call in the reader. Uses existing private-space records and permissions; no schema changes. Personal call details stored only in the private database. JavaScript syntax checked; authenticated device rendering pending.


## 2026-12-18 — Apothecary
- Added owner-scoped supplement cabinet in Personal Care & Routines, backed by existing private health records. Inventory is not a prescribed regimen.
- Commit `6309765c752b183d641fc550b04037002cee948d`: search, missing-photo fallback, private editor mode. JavaScript syntax checked.
- Pending: authenticated browser testing, original image migration, clinical medication linkage. No personal records committed to GitHub.


## 2026-12-18 — Apothecary permanent photograph management
- Native per-supplement photograph management in the existing private health space: iPhone photo-library upload (multiple), front/back/Supplement Facts/other types, primary cover selection, tap-to-enlarge, replace, remove and reorder.
- Photographs are compressed in-browser (Supplement Facts up to 2000px, other views up to 1600px) and stored as objects in the private `habitat-private` bucket under the supplement record ID; only path/type/cover/order metadata is saved on the existing record. No additional large base64 images are stored. Existing `photo_data`/`photo_url` images are preserved as the cover until a replacement is uploaded, and can then be removed from the manager.
- Saves re-read the latest record and use `updated_at` optimistic concurrency. No schema, RLS, permission or inventory changes; all 18 existing records are preserved by this code change.
- Black Girl Vitamins D3 formulation discrepancy is flagged in the card and photograph manager rather than treated as verified dosage.
- Supplied source photographs from Zahra's conversation were not present in Wren's environment, so no personal photographs were imported or committed; the native uploader is the path for adding them. Manufacturer cover sourcing for still-missing exact formulations remains pending rather than guessed.
- JavaScript syntax checked. Authenticated upload/persistence and iPhone rendering require Jaycie's signed-in device verification.

## 2026-12-18 — Apothecary salon first architectural pass
- Replaced inventory grid presentation with responsive ivory/brass cabinet compartments and warm shelf lighting using CSS. Existing photographs, private storage, search, editing and photograph controls retained; no inventory or permissions changed.
- JavaScript syntax checked before commit. Authenticated device rendering pending; botanical ornament and room artwork remain future refinements.

- Salon second pass: continuous shelf runs, compact product displays with expandable information and existing photo manager, marble-inspired ledger counter. CSS only architectural materials; no generated art. Syntax checked; signed-in visual verification pending.


## Apothecary transparent photographs, Dec 18, 2026

- Photograph uploads now detect transparency and preserve it as PNG instead of flattening to JPEG; opaque photographs still compress to JPEG. Manager previews render on transparent backgrounds. Jaycie supplied 17 product photographs, cleaned to transparent cutouts, replacing the white-background versions in private storage. No clinical fields changed.

- Packshot refinement: consistent bottom-aligned image area, removed rectangular photo shadows, conservative display-only edge-connected pale background removal and optical cropping for readable same-origin/private images. Original photos preserved; cross-origin or unsuitable images fall back unchanged. Syntax checked; actual product-by-product visual QA pending.

- Cabinet finishing pass: grouped existing products into display-only purpose shelves, search hides empty shelf groups, removed repeated information labels and irrelevant empty personal-routine message, scoped compact Pulse berth. No inventory or regimen changes. JS syntax checked; signed-in visual QA pending.

- Pulse unread badge anchored to character button at body height using proportional offsets, including compact room berth. Count logic unchanged. Signed-in visual verification pending.

- Restored continuous cabinet layout after user reported regression from category grouping. Kept photo controls, simplified labels, empty-state fix and Pulse badge adjustment. No data changes. Device verification pending.

- Fixed detached Pulse SVG caused by inline transform override, removed decorative cabinet perch circle and narrowed its room selector; restored flat Calendar agenda link against global button styling. Cabinet inventory and layout untouched. Device visual QA pending.

- Applied shared final-cascade control styling to known text navigation, back links, directory links, Pulse agenda links, filters and room tabs. Outlined actions lose text underlines; selected flat navigation retains a single indicator. No room layout, artwork, data or behavior changes. Full authenticated visual audit pending.

- Navigation cleanup: named department parent link replaces duplicate generic Back when visible; removed department context panel styling and underline. Corrected app.js cache version (previous cache token did not match replacement), exposing existing personal-routines empty-state suppression. No cabinet or navigation destination changes. Device QA pending.

- Source audit across app, world navigation, health binder, family history, sanctuary and university markup. Normalized local returns in creative/talent lists and nested health/university controls; suppressed redundant top-level returns in known nested states. Preserved distinct overlay exits, empty collection messages and existing handlers. JS syntax checked; authenticated cross-room visual QA pending.


## 2026-12-18 — Approved creative direction: The Vanity and ambient Pulse

Status: design decisions approved in conversation; implementation, security testing and live visual verification remain pending. This entry is documentation only.

### The Vanity — private dressing suite
- Residence > Personal Care & Routines retains the completed Apothecary and adds The Vanity, aligned with the existing Notion Sanctuary / Vanity taxonomy: Skin, Hair, Body, Maintenance, Professional Treatments. Notion is the knowledge reference; Habitat operationalizes it without duplicating records. Dedicated perfume cabinet and fragrance collection deferred.
- First-person eye-level immersive room, not another dollhouse cutaway or dashboard. Creole architecture, Hollywood Regency furnishings, sanctuary atmosphere: magnolia ivory, champagne gold, cocoa wood, marble, silk, natural light. Stable room composition with subtle morning/evening lighting variations.
- Interactive furnishings: dressing table (skin and beauty rituals), armoire (hair and styling), bathing alcove (body and grooming), writing secretary (maintenance and professional treatments), chaise (Care Journal and Beauty Archive), silver Daily Care Tray (personalized rituals). Mirror documents personal presentation and getting-ready history, linking to existing creative workflows without duplicating Shoot Book. Furnishings are entry points, not separate databases.
- Room entry -> subtle gold interaction points -> closer furnishing view -> functional contents; provide clear return navigation and accessible alternative controls. Avoid obstructive plaques, detached markers, stacked pills, boxed/underlined navigation, excess scrolling and heavy animations. Establish a reusable first-person room language; preserve unrelated rooms and existing Apothecary.
- Care Journal and Beauty Archive capture observations, photos, styles, product experiences and treatment history. Prepared Tray uses actual products and selected rituals. Reserve/backups share inventory; discreet care access must enforce data-level privacy. Essentials, Everyday Ritual, Dressing Hour and Restoration are optional care experiences, not additional obligations. Care adapts to capacity; no shame or compulsory completion.
- Log once, reuse across history, inventory, maintenance and suggested next dates; replenishment can feed existing shopping workflow. Pulse reminders derive from verified records and user-approved schedules. Review Notion's historical frequencies before activating reminders; do not assume current regimen. Reuse existing privacy and edit/delete infrastructure, verify owner-only access before storing private content.

### Pulse — living presence, not a notification engine
- Approved character: charming, slightly cheeky Southern gentleman / estate concierge; warm, observant, discreet, cultured, occasionally theatrical, emotionally responsive. Distinct rapport by resident, never patronizing or shaming.
- Active presence: specific actionable reminders and deadlines. Ambient presence: occasional in-app observations about actual room, time and estate activity. Responsive presence: acknowledge real accomplishments, changes and completed rituals. Silence is intentional; ambient dialogue should not generate push spam.
- Every actionable notification names the actual task, relevant context and timing; personality enhances rather than replaces information. Urgency and emotional tone must match circumstances. Examples (illustrative, not schedules): “The estate requires irrigation. 💧” followed by a hydration reminder; “The crown requires upkeep. 👑” followed by the actual hair-maintenance task; “Places, darling. 🎭” followed by appointment details. Avoid vague motivational filler.
- Dynamic dialogue rather than a small rotating phrase bank: use current room, resident, local time, verified activity, importance, emotional tone and recent dialogue history. Prevent repeated sayings and near-duplicates; use cooldowns and context-aware suppression. Consider a hybrid of lightweight local responses and fresh generation when appropriate, with cost, latency and privacy safeguards. Never invent activity or claim an action succeeded without confirmation.
- Ambient speech may appear as a small, naturally fading in-app bubble beside Pulse; keep it unobtrusive and accessible. Push is reserved for meaningful information. Consolidate simultaneous compatible reminders, deduplicate by event identity, respect preferences and quiet periods. Preserve action options Doing it now / Already done / Remind me in 30 minutes / Skip today where platform supports them; verify actual device behavior.
- Carry the character consistently through Inbox, acknowledgments, briefings and estate interactions. Keep sensitive context out of lock-screen copy and enforce resident-specific access.
- Next implementation: inspect current notification scheduling, delivery and templates; distinguish duplicate deliveries from separate tasks; audit action support and privacy. Prototype first-person Vanity composition before functional build. Verify commits, signed-in mobile navigation, visual alignment, performance, persistence and access separately. No application code, database schema or live schedules changed by this documentation entry.

## 2026-12-18 — The Vanity foundation implemented

- Residence > Personal Care & Routines now opens with The Vanity, a first-person dressing suite (portrait and landscape original artwork, Creole architecture, Hollywood Regency furnishings, magnolia ivory/champagne gold/cocoa wood), followed by the completed Apothecary. Room is the interface: subtle anchored gold interaction points plus a borderless text alternative for accessibility; no plaques, pills, stacked boxes or mandatory horizontal scrolling.
- Furnishings: dressing table (Skin), armoire (Hair), bathing alcove (Body), secretary desk (Maintenance and Professional Treatments), chaise (Care Journal and Beauty Archive), silver tray (Daily Care Rituals with Done-today logging), mirror (Personal Presentation). Each opens a focused detail view with search and add/edit/delete.
- Records reuse the owner-only Personal Care & Routines private space (`private_space_records`, content.category = "Vanity", content.vanity_area per furnishing). No new database, no perfume, no reminders activated. Generic entry list excludes Vanity records to avoid duplication.
- Notion Vanity/Beauty Cabinet content migration pending: Notion sign-in had expired at implementation time, so terminology/taxonomy follow the approved direction and no historical routines were imported or activated. Reconnect Notion to migrate inventory and routines, then review frequencies before any Pulse reminders.
- Verification: JS syntax checked; artwork visually inspected. Signed-in mobile/desktop QA and persistence check pending Jaycie's phone read.
- Notion reconnected 2026-12-18; Vanity/Beauty Cabinet content read (SKIN, HAIR, BODY, MAINTENANCE, Product Inventory, skincare routine, skin profile; skincare journal empty). A private 70-entry import bundle was prepared outside the public repo and an idempotent Import Notion bundle control added to The Vanity; import dedupes by furnishing area + title. Historical frequencies imported as notes only; no reminders activated.

### The Vanity foundation, separate room (2026-12-18)
The Vanity and The Apothecary are separate rooms under Residence → Personal Care & Routines, one at a time, Vanity default, flat text switch. The Vanity is a full-page first-person dressing suite scene (portrait and landscape artwork) with quiet gold dots matching the estate dots, furnishing navigation overlay, and detail sheets over the scene. Notion Vanity/Beauty Cabinet content imported once: 70 entries (Skin 16, Hair 24, Tray 14, Maintenance 12, Body 3, Mirror 1, Chaise 0). Tray marks today's weekday routines first. Historical frequencies remain notes; no reminders activated. Owner-only private records; no new database. Jaycie's phone read pending.


### 2026-12-18 — Vanity interface correction
Commit `7366192d64e51be4d157ef3903b52367f0818ac3`: preserve existing artwork and furniture destinations; remove obstructive title and navigation strip, preserve portrait image ratio, open furnishing details separately with named return. Existing record operations and privacy unchanged. Source verified; live mobile rendering and furnishing-specific interior designs remain to be verified/completed.


- Vanity full-bleed correction (`994a9efa90599284778d805487e9e5ca0651b96e`): room entrance uses viewport width, removes height-based width cap, preserves natural artwork ratio and percentage hotspots. Detail views retain normal width. Source verified; live visual check pending.

- Vanity vertical viewport correction (`8ea3669f074dfe15d0dd9e7a3652ef7a0f739d76`): extend portrait entrance below navigation using viewport-relative scene height and proportional image scaling; some edge cropping may occur. Live visual verification pending.

- Global Pulse/Home alignment (`9aaa769bb2d594e8ab5ba12062372d4756140d49`): shared safe-area-aware vertical centerline, preserve character dimensions, badge and welcome flight; attention state remains docked. Cache version updated. Source verified; visual verification pending.

- Pulse dismissal correction: pointer dismissal no longer forces focus onto creature; keyboard dismissal preserves focus. Suppress inactive arrival pseudo-elements; preserve welcome flight. Commits `270afaa9916f9544f1591833e0f3396cc3157d19`, `1c257d0b00cfa7d3822ab6f1cef2c67d19530e14`. Cache refreshed; visual confirmation pending. Personality direction remains approved, implementation pending.

- Living Estate climate first pass: `1a5e59a04577dd1851c53826a6eaa349c45ed936`, `f462604b3be14b270493dbcad1dd057bc9f082ed`, `e9342eec0ff4a3fde85401dc66bc9b74e58174f5`. Metairie-area weather refresh every 15 minutes; Central time lighting refresh each minute; green-pixel masked canvas foliage motion above 3 km/h, reduced-motion and hidden-page safeguards. Original art/fountain retained. Mask may include non-tree greenery; live visual calibration pending. Window illumination, ambient sound, astronomical dusk and network travel remain outstanding.

- Vanity viewport and furnishing approach (`cc44068056bfc8904e72f2e42f08c4a156886ce3`): measure remaining viewport rather than fixed masthead allowance; preserve artwork and hotspot coordinate plane; add cropped furnishing view above existing private records. JS syntax checked, cache refreshed. Crops are provisional, not individual drawer illustrations; live calibration pending. Estate motion remains unconfirmed by resident.

- Browser ivory parity: enforce only-light color scheme and explicit ivory header, menu, estate plaques and Pulse badge in final head style; refresh stylesheet URL. Browser screenshot verification pending; exact cause of prior browser-only dark palette unconfirmed.

- Vanity full bleed: remove duplicate personal-care heading/context and stacked room tabs; use one sibling-room switch, stop generic record rendering after dedicated rooms, fix scene to viewport below actual global masthead. No records deleted. Source syntax checked; live layout pending. Sibling switch temporarily bottom right in Vanity.

- Vanity framing correction: use full viewport image plane (object-fit:fill, same approach as Residence) instead of cover crop, retaining percentage hotspot alignment. Potential aspect-ratio distortion; live visual check pending.

- Vanity screenshot follow-up: protect masthead stacking and safe-area clearance; move compact Apothecary switch above Home dock. Full illustration retained. Live verification pending.

- Restore named Residence return in personal care rooms using existing residence tab navigation; compact overlay on Vanity scene, no new header row. Syntax checked; live verification pending.

- Apothecary independent Residence route: remove Vanity sibling switch, add dedicated dollhouse hotspot and tab, reuse existing owner-only health inventory renderer. Hotspot coordinates provisional; no new room art or database changes. JS syntax checked; live visual and routing verification pending.

- Dressing table first interaction batch: Skin opens three compartment controls, then filtered inventory object grid and individual record details/edit/delete. Existing private records reused; no new data or reminders. CSS drawer and generic bottle representations are provisional, not actual product photographs or illustrated drawer interiors. Syntax checked; live verification pending.

- Medical archive: explicit category filtering prevents Apothecary and unknown categories from falling into Medical History. Four independent clinical entrances, contextual search and biomarker trends, laboratory folders grouped by recorded date and available panel metadata. No database mutations. Syntax checked; authenticated visual verification pending.

- Global masthead refresh icon: reload current URL with fresh query parameter, preserve route hash and use existing editor exit protection when available. Does not clear login or private data. GitHub Pages deployment and installed iOS PWA behavior require live verification.

- Refresh correction: explicit refresh URL now resumes saved workspace rather than treating cache-busting navigation as fresh entry. Snapshot current route, binder section and Vanity furnishing; preserve role checks. Nested drawer/filter state not yet persisted. Syntax checked; live verification pending.

- Clinical presentation refinement: visible biomarker explorer, historical line charts for comparable measurements, single-result reference interval graphic when numeric bounds exist, flat diagnostic entries and lab folders without nested borders. No invented values or database changes. Syntax checked; live visual verification pending. Estate-wide design audit remains outstanding.

## Universal design consolidation — 2026-12-18
Shared runtime contract: `habitat-app/app/design-system.css` loaded after room styles. Cormorant Garamond display, Jost body, black text, existing ivory palette, antique gold, shared type scale and spacing tokens. Use these variables in new components; room-specific CSS owns spatial composition only. Preserve art, access, routes and data. Navigation text controls use no perimeter; action controls use one perimeter. No nested administrative boxes. Before accepting new work, check portrait/landscape, headings, controls, overlays, focus and overflow. Initial foundation is implemented; legacy CSS migration and authenticated visual audit remain outstanding. No database changes.

- Universal design batch 2: removed duplicated global color-law blocks from six stylesheets (base, world, health binder, sanctuary, family history, calendar); migrated legacy display font declarations to shared token; centralized navigation and action states without double borders; retain keyboard focus and spatial controls. Cache versions synchronized. Source verification only; authenticated visual audit and remaining inline styles pending.

- Universal design batch 3: extracted nine static inline style blocks into room-layouts.css preserving their relative order, shared display font token; standardized existing universal form editor and flattened health/family editorial surfaces, excluding Apothecary architectural cabinet. No changes to editor behavior, records or permissions. Runtime-injected styles and authenticated visual verification remain outstanding.

- Universal design batch 4: moved Vanity's dynamically injected stylesheet into room-layouts.css, with shared display typography and static room refinements taking precedence. Removed runtime style creation from app.js; syntax checked and cache versions synchronized. No data or navigation changes. Visual verification of the changed cascade and full component audit still required.

- Universal design batch 5: shared presentation.js editorial entry, lazy disclosure and date-aware SVG trend primitives; clinical archive first consumer. Shared CSS chart axes, points and typography. Distinct dates required for trend, exact measurements retained. Syntax checked; other rooms not yet migrated and live visual audit pending. No medical data changes.

- Universal design batch 6: inventoried 24 workspace routes and nine linked local stylesheets; migrated remaining legacy serif shorthand and Inter declaration in seven stylesheets; removed Pulse's duplicated global color law and base selected-control inset double border. Preserved intentional architectural frames. Cache versions synchronized. All 12 local linked JavaScript files parse successfully. This is a source-level audit, not authenticated visual acceptance: mobile/desktop screenshots, interaction tests, and remaining room-specific component adoption are outstanding. No data or permissions changed.

- Batch 7: source navigation check found no duplicate static HTML IDs and no data-tab targets missing their tab section. Mobile viewport includes viewport-fit=cover. Removed Vanity return inline styling, adopted shared editorial entry styling for non-skin records, and standardized category filters with accessible Press selection state. JS parses; cache versions updated. Authenticated rendering and interaction checks remain unverified.

- Music refinement: removed Releases/Watch kicker labels and suppressed heading pseudo-elements for Discography and Music Videos only. Music Videos now use horizontal snap rail with widescreen thumbnails; original links and discography unchanged. No explicit emoji found in current music heading source, so exact reported icon removal needs visual confirmation. JS syntax checked, cache versions updated.

- Care Team: dedicated provider identity reader with optional HTTPS portrait, initials fallback, structured practice/coverage/referral facts, contact actions and expandable notes. Existing edit/attachment and readonly guards preserved. Portraits not populated; no records changed. JS syntax checked; live verification pending. Design principle: progressive disclosure over walls of text.

- Health workspace navigation: Health Binder moved to first position to match existing return destination. Remaining tabs retain relative order. No routing or data changes; JS syntax checked, live verification pending.

- Navigation phase 1: source audit identified existing browser history, hardcoded masthead parent routing, and independent health subroutes. Health local navigation now snapshots prior state in a bounded in-memory trail; Back restores prior room/section and saved state fields. Care Team and Appointments retain peer navigation. Shared-space switch clears trail. Direct entry without local history falls back to Binder. JS parses. Global Back, external deep links, scroll/page restoration, refresh persistence and live testing remain outstanding.

- Navigation phase 2: masthead Back now consumes a bounded resident-scoped in-memory workspace trail before using existing structural parent fallback. Existing overlay and unsaved-editor guards retained; browser popstate resets local trail to prevent stale paths. Controller unit checks passed for sequential return, account separation and unavailable destination skipping; app.js syntax passed. Browser history synchronization, room-level state/scroll and live interaction tests remain pending. No artwork or database changes.

- Navigation phase 3: global Back dispatch prioritizes photo viewer, overlay, selected Shoot Book group, then active room's explicit local callback before workspace history. Vanity registers furnishing/drawer/item return handlers; Health registers its local trail. Apothecary photo manager uses existing overlay flow; no new Apothecary-specific routing. Both scripts parse; live interactions, editor-save restoration, body-region and other nested routes, browser synchronization remain unverified/outstanding. No data or artwork changes.

- Navigation phase 4: Vanity in-memory position tracks furnishing, drawer, selected record and search; restores after successful editor save and room rerender. Position cleared on room return and account change. Missing selected record falls back to drawer. JS syntax passed; live verification, scroll restoration, refresh persistence and other room state remain pending.

- Navigation phase 5: Body Explorer local Back closes region detail or region markers before delegating to health journey. Refresh snapshot includes organ index; restored Vanity furnishing is scoped to signed-in owner to avoid initial reset. Both scripts parse. No new persistent private record identifiers or search queries; deeper Vanity refresh, browser history synchronization and live tests outstanding.

- Navigation phase 6: clean workspace browser entries store resident-scoped route-only trail; popstate restores matching trail without overwriting traversed entry. Masthead Back uses browser traversal for matching clean workspace entries, otherwise retains explicit route fallback. Syntax and trail snapshot/restore/account separation checks passed. Overlay history entries and nested room state are not fully synchronized; browser/device interaction testing pending. No records or artwork changed.

- Navigation closure pass: overlay push/replace entries retain workspace trail and owner metadata; popstate only restores matching resident snapshots and visible destinations; masthead native traversal excludes overlay-derived entries; missing stack handled. Syntax passed. Existing duplicate browser entries after overlay close, nested room browser traversal and authenticated interaction testing still outstanding; not a complete navigation release.

- Navigation guard correction: tab overlay cleanup preserves outer navBack flag, popstate cleanup uses explicit arguments, fallback parent return does not record a new forward journey, overlay opening snapshots prior page. Syntax passed. Duplicate closed-overlay history entries and nested browser traversal still require interaction testing and further work; no release certification.

- Viewport regression correction: shared heading sizes now low-specificity defaults rather than important overrides, allowing room-specific sizing to win. Header flex children can shrink. No art, hotspot coordinates, or overflow clipping changed. Static CSS inspection only; actual viewport fit needs device verification.

- Residence exit: masthead Back on Residence returns directly to Estate and clears the in-memory journey rather than revisiting a child room. Syntax checked; browser-native history and live interaction not verified.

## Apothecary realistic botanical jars — 2026-12-24
Recreated the approved apothecary artwork as individual generated jar assets (not cropped from the reference): glass mason jars, antique gold lids, blank ornate ivory fleur-de-lis labels with dynamic HTML label text (name, scientific name, form). Contents per purchased form, including Tulsi as green powder and MSM as white crystals/non-botanical; Psyllium Husk purchase remains unconfirmed. Custom jars select powder/crystals/flowers/leaves/seeds/roots/pods/whole spice templates with live preview and dynamic labels. Existing profiles, tabs, Formulation Notebook, batch registration, private texture/packaging photos, Supabase private inventory preserved. Desktop/source verification only; Jaycie phone check pending. Vanity phone verification remains pending separately.

Apothecary alignment pass 2026-12-24: jar assets normalized to identical geometry (lid top, bottom, center) so shelves align; dynamic label text confined to the baked label zone with container-unit auto-fit sizing for long names/scientific names including custom jars; duplicate name under botanical jars removed; cabinet cells uniform, shelves full width, final row shelf background. Phone verification by Jaycie pending.

## Feed Director import and preview — 2026-12-28

Feed Director gained a grid-bundle import (one manifest `.json` selected together with its cover images, matched by file name; posts import as published in manifest order with caption, kind, pin, source ID/URL/date and a SHA-256 content hash), cover/screenshot import in the same picker (each screenshot is one published reference tile titled from its filename, never sliced), and content-hash dedupe on the existing Add published/draft covers, with imported/skipped counts reported and selection order preserved. Re-importing a bundle skips posts already in the plan by source ID or content hash and updates only the pin (maximum three) and missing source metadata on published matches; captions, covers, framing, hidden state and drafts are untouched, and existing order is kept unless "Refresh published order" is checked, which keeps drafts at the front in their order and puts published tiles in manifest order. Covers saved before content hashes existed are fetched once via their signed URLs to store a hash (capped, best effort) so the first saved direction can be recognised on re-import. Edit / Feed preview modes added: preview is the clean grid with plan name and mode toggle only, no marks, sidebar or controls, tiles not draggable, hidden/unpinned simulation reflected; edit marks published tiles LIVE with a solid gold inset and drafts DRAFT with a dashed gold inset, PIN where pinned. Primary buttons, file-picker button and tile marks moved from dark surfaces to ivory with black text and antique gold borders; no pill buttons. Export includes source fields, and the editor shows the source link and posted/imported dates for published imports. Item fields are additive and optional (`source_id`, `source_url`, `source_created_at`, `source_hash`, `imported_at`), so existing plans load unchanged. JS syntax checked; phone check pending.
Feed Director overlay correction 2026-12-28: rectangle LIVE/DRAFT/REEL labels removed from covers at Jaycie's direction; status now sits as quiet text below each tile in edit mode only, feed preview has zero overlays. Phone check pending.
