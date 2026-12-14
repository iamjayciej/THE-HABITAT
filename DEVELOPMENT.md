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
