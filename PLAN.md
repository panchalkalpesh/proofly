# Proofly — Hackathon Plan

## Goal

Deliver and submit a deployed, understandable product that completes this workflow with real persisted data:

**Developer publishes an update → client reviews through a share link → client approves or requests changes → developer sees the decision.**

The client must not need an account. A working end-to-end loop is more valuable than a broad collection of unfinished features.

## Scope and priorities

### P0 — Required for the MVP

- Developer authentication.
- Create or select a project.
- Create and persist a progress update.
- Generate and copy a client review link.
- Display permitted project updates to the client without requiring sign-in.
- Let the client approve or request changes, optionally with feedback.
- Persist and display the resulting status.
- Owner-level access controls for developer operations.
- Public deployment and a verified live demo.

### P1 — Add only after P0 works

- Upload and display screenshots or other evidence.
- Approval history and clearer status badges.
- Empty, loading, and error states.
- Mobile layout and visual polish.
- Realtime status refresh, if straightforward and reliable.

### P2 — Defer unless there is ample time

- Email notifications, GitHub integrations, AI summaries, multiple-project workflows, analytics, and billing.

## Event-day execution sequence

The event rules described in the source planning material require the implementation artifacts to be created during the event. Confirm the current official rules before participating. Use this file only as a high-level guide; do not bring or copy prewritten code, SQL, screens, diagrams, or prompts if the rules prohibit them.

### Phase 1 — Initialize and deploy a shell

- Confirm the event account and submission requirements.
- Create the app, connect a new public repository, and configure the Supabase project.
- Start the development server and deploy a minimal public page.
- Establish the product name and clear value proposition on the landing view.

**Exit check:** Public application URL loads and Supabase project is available.

### Phase 2 — Build the developer workflow

- Add developer sign-in.
- Add the minimum project and update flows.
- Persist updates in Supabase and render them as a timeline.
- Add owner-level RLS and test with an authenticated user.

**Exit check:** A developer can create an update and see it after reloading.

### Phase 3 — Complete the client approval loop

- Generate a high-entropy share token and create a shareable URL.
- Add the public client view, with server-side token validation.
- Show only the information permitted for that share link.
- Implement approve and request-changes actions with optional feedback.
- Persist decisions and show the result to the developer.

**Exit check:** Two separate browser sessions complete the full workflow against live Supabase data.

### Phase 4 — Verify and submit

- Test the deployed URL, not only localhost.
- Check the page title, description, icon, initial view, and submission preview.
- Verify the correct public repository and Supabase project are associated with the submission.
- Submit once the core workflow works and the preview clearly communicates the product. The source plan recommends targeting roughly minute 55–60, but use the current event rules and prioritize a working, legible preview over an exact timestamp.

**Exit check:** Submission links to the working public application and the preview represents the product accurately.

### Phase 5 — Improve without destabilizing the MVP

- Add evidence uploads using private Storage and authorized access.
- Improve status visibility, loading/error states, and mobile usability.
- Re-test the full workflow after each significant change.
- Make meaningful commits throughout the event, reflecting genuine work as it happens.

**Exit check:** The live app remains demo-ready and the repository reflects event-day development.

## Final acceptance checklist

- [ ] Developer can sign in and create a project update.
- [ ] Update and decision persist in Supabase.
- [ ] Client can review through a share link without signing in.
- [ ] Client can approve or request changes and optionally leave a note.
- [ ] Developer can see the recorded decision.
- [ ] A user cannot access another developer’s private workspace.
- [ ] Invalid, expired, or revoked links are rejected if those controls are implemented.
- [ ] Public deployment works in separate browser sessions.
- [ ] Public repository and correct Supabase project are connected to the submission.
- [ ] Preview, title, description, and icon are checked before submission.
- [ ] Demo can be delivered clearly in about three minutes.

## Demo outline

1. **Problem (20–30 seconds):** Updates and approvals get lost in meetings and message threads.
2. **Developer view:** Publish an update with evidence if available; copy the share link.
3. **Client view:** Open the link in a separate session, review, and approve or request changes.
4. **Show the result:** Return to the developer view and show the persisted decision.
5. **Technology and value:** Briefly explain Supabase Auth, Postgres/RLS, and any Storage or Edge Function usage actually implemented.

Be accurate about what is implemented; do not present planned features as working functionality.
