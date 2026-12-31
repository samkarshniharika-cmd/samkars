# SAMKARSH website and admin platform

This project uses the approved SAMKARSH demo as its frontend baseline. The files in `public/` are the running application UI; original logo and photography are under `public/assets/`. The approved source bundle is preserved in `reference-pack/`.

## Run the local preview

The local preview is running at **http://localhost:3000**. The public site works without a database by rendering the approved bundled defaults. `/admin` redirects to the protected dashboard at `/#admin/overview`.

The backend is Express + TypeScript + Prisma + PostgreSQL. Admin login, server persistence, page-view analytics, lead inbox, uploads and audit history require PostgreSQL. No PostgreSQL service is available in this environment, so those database-backed operations are not currently active. An attempted PostgreSQL installer was canceled; this project does not retry installation automatically.

## Set up a database-backed local environment

1. Install PostgreSQL 15+ and create a database and least-privilege user.
2. Copy `.env.example` to `.env`; set `DATABASE_URL`, `APP_ORIGIN=http://localhost:3000`, and a random `AUTH_SECRET` of at least 32 characters.
3. Install packages with `npm install`.
4. Generate the Prisma client and apply the checked-in migration with `npm run db:generate` and `npm run db:migrate`.
5. Seed the exact approved demo content with `npm run db:seed`. The seed is idempotent and does not include browser demo records or fake analytics.
6. Set `ADMIN_EMAIL`, `ADMIN_NAME`, and a unique strong `ADMIN_PASSWORD` in the process environment, then run `npm run admin:create` to create the first Super Admin.
7. Start with `npm run dev` or `npm start`. Visit `http://localhost:3000` and `http://localhost:3000/admin`.

Set SMTP variables from `.env.example` to enable enquiry notification email. Without them, database submission works but email is not sent. Keep `.env`, credentials and uploaded files out of Git.

## Verification completed here

- `node --check public/app.js` passed.
- `npm run db:generate` passed.
- `npm run build` passed.
- Local HTTP checks returned 200 for `/` and `{"status":"ok"}` for `/api/health`.
- PostgreSQL service and listener checks found no local database. Database migrations, login, durable edits and form persistence could not be exercised here.

## Deployment notes

The current backend requires a Node.js-capable host and PostgreSQL. Before production, configure HTTPS, secrets, SMTP, persistent upload storage, database backups and an authorized admin account. Do not deploy or replace a live website until the owner approves the destination and deployment.
