# Proofly — Architecture

## 1. System overview

Proofly has two experiences:

- **Developer workspace:** authenticated project owners create progress updates and share a review link.
- **Client review page:** a client uses a bearer-style share token to view permitted project information and submit an approval decision without creating an account.

The browser communicates with Supabase for authenticated owner operations. Client-link operations go through a trusted server-side boundary (planned as Supabase Edge Functions) so the browser never receives unrestricted database credentials or direct access to private project records.

```text
Developer browser ── Supabase Auth / RLS ── Postgres
       │                                      │
       └────────── private evidence ───── Supabase Storage

Client browser ── share token ── Edge Function ── Postgres
                                      │
                                      └── authorized evidence access
```

> **Implementation note:** The MVP implements the token-gated client workflow as `SECURITY DEFINER` Postgres functions called via Supabase RPC (`get_shared_project`, `submit_decision`, `create_share_link`, `revoke_share_links`) instead of Edge Functions. The security model is the same: only a token hash is stored, tokens are validated server-side, and clients have no direct table access. The schema lives in `supabase/migrations/`.

## 2. Planned stack

- **Frontend:** React + TypeScript + Vite; responsive single-page application.
- **Backend platform:** Supabase.
- **Identity:** Supabase Auth for developers.
- **Database:** Supabase PostgreSQL with Row Level Security.
- **Server-side public workflow:** Supabase Edge Functions validate share tokens and process client decisions.
- **File storage:** private Supabase Storage bucket for optional evidence images.
- **Hosting:** a public frontend host such as Vercel.

The stack is a target, not a claim that these components are already implemented.

## 3. Application routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Product explanation and entry point. |
| `/dashboard` | Authenticated developer | Project overview and update timeline. |
| `/project/:id` | Project owner | Create updates and manage sharing. |
| `/p/:token` | Public, token-authorized | Client review and approval workflow. |

Route names may change during implementation. Route hiding is not an access-control mechanism; authorization must be enforced by Supabase policies and the server-side client workflow.

## 4. Data model

Keep the MVP focused on four logical entities. Field names and normalization can be adjusted as implementation begins.

### `projects`

- `id` — project identifier.
- `owner_id` — authenticated developer (`auth.uid()`).
- `title`, optional `client_name` and description.
- `status`, `created_at`, `updated_at`.

### `updates`

- `id`, `project_id`.
- `title`, `body` or notes.
- `status` — pending, approved, or changes requested (or derive current status from the latest decision).
- Optional evidence object references.
- `created_at`, `updated_at`.

### `share_links`

- `id`, `project_id`.
- `token_hash` — hash of a randomly generated, high-entropy token; do not store the raw token.
- `expires_at`, `revoked_at`, `created_at`.

### `approvals`

- `id`, `update_id`, `share_link_id`.
- `decision` — approved or changes requested.
- Optional client feedback.
- `created_at`.

Relationships: one owner has projects; a project has updates and share links; updates can have a history of approval decisions. Preserve decisions as an audit trail rather than silently overwriting history. For the hackathon MVP, one project and one active share link can be enough for a developer.

## 5. Authorization and data flow

### Developer operations

1. Developer authenticates with Supabase Auth.
2. Browser performs owner operations using the authenticated Supabase session.
3. RLS policies restrict project reads and writes to `owner_id = auth.uid()`.
4. Update policies verify ownership through the associated project; users must not be able to attach an update to another owner’s project.
5. Storage access is likewise restricted to the owning user/project.

### Client review and decision

1. The developer creates a cryptographically random share token and shares the raw token only in the URL.
2. The database stores a hash, not the raw token. Tokens should be revocable and may have an expiry.
3. The client page sends the token to a server-side Edge Function.
4. The function hashes and validates the token, checks expiry/revocation, then returns only fields intended for client review.
5. For a decision, the function validates the token again and verifies the update belongs to the project associated with that share link.
6. The function records the decision and optional feedback, without allowing changes to ownership or developer-only project fields.

The Supabase service-role key, if required in the Edge Function, must remain server-side and must never be embedded in frontend environment variables or browser bundles. Validate all inputs and return only the minimum permitted data.

## 6. Evidence storage

Evidence uploads are a P1 enhancement; the approval loop should work without them. If implemented:

- Use a private Storage bucket.
- Store object paths/references in the database, not long-lived public URLs.
- Restrict upload and owner access with appropriate Storage policies.
- For client display, issue short-lived signed URLs only after validating the share token and confirming that the object belongs to the shared project.
- Enforce reasonable file type and size limits in the application and server-side path.

## 7. Supabase responsibilities

| Supabase feature | Role in Proofly |
|---|---|
| Auth | Developer identity and authenticated sessions. |
| PostgreSQL | Projects, progress updates, links, and decision history. |
| RLS | Enforce owner-only access for developer data. |
| Edge Functions | Validate client tokens and handle public review/decision operations. |
| Storage | Optional private screenshots or evidence files. |

A genuine database read/write is the minimum functional proof of Supabase usage; the intended design uses multiple Supabase features while keeping the core workflow small.

## 8. Security and correctness checklist

- Never trust project or update identifiers supplied by the client without checking their relationship to the validated share link.
- Never expose the service-role key or unrestricted database credentials to the browser.
- Enable and test RLS on owner-controlled tables.
- Do not let public clients modify ownership, project configuration, or developer-only fields.
- Reject invalid, expired, and revoked share tokens.
- Preserve approval decisions with timestamps and feedback.
- Avoid returning unrelated project data from public endpoints.
- Test using separate developer and client browser sessions, including an unauthorized owner access check.

## 9. MVP trade-offs

The deadline favors one complete workflow over a general project-management product. Keep multi-project management, notifications, AI, GitHub integrations, billing, and advanced analytics out of the MVP. Add uploads and visual polish only after the deployed approval loop passes end-to-end testing.
