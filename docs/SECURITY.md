# Security Architecture & Decisions

Security is a core design requirement for Plov Chrok. Below are the key security-sensitive implementation decisions:

## 1. Authentication & Authorization

- **No Public Registration**: There is no public signup endpoint for administrators. Admin accounts are provisioned out-of-band via the seed script (`ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`) or direct database administration.
- **Argon2id Password Hashing**: Passwords are hashed and verified using `argon2id` (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`). When a login email does not exist, a dummy Argon2id verification runs so response timing does not leak account existence.
- **HTTP-Only, SameSite Cookies**: Admin JWT sessions are issued exclusively via an `HttpOnly`, `SameSite=Lax` (configurable), `Secure` (in production) cookie (`plov_chrok_admin_session`). The JWT is never returned in JSON response bodies and never stored in `localStorage` or `sessionStorage`.
- **Same-Origin API Proxy**: Next.js rewrites `/api/*` server-side to `API_INTERNAL_URL`, keeping admin auth cookies first-party (`SameSite=Lax`) in production (Vercel → Railway) while preventing exposure of internal backend hostnames or credentials to the browser.
- **Route Guards & RBAC**: Every route in `AdminReportsController` and `/api/admin/auth/me` is protected by `AdminAuthGuard` (verifies JWT and confirms the admin still exists in PostgreSQL) and `RolesGuard` (`@Roles('ADMIN', 'SUPER_ADMIN')`).

## 2. API Input Validation & Abuse Prevention

- **Strict DTO Validation**: NestJS `ValidationPipe` runs globally with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`. Unexpected properties (such as attempting to pass `verificationStatus: "Verified"` on public `POST /api/reports`) are rejected with `400 Bad Request`.
- **Dual Validation**: Frontend forms validate with Zod (`@plov-chrok/shared`) for immediate user feedback; the NestJS backend independently enforces `class-validator` rules, Cambodia coordinate bounds (`9.8–14.8` lat, `102.2–107.7` lng), valid `AdministrativeArea` existence in PostgreSQL, and non-future dates.
- **XSS & Text Sanitization**: User-submitted text (`roadName`, `locationDescription`, `adminNotes`) is stripped of HTML tags and control characters via `sanitizeTextInput`. Map popups render text via `textContent` instead of raw HTML string interpolation.
- **CSV Formula Injection Protection**: CSV exports prefix cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before RFC-4180 quoting so spreadsheet software cannot execute formulas.
- **Rate Limiting & Anti-Spam**:
  - Public `POST /api/reports` is throttled (`10 requests / 60s` per IP via `@nestjs/throttler`, with `trust proxy` enabled for Railway/Vercel).
  - Admin `POST /api/admin/auth/login` is throttled (`5 requests / 60s` per IP).
  - An invisible honeypot field (`website`) rejects automated bot form-fillers.
  - Non-PII duplicate detection blocks identical payload fingerprints within 15 minutes and PostGIS `ST_DWithin(..., 30m)` spatial-temporal duplicates within 10 minutes.
- **Safe Error Handling**: `SafeHttpExceptionFilter` logs full stack traces server-side while returning sanitized messages without exposing stack traces, SQL errors, or Prisma internals to clients.
- **HTTP Headers & CORS**: `helmet()` is enabled on NestJS, `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff` are set on Next.js, and CORS restricts origins strictly to `ALLOWED_ORIGINS`.

## 3. Privacy & Data Minimization

- **Zero Respondent PII**: The platform does not collect names, emails, phone numbers, home addresses, or raw IP addresses in the database.
- **No Device GPS Tracking**: Next.js sends `Permissions-Policy: geolocation=()` so the browser cannot request respondent GPS coordinates. Only road locations manually pinned by the respondent are stored.
- **Verification Separation**: Every public report defaults to `verificationStatus = 'Pending'` and is never exposed publicly; raw data is accessible only to authenticated administrators.
