# THE HABITAT — Development continuity

Updated 2026-12-13. Read this file before beginning any new development session. Update it after each verified change. This is a public-safe engineering handoff; never include personal records, private plans, credentials, or sensitive data here.

## Current phase: refinement, not reconstruction
- Existing migration and consolidation are accepted as complete; no specific missing migrated record has been identified. Do not repeat either without evidence of a defect.
- Preserve the current menu, hierarchy, working editing controls, and existing data. Shoot Book, Credentials and Brand Board are not current redesign priorities.
- Live application: `habitat-app/app/index.html`, `app.js`, `style.css`. Root index is legacy. Use GitHub and Supabase, not Netlify. Do not change repository visibility without approval.
- Original HTML prototypes and recordings are references to elevate, not templates to reproduce literally.

## Immediate priorities
1. Music: rethink the artist experience; image-led profile, discography, screen credits and career material, with artwork and platform logos. Avoid dense text and pill tabs. Confirm exact section architecture against existing data and reference designs.
2. Press and Media Archive: editorial layouts, publication identities, imagery and clear hierarchy.
3. Partnerships: accurate brand logos, product images and links; preserve existing organization.
4. Global UX: replace remaining pill navigation with professional alternatives; use unobtrusive three-dot actions without decorative circles; preserve the approved menu; improve navigation, responsive behavior, load speed and storage efficiency.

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
Inspect the current Music rendering and original visual references; develop an elevated editorial experience without changing database structure unnecessarily.

## 2026-12-14 refinement pass
- CSS commit `b1b2716196b519ba15a66cc8037afeda4cf77d1c`: transparent overflow ellipses with 44px touch targets; flat interactive filter controls. Department menu unchanged. Live visual verification pending.

## Live / Build Mode decision
Approved: Live is the default experience, including ordinary logging and workflow actions. Build exposes structural editing and customization. Mode is session-local, independent per user, and never changes permissions. Initial implementation hides existing quiet-edit menus and shared addAdminAction controls in Live, exposes them in Build with text Edit affordances, and resets on session change. Remaining direct edit controls and operational add-action classification require audit; no drag/drop or layout customization yet. JS syntax checked; live browser verification pending. JS commit `2370c86768f855dccb4e3eb1f0a05ae5e63b3d38`.

- Build Mode second pass: classify operational project creation, linking equipment, opportunity creation and navigation as Live actions; hide direct image fit, cover selection, identity editing and named structural action groups in Live. Existing Residence entry creation retained. JS syntax passed; authenticated visual and interaction testing still pending. Residence record reading currently opens its existing editor and needs a dedicated reader before full mode separation.

- Residence reader added in `cdb8f3df34dc8f6dc9562b7402889b7369363c86`: record titles open read-only notes/category and authenticated attachment downloads, with editing exposed in Build. Existing editor and record creation retained. No database or permission changes. JS syntax passed; browser and account-level tests pending.

- Overlay mode controls: collection and detail overlays now expose the same session mode switch, synchronized with the main header; editor overlay excluded to protect in-progress editing. JS syntax passed. Browser verification pending. Commit `e24d2cc5ec5d04e43d0b227949668117175319fd`.
