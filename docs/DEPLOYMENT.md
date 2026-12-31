# Deployment notes

1. Provision PostgreSQL with TLS and automated encrypted backups.
2. Build the TypeScript app with `npm ci`, `npm run db:generate`, and `npm run build`.
3. Supply `DATABASE_URL`, `APP_ORIGIN`, and `AUTH_SECRET` from the host secret manager. Set `NODE_ENV=production`.
4. Apply schema changes with `npm run db:migrate` as a release step.
5. Place the app behind an HTTPS reverse proxy. Forward the original client IP only from trusted proxies; `trust proxy` is enabled in production.
6. Run the process with `npm start`. Use a persistent volume for uploads until object storage is implemented.
7. Configure SMTP credentials if email notifications are needed. Verify DNS/SPF/DKIM and test delivery.
8. Configure health checks against `/api/health` and watch application logs, database health, storage capacity, and failed email notifications.

The included app does not provision hosting, object storage, SMTP, Google Analytics, or Search Console. Back up the database outside this application and test restores before launch.
