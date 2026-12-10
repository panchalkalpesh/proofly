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

## Project status

Proofly is a hackathon project in development. The planned MVP is the complete developer-to-client approval loop backed by Supabase. See [PLAN.md](PLAN.md) for the execution plan and [ARCHITECTURE.md](ARCHITECTURE.md) for the proposed technical design. Features described as planned are not necessarily implemented yet.

## Planned technology

- React, TypeScript, and Vite
- Supabase Auth and PostgreSQL
- Row Level Security for owner data
- Supabase Edge Functions for token-authorized client access and decisions
- Supabase Storage for optional private evidence attachments
- Vercel or another public host for the deployed application

## Running locally

Local setup instructions will be added when the application scaffold and environment-variable names are established. The application will require a Supabase project; never commit secrets or expose a service-role key in frontend code.

## Hackathon demo

The primary demo is a complete review loop: publish an update as the developer, open its share link in a separate browser session, submit a client decision, and show that decision persisted in the developer workspace.
