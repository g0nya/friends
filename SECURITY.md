# Security model

This document maps each security requirement to where it is enforced in the code.

## Authentication & sessions
- **Password hashing:** Argon2id (`auth.service.ts`, `ARGON2_OPTS`) with OWASP-baseline cost (19 MiB, t=2). Never store or log plaintext.
- **JWT access tokens:** short-lived (15 min default), signed with `JWT_ACCESS_SECRET`, sent as `Authorization: Bearer`. Stateless; carry `sub/role/emailVerified`.
- **Refresh tokens:** opaque 48-byte random strings; **only SHA-256 hashes are stored** (`refresh_tokens.token_hash`). Delivered in an `httpOnly`, `Secure` (prod), `SameSite=Lax` cookie scoped to `/api/v1/auth`.
- **Refresh rotation + theft detection:** every refresh issues a new token in the same `familyId` and revokes the old one. Presenting an already-revoked token revokes the whole family (`token.service.rotate`).
- **Email verification & password reset:** single-use, hashed, time-boxed tokens (`verification_tokens`). Password reset revokes all sessions.
- **Session invalidation:** password change → `revokeAllForUser`.

## Authorization
- **Guards:** `JwtAuthGuard` (per-route), `RolesGuard` + `@Roles()` for RBAC (USER/MODERATOR/ADMIN), `OptionalJwtAuthGuard` for endpoints whose output depends on the viewer.
- **Resource ownership:** organizer-only actions assert `organizerId === userId` (`events.service.assertOrganizer`).
- **Privacy policy:** centralized in `events.access.ts`. Exact address & geo and chat are restricted to `ORGANIZER`/`APPROVED`. `PRIVATE` events are excluded from search and return 404 to non-participants.

## Input handling
- **SQL injection:** all DB access via Prisma (parameterized). No raw string-built SQL. The one `$queryRaw` is a static `SELECT 1` health check.
- **DTO validation:** global `ValidationPipe` with `whitelist + forbidNonWhitelisted + transform`. Every endpoint has class-validator DTOs.
- **XSS:** API returns JSON only; React escapes by default. No `dangerouslySetInnerHTML`. CSP restricts script sources.

## Network & headers
- **Helmet:** CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `frameAncestors 'none'`, referrer policy (`main.ts`).
- **HSTS:** enabled in production (1 year, includeSubDomains, preload) via Helmet + nginx.
- **CORS:** explicit origin allowlist with credentials; restricted methods/headers.
- **CSRF:** API auth is Bearer-token based (not ambient cookies), so cross-site form posts cannot authenticate. The only cookie-bearing endpoints are `/auth/refresh` and `/auth/logout`, protected by `SameSite=Lax` + path scoping; `csrf-csrf` double-submit tokens are available to harden these further if cookie auth is broadened.
- **TLS:** terminated at nginx; HTTP → HTTPS redirect.

## Rate limiting & anti-abuse
- **Global throttling:** `@nestjs/throttler` (100 req/min/IP).
- **Tighter auth limits:** `@Throttle` on register (5/min), login (10/min), forgot-password (3/min).
- **Brute-force lockout:** per-email+IP counter in Redis (`auth.service`), 5 attempts / 15 min, then 429.
- **CAPTCHA / anti-bot:** Cloudflare Turnstile verified server-side (`captcha.service`); required on register and after repeated login failures.

## File uploads
- **Pre-signed direct upload** into a private **quarantine** bucket (`media.service`).
- **MIME allowlist + size limit** checked before issuing the URL.
- **Magic-byte verification** on confirm (content must match declared type) — declared `Content-Type` is never trusted alone.
- **Antivirus:** ClamAV scan of the buffer; **fail-closed** (unscannable/infected files are deleted, never promoted). Clean files are moved to the public bucket.

## Auditing & observability
- **Audit log:** `@Audit()` + `AuditInterceptor` write `audit_logs` rows for sensitive actions (auth, event/participant/review/moderation/admin). Actor, IP, target captured.
- **Moderation log:** every moderator action recorded in `moderation_actions`.
- **Structured logging:** pino with secret/PII redaction (`authorization`, `cookie`, `set-cookie`).
- **Error handling:** global filter returns a uniform shape and never leaks stack traces; 5xx logged server-side. Sentry DSN wired via env.

## Secrets & config
- Required secrets validated at boot (`env.validation.ts`); JWT secrets must be ≥32 chars; `COOKIE_SECURE` must be true in production.
- `.env` is git-ignored; `.env.example` documents every variable.
