# Proofly

**Proof of work, made simple.**

Proofly is a lightweight client collaboration portal for freelancers, developers, and small teams. Publish a progress update, share one link, and let a client review the work and approve it—or request changes—without creating an account.

> **One link. Zero status meetings.**

## The problem

Project progress is often scattered across chat threads, screenshots, and meetings. Clients may not know what is ready to review or how to provide a clear decision. Proofly brings the update, its supporting evidence, and the client’s response into one simple workflow.

## How it works

1. A developer signs in and posts a project update.
2. They share a private review link with the client.
3. The client reviews the update and any attached evidence, then approves it or requests changes with optional feedback.
4. The developer sees the decision and can follow the project’s review history.

Clients do not need a Proofly account to review a shared project.

## Live demo

https://proofly.panchalkalpesh.workers.dev/

## Features

- Developer email/password sign-in (Supabase Auth)
- Create projects and publish progress updates with optional screenshot evidence
- One private share link per project: hashed token, revocable, optional expiry
- Public client portal (no account): review updates, approve or request changes with feedback
- Decision history with timestamps, visible to the developer
- Owner-only data via Row Level Security; private Storage bucket with short-lived signed URLs

See [PLAN.md](PLAN.md) for the plan and [ARCHITECTURE.md](ARCHITECTURE.md) for the design.

## Tech

React, TypeScript and Vite on Cloudflare; Supabase Auth, Postgres + RLS, Storage and an Edge Function (`evidence-urls`). Client-link actions run as `SECURITY DEFINER` Postgres functions. Schema: `supabase/migrations/`.

## Running locally

1. `npm install`
2. Create a Supabase project and run the SQL in `supabase/migrations/` in order. Deploy `supabase/functions/evidence-urls` with "Verify JWT" off.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key only; never the service-role key).
4. `npm run dev`

## Hackathon demo

The primary demo is a complete review loop: publish an update as the developer, open its share link in a separate browser session, submit a client decision, and show that decision persisted in the developer workspace.
