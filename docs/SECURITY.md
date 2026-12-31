# Security checklist

- [x] No administrator password, database password, or signing key committed to source.
- [x] Passwords are verified and hashed with Argon2id.
- [x] Random opaque session tokens are stored as hashes in PostgreSQL; cookies are HttpOnly and SameSite strict, and production cookies require HTTPS.
- [x] Admin routes verify an active database session and role on the server.
- [x] Dashboard mutations validate origin and a session-bound CSRF token.
- [x] Request bodies are bounded and validated; Prisma uses parameterized queries.
- [x] Login and public lead submission have rate limits.
- [x] Media uploads are size-limited, MIME-allowlisted, signature-checked and assigned server-generated names.
- [x] Mutations create audit events for content, users, settings, media, leads, and login.
- [ ] Add two-factor authentication and account recovery/password reset.
- [ ] Replace in-memory rate limits with a shared production store.
- [ ] Move uploaded media to private, access-controlled object storage and scan uploads as required by deployment policy.
- [ ] Configure HTTPS, security headers at the edge, alerting, encrypted backup retention, and restore drills.
- [ ] Review privacy, terms, cookie and retention language with the owner before publishing.

Do not expose the admin dashboard over plain HTTP on a public network. Create the initial Super Admin only from a trusted deployment shell and remove its temporary password from the shell environment afterward.
