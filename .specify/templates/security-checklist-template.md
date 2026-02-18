# Security Checklist: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`
**Generated**: [DATE]
**Constitution**: v1.1.0 (Section IV)
**Reviewer**: [NAME]

---

## Purpose

This checklist validates compliance with **Constitution Section IV: Security by Default** (9 principles: IV.A through IV.I).

**How to Use**:
1. Review each applicable section during code review
2. Check items that pass verification
3. Mark ⚠️ FAIL for items that don't pass
4. Document violations in "Findings" section
5. All items MUST pass before merge approval

**Applicability**: Only complete sections marked "Applicable: Yes" in `specs/[###-feature-name]/plan.md` Constitution Check.

---

## IV.A: Authentication & Authorization

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Backend Authentication

- [ ] JWT secret (or session secret) loaded from environment variables (`process.env.JWT_SECRET`)
- [ ] No authentication secrets hardcoded in source code
- [ ] Passwords hashed using bcrypt with cost factor ≥ 12 (or argon2)
- [ ] `password_hash` stored in database, NOT `password` (plaintext)
- [ ] Authentication middleware applied to all protected routes
- [ ] Token expiration configured (recommended: 1 hour for access tokens)
- [ ] Refresh tokens rotate on use (if refresh flow implemented)

### Authorization Checks

- [ ] Authorization logic exists ONLY in backend (not frontend)
- [ ] User permissions validated on every protected endpoint
- [ ] Frontend authorization checks (if any) are for UX only, not security
- [ ] API returns 401 Unauthorized for invalid/missing auth tokens
- [ ] API returns 403 Forbidden for insufficient permissions (if roles exist)

### Session Management

- [ ] Sessions expire after configured inactivity period
- [ ] Logout invalidates server-side session/token
- [ ] Password reset tokens are single-use
- [ ] Password reset tokens expire within 15 minutes
- [ ] Account lockout implemented after N failed login attempts (optional but recommended)

**Section IV.A Notes**: [Document any findings or N/A justifications]

---

## IV.B: Input Validation & Sanitization

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Server-Side Validation

- [ ] ALL user inputs validated on server (backend is authoritative)
- [ ] Frontend validation (if present) is for UX only, backend re-validates
- [ ] Input types validated (e.g., expecting integer, reject strings)
- [ ] Input ranges validated (e.g., rating 1-5, reject 0 or 10)
- [ ] Input length limits enforced (match database column constraints)
- [ ] Email format validated using regex or library (server-side)
- [ ] Whitelist validation used where possible (not blacklist)

### SQL Injection Prevention

- [ ] All database queries use parameterized statements (e.g., `$1`, `$2` in PostgreSQL)
- [ ] OR: ORM used with protected methods (e.g., Django ORM, Sequelize)
- [ ] No string interpolation in SQL queries (e.g., NO `"SELECT * FROM users WHERE email = '${email}'"`)
- [ ] Grep search confirms: no raw SQL string concatenation with user input
- [ ] Dynamic query builders (if used) use parameterization

### File Uploads (if applicable)

- [ ] File type validated (whitelist of allowed extensions/MIME types)
- [ ] File size limits enforced
- [ ] File content inspected (not just extension check)
- [ ] Uploaded files stored outside web root (or with restricted access)
- [ ] File names sanitized (no path traversal: `../../../etc/passwd`)

**Section IV.B Notes**: [Document any findings or N/A justifications]

---

## IV.C: Personal Identifiable Information (PII) Handling

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Error Messages

- [ ] Authentication errors use generic messages: "Invalid credentials" (NOT "Email not found" or "Password incorrect")
- [ ] Password reset confirmation generic: "If the email exists, a link was sent" (NOT "User not found")
- [ ] Account creation errors don't reveal existing emails (e.g., "Registration failed" not "Email already registered")
- [ ] Error responses don't leak usernames, emails, or other PII

### Logging Practices

- [ ] Application logs don't contain user emails
- [ ] Application logs don't contain passwords (hashed or plaintext)
- [ ] Application logs don't contain IP addresses (unless explicitly required for security monitoring)
- [ ] Logs sanitize PII before writing (e.g., `sanitizeForLog()` function)
- [ ] Authentication failures logged without PII: "Login failed for user ID 123" (not "Login failed for user@example.com")

### Frontend State Management

- [ ] Frontend minimizes PII stored in state (e.g., email cleared after verification)
- [ ] Logout clears all user-specific state (no PII persists in memory)
- [ ] No PII stored in `localStorage` (use httpOnly cookies for tokens)
- [ ] Session storage cleared on logout

### GDPR Compliance

- [ ] User deletion cascades to all related data (verify foreign key constraints: `ON DELETE CASCADE`)
- [ ] User data export endpoint implemented (if required by feature)
- [ ] Email encryption at rest implemented (if regulatory requirement exists)
- [ ] Data retention policy documented (if applicable)

**Section IV.C Notes**: [Document any findings or N/A justifications]

---

## IV.D: Secret Management

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### No Hardcoded Secrets

- [ ] Grep search confirms: no JWT secrets in source code
- [ ] Grep search confirms: no API keys in source code
- [ ] Grep search confirms: no database credentials in source code
- [ ] All secrets loaded from environment variables (`process.env.*` or equivalent)
- [ ] `.env` file exists for local development
- [ ] `.env` file is in `.gitignore` (verify: NOT committed to git)
- [ ] `.env.example` exists with placeholder values (safe to commit)

### Secret Configuration

- [ ] `JWT_SECRET` loaded from environment
- [ ] `TMDB_API_KEY` loaded from environment (backend only)
- [ ] Database connection string loaded from environment
- [ ] Session secret loaded from environment (if using sessions)
- [ ] All secrets are cryptographically random (not "my-secret-123")
- [ ] Development secrets differ from production secrets (documented)

### Frontend Considerations

- [ ] TMDB API key NOT exposed to frontend (backend-only)
- [ ] No API keys in frontend environment variables (`REACT_APP_*` reviewed)
- [ ] Frontend calls backend proxy for external APIs (doesn't call TMDB directly)

### Startup Validation

- [ ] Application validates required secrets at startup
- [ ] Application fails fast with clear error if secrets missing
- [ ] Error message guides user to set missing environment variables

**Section IV.D Notes**: [Document any findings or N/A justifications]

---

## IV.E: API Security

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Rate Limiting

- [ ] Rate limiting enabled for public endpoints (e.g., 10 requests / 15 min for login)
- [ ] Rate limiting enabled for authenticated endpoints (e.g., 100 requests / 15 min)
- [ ] Rate limit responses return 429 Too Many Requests
- [ ] Rate limiting configured per user/IP (not global)
- [ ] Rate limits documented in API contracts

### CORS Configuration

- [ ] CORS configured for specific frontend origin (e.g., `https://apppelis.com`)
- [ ] CORS does NOT use wildcard `*` in production
- [ ] CORS `credentials: true` enabled (if cookies used)
- [ ] CORS `methods` whitelist only used methods (GET, POST, PUT, DELETE)
- [ ] CORS `allowedHeaders` whitelist only needed headers

### Security Headers

- [ ] `helmet` (or equivalent) middleware enabled
- [ ] `X-Content-Type-Options: nosniff` header present
- [ ] `X-Frame-Options: DENY` or `SAMEORIGIN` header present
- [ ] `X-XSS-Protection: 1; mode=block` header present (if not using CSP)
- [ ] `Strict-Transport-Security` (HSTS) header configured for production
- [ ] Content Security Policy (CSP) configured (optional for MVP but recommended)

### API Design

- [ ] API versioning implemented (e.g., `/api/v1/`)
- [ ] All endpoints require authentication (except login/register/public)
- [ ] Paginated endpoints enforce maximum page size (e.g., max 100 items)
- [ ] API responses include appropriate status codes (200, 201, 400, 401, 403, 404, 500)

**Section IV.E Notes**: [Document any findings or N/A justifications]

---

## IV.F: Secure Communication

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### HTTPS Enforcement

- [ ] Production configuration enforces HTTPS
- [ ] HTTP requests redirect to HTTPS (301/302 redirect)
- [ ] HSTS header configured (max-age ≥ 31536000 / 1 year)
- [ ] HSTS `includeSubDomains` enabled (if applicable)
- [ ] No mixed content (all resources loaded via HTTPS)

### Cookie Security

- [ ] Session/auth cookies have `httpOnly: true` flag (prevents JavaScript access)
- [ ] Session/auth cookies have `secure: true` flag in production (HTTPS only)
- [ ] Session/auth cookies have `sameSite: 'strict'` or `'lax'` (CSRF protection)
- [ ] Cookie `maxAge` configured (matches session expiry)
- [ ] No sensitive data stored in cookies (only tokens/session IDs)

### Database TLS

- [ ] Database connection uses TLS/SSL in production
- [ ] Database connection string includes `ssl: true` or equivalent
- [ ] Database CA certificate validated (`rejectUnauthorized: true`)
- [ ] Development may use unencrypted connections (documented)

### External API Calls

- [ ] TMDB API calls use HTTPS endpoints (`https://api.themoviedb.org/3`)
- [ ] All external API calls use HTTPS (no HTTP)
- [ ] External API certificates validated (not bypassed)

**Section IV.F Notes**: [Document any findings or N/A justifications]

---

## IV.G: Data Protection at Rest

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Password Storage

- [ ] Passwords NEVER stored in plaintext
- [ ] Passwords NEVER stored encrypted (hashing, not encryption!)
- [ ] Passwords hashed using bcrypt (or argon2)
- [ ] bcrypt cost factor is ≥ 12 (verify in code)
- [ ] Database schema: `password_hash` column exists (CHAR(60) for bcrypt)
- [ ] Database schema: NO `password` column exists (no plaintext!)

### Sensitive Data Encryption

- [ ] Email addresses encrypted at rest (IF regulatory requirement exists)
- [ ] Other sensitive fields encrypted (IF required - rare for MVP)
- [ ] Encryption keys managed securely (not hardcoded)
- [ ] Encryption documented in data model

### Cache Security

- [ ] Cache doesn't store authentication tokens
- [ ] Cache doesn't store passwords (hashed or otherwise)
- [ ] Cache doesn't store PII (unless explicitly required and encrypted)
- [ ] Cache TTL configured appropriately

### Database Backups

- [ ] Database backup encryption documented in deployment guide
- [ ] Backup encryption responsibility assigned (ops/DBA)
- [ ] Backup access controls documented

**Section IV.G Notes**: [Document any findings or N/A justifications]

---

## IV.H: Error Handling & Fail-Safe Defaults

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Generic Error Responses

- [ ] Unhandled exceptions return generic error to user: "An unexpected error occurred"
- [ ] Stack traces NEVER exposed to users
- [ ] Database errors return generic messages (no schema info leaked)
- [ ] File system errors return generic messages (no path info leaked)
- [ ] Security-sensitive errors use generic messages (auth failures, permission denied)

### Fail-Safe Behavior

- [ ] Authentication errors default to DENY access (not grant)
- [ ] Authorization errors default to DENY access
- [ ] On error, system fails securely (closed failure, not open)
- [ ] Critical operations log failures for investigation

### Server-Side Logging

- [ ] Detailed errors logged server-side (for debugging)
- [ ] Logs include: error message, stack trace, request context
- [ ] Logs exclude PII (sanitized before logging)
- [ ] Error monitoring configured (optional: Sentry, etc.)

### Frontend Error Handling

- [ ] Frontend error boundaries catch unhandled React errors
- [ ] Frontend displays user-friendly error messages
- [ ] Frontend errors don't expose API details or stack traces
- [ ] Frontend logs errors to monitoring service (optional)

**Section IV.H Notes**: [Document any findings or N/A justifications]

---

## IV.I: Separation of Responsibilities

**Applicable**: ☐ Yes ☐ No | **If No, skip this section**

### Frontend Boundaries

- [ ] Frontend contains NO password hashing logic
- [ ] Frontend contains NO JWT signing logic
- [ ] Frontend contains NO authorization rules (which user can do what)
- [ ] Frontend validation is for UX only (backend re-validates)
- [ ] Frontend doesn't contain business logic (e.g., recommendation scoring)

### Backend Layer Separation

- [ ] Controllers are thin (delegate to service layer)
- [ ] Business logic in service layer (not controllers)
- [ ] Database access in repository layer (not controllers or services directly)
- [ ] Service methods reusable (callable from controllers, CLI, tests)

### Database Access

- [ ] No raw SQL in controllers (goes through service/repository)
- [ ] Database queries encapsulated in repository methods
- [ ] Business logic doesn't construct SQL directly

### External API Encapsulation

- [ ] TMDB API calls encapsulated in dedicated service module
- [ ] Controllers call TMDB service, NOT TMDB API directly
- [ ] TMDB service handles caching, retry, error handling
- [ ] Other external APIs similarly encapsulated (if applicable)

### Code Structure Validation

- [ ] `src/controllers/` exists and is thin (API handling only)
- [ ] `src/services/` exists (business logic)
- [ ] `src/repositories/` or equivalent exists (database access)
- [ ] Clear separation visible in code structure
- [ ] No logic duplication across frontend and backend

**Section IV.I Notes**: [Document any findings or N/A justifications]

---

## Cross-Cutting Security Concerns

### Code Quality & Review

- [ ] No TODO comments deferring security fixes
- [ ] No security-related commented-out code
- [ ] No debug/test authentication bypasses in production code
- [ ] Security-sensitive code peer-reviewed
- [ ] Dependencies up-to-date (no known vulnerabilities)

### Testing

- [ ] Security test scenarios defined in spec.md (ST-### items)
- [ ] Security validation tasks in tasks.md (TSEC### items)
- [ ] Manual security testing performed (or documented in test plan)
- [ ] Penetration testing completed (if required by organization)

### Documentation

- [ ] Security requirements documented in spec.md (SR-### items)
- [ ] Security compliance documented in plan.md (Constitution Check)
- [ ] Security violations justified in plan.md (if any)
- [ ] Deployment security guide updated (HTTPS, secrets, TLS)

---

## Findings & Violations

<!--
  Document any checklist items that FAILED verification.
  For each failure, provide:
  1. Which checklist item failed
  2. Current state (what was found)
  3. Required remediation
  4. Priority (P0 blocking, P1 high, P2 medium)
-->

### Critical Findings (P0 - Blocking Merge)

<!-- Example:
- **IV.D.3**: TMDB API key hardcoded in `src/services/tmdb.js` line 12
  - **Remediation**: Move to environment variable, update `.env.example`
  - **Status**: ⚠️ BLOCKING
-->

[List P0 findings or write "None"]

### High Priority Findings (P1 - Should Fix Before Merge)

[List P1 findings or write "None"]

### Medium Priority Findings (P2 - Can Fix Post-Merge)

[List P2 findings or write "None"]

---

## Sign-Off

**Reviewer**: [NAME]
**Date**: [DATE]
**Approval Status**: ☐ APPROVED ☐ APPROVED WITH NOTES ☐ CHANGES REQUIRED

**Notes**:
[Any additional context, recommendations, or follow-up actions]

---

**Checklist Version**: 1.0.0 | **Constitution**: v1.1.0 Section IV
