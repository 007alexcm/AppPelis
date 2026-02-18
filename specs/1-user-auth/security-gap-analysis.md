# Security Gap Analysis: 1-user-auth Feature

**Feature Branch**: `1-user-auth`
**Analysis Date**: 2026-02-18
**Constitution Version**: v1.1.0 (Section IV)
**Analyst**: Claude Code

---

## Purpose

This document analyzes the existing **1-user-auth** feature specification against the newly expanded **Constitution v1.1.0 Section IV** security principles. The goal is to identify gaps and propose **additive updates** (no breaking changes) to ensure full compliance.

**Important**: This analysis does NOT invalidate existing work. The feature can proceed with Constitution v1.0.0 compliance OR adopt v1.1.0 enhancements during implementation.

---

## Summary

| Status | Count | Details |
|--------|-------|---------|
| ✅ **Fully Covered** | 3 principles | IV.A, IV.B, partial IV.G |
| ⚠️ **Partially Covered** | 3 principles | IV.C, IV.E, IV.H |
| ❌ **Not Covered** | 3 principles | IV.D, IV.F, IV.I |

**Verdict**: Feature has **strong security foundation** (FR-001 to FR-020 cover many basics), but **9 additive security requirements** (SR-001 to SR-009) will ensure full v1.1.0 compliance.

---

## Detailed Gap Analysis

### IV.A: Authentication & Authorization ✅ FULLY COVERED

**Constitution Requirement**: Least privilege, secure password hashing, session management, token expiration

**Existing Coverage**:
- ✅ **FR-004**: bcrypt password hashing (with salt rounds)
- ✅ **FR-006**: email/password authentication
- ✅ **FR-007**: automatic login after registration
- ✅ **FR-015**: server-side session management (in-memory dev, Redis prod)
- ✅ **FR-017**: sliding window session expiry (24h inactivity)
- ✅ **FR-012**: password reset tokens (24h expiration)
- ✅ **FR-020**: invalidate previous reset tokens

**Gaps**: None

**Recommendation**: No additional SR needed. Feature already compliant with IV.A.

---

### IV.B: Input Validation & Sanitization ✅ FULLY COVERED

**Constitution Requirement**: Server-side validation, parameterized queries, whitelist validation

**Existing Coverage**:
- ✅ **FR-002**: email format validation (RFC 5322)
- ✅ **FR-003**: password length validation (8-128 chars)
- ✅ **FR-009**: SQL injection and XSS protection
- ✅ **FR-018**: sanitize all user input
- ✅ **FR-005**: prevent duplicate email registrations

**Gaps**: None

**Recommendation**: No additional SR needed. Implementation should use parameterized queries (document in plan.md).

---

### IV.C: PII Handling ⚠️ PARTIALLY COVERED

**Constitution Requirement**: Generic error messages, no PII in logs, account enumeration prevention

**Existing Coverage**:
- ⚠️ **FR-014**: "user-friendly, non-technical error messages" (vague - doesn't explicitly say "generic")
- ✅ **US2 Scenario 2-3**: "Invalid email or password" (generic - good!)
- ✅ **US4 Scenario 4**: "If the email exists, a reset link has been sent" (generic - good!)

**Gaps**:
- No explicit policy on **PII logging** (emails, IPs)
- No explicit mention of **account enumeration prevention** in registration
- No explicit mention of **log sanitization**

**Recommendation**: Add **SR-002** to clarify PII handling requirements.

---

### IV.D: Secret Management ❌ NOT COVERED

**Constitution Requirement**: No hardcoded secrets, environment variables, .env git-ignored

**Existing Coverage**: None explicit

**Gaps**:
- No mention of where session secrets are stored
- No mention of bcrypt salt generation
- No mention of .env file usage
- No mention of secret validation at startup

**Recommendation**: Add **SR-001** for secret management requirements.

---

### IV.E: API Security ⚠️ PARTIALLY COVERED

**Constitution Requirement**: Rate limiting, CORS, security headers, API versioning

**Existing Coverage**:
- ✅ **FR-010**: rate limiting (5 attempts per 15 min)

**Gaps**:
- No mention of **CORS policy**
- No mention of **security headers** (helmet, X-Content-Type-Options, etc.)
- No mention of **API versioning**

**Recommendation**: Add **SR-008** for CORS policy and security headers.

---

### IV.F: Secure Communication ❌ NOT COVERED

**Constitution Requirement**: HTTPS enforcement, secure cookies, TLS database connections

**Existing Coverage**: None explicit

**Gaps**:
- No mention of **HTTPS enforcement** in production
- No mention of **cookie security flags** (httpOnly, secure, sameSite)
- No mention of **database TLS connections**

**Recommendation**: Add **SR-003** for secure communication requirements.

---

### IV.G: Data Protection at Rest ⚠️ PARTIALLY COVERED

**Constitution Requirement**: Password hashing, encryption at rest, encrypted backups

**Existing Coverage**:
- ✅ **FR-004**: bcrypt password hashing
- ✅ **SC-007**: zero plaintext passwords

**Gaps**:
- No explicit mention of **database backup encryption** (ops responsibility)
- No mention of **cache security** (don't cache passwords/tokens)

**Recommendation**: Add **SR-006** to document backup encryption and cache policy.

---

### IV.H: Error Handling & Fail-Safe ⚠️ PARTIALLY COVERED

**Constitution Requirement**: Fail-safe defaults, no stack traces, generic errors, server-side logging

**Existing Coverage**:
- ⚠️ **FR-014**: "user-friendly, non-technical error messages" (doesn't explicitly say "no stack traces")
- ✅ **FR-016**: log authentication events (security auditing)

**Gaps**:
- No explicit mention of **fail-safe behavior** (deny on error)
- No explicit mention of **no stack traces to users**
- No explicit mention of **detailed server-side logging** (with PII sanitization)

**Recommendation**: Add **SR-007** for fail-safe error handling.

---

### IV.I: Separation of Responsibilities ❌ NOT COVERED

**Constitution Requirement**: No business logic in frontend, service layer pattern, repository layer

**Existing Coverage**: None explicit

**Gaps**:
- No mention of **architectural boundaries** (frontend vs backend responsibilities)
- No mention of **where password hashing happens** (backend only, not frontend)
- No mention of **service layer design**

**Recommendation**: Add **SR-004** for separation of responsibilities.

---

## Proposed Additive Security Requirements

The following **SR-001 to SR-009** requirements should be added to `specs/1-user-auth/spec.md` in a new "Security Requirements" section (after FR-020).

### SR-001: Secret Management [IV.D]

**Requirement**: System MUST store session secret and bcrypt salt generation seed in environment variables (`.env` file), never hardcoded in source code. The `.env` file MUST be in `.gitignore`, and a `.env.example` file MUST be provided with placeholder values.

**Rationale**: Prevents accidental exposure of secrets in version control.

**Affected Components**: Backend configuration, session management

---

### SR-002: PII Logging Policy [IV.C]

**Requirement**: System MUST NOT log user emails, passwords (hashed or plaintext), or IP addresses in application logs. Authentication failure logs MUST use user IDs instead of emails (e.g., "Login failed for user ID 123" not "Login failed for user@example.com"). All logs MUST sanitize PII before writing.

**Rationale**: Prevents PII leakage through logs, which are often stored in plaintext and accessible to multiple personnel.

**Affected Components**: Logging infrastructure, authentication service

---

### SR-003: Secure Communication [IV.F]

**Requirement**: System MUST enforce HTTPS in production (HTTP requests redirected to HTTPS). Session cookies MUST have `httpOnly`, `secure`, and `sameSite: 'strict'` flags set. Database connections MUST use TLS/SSL in production. Development environment MAY use unencrypted connections (documented).

**Rationale**: Prevents man-in-the-middle attacks and cookie theft via JavaScript (XSS protection).

**Affected Components**: Server configuration, session management, database connection

---

### SR-004: Frontend/Backend Separation [IV.I]

**Requirement**: Frontend MUST NOT contain password hashing logic, session validation, or authorization rules. Password hashing and session management MUST occur exclusively in the backend. Frontend validation MUST be for UX feedback only; backend MUST re-validate all inputs.

**Rationale**: Security logic in frontend can be bypassed. Backend is the authoritative security boundary.

**Affected Components**: Frontend components, backend authentication service

---

### SR-005: Startup Secret Validation [IV.D]

**Requirement**: System MUST validate that all required secrets (session secret, database credentials) are loaded from environment at startup. If any required secret is missing, the application MUST fail fast with a clear error message indicating which environment variable is missing.

**Rationale**: Fail-fast prevents running with insecure default values.

**Affected Components**: Application initialization, configuration module

---

### SR-006: Backup Encryption and Cache Policy [IV.G]

**Requirement**: Database backups MUST be encrypted at rest (operational responsibility - document in deployment guide). Cache layers (if used) MUST NOT store password hashes, session tokens, or user emails in plaintext. Only non-sensitive data MAY be cached.

**Rationale**: Backups are often stored long-term and are targets for attackers. Cached sensitive data expands attack surface.

**Affected Components**: Deployment documentation, caching layer (if implemented)

---

### SR-007: Fail-Safe Error Handling [IV.H]

**Requirement**: System MUST fail securely: authentication errors MUST deny access (not grant). Unhandled exceptions MUST return generic error messages to users ("An unexpected error occurred") and MUST NOT expose stack traces, file paths, or database schema. Detailed errors MUST be logged server-side only (with PII sanitization per SR-002).

**Rationale**: Verbose error messages leak attack surface information. Fail-open errors (granting access on error) are critical security bugs.

**Affected Components**: Error handling middleware, exception handlers, frontend error boundaries

---

### SR-008: CORS Policy and Security Headers [IV.E]

**Requirement**: System MUST configure CORS to allow specific frontend origin only (e.g., `https://apppelis.com`) - no wildcard `*` in production. System MUST include security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, and `Strict-Transport-Security` (HSTS) with `max-age=31536000` in production.

**Rationale**: Wildcard CORS allows cross-origin exploits. Security headers provide defense-in-depth against common attacks.

**Affected Components**: Backend server configuration, middleware

---

### SR-009: Generic Registration Error Messages [IV.C]

**Requirement**: System MUST use generic confirmation messages for account registration when email already exists. Instead of "This email is already registered" (US1 Scenario 2), use "Registration successful. If the email is not already registered, a confirmation email will be sent" OR implement rate limiting on registration to prevent enumeration.

**Rationale**: Prevents account enumeration attacks where attackers test which emails are registered.

**Affected Components**: Registration endpoint, error responses

**Note**: This SR is OPTIONAL if registration rate limiting (FR-010 style) is deemed sufficient protection.

---

## Implementation Recommendations

### Option 1: Minimal Compliance (Proceed with v1.0.0)

- Implement FR-001 to FR-020 as specified
- Document that feature uses Constitution v1.0.0 (pre-v1.1.0 expansion)
- No changes required to existing spec

### Option 2: Full Compliance (Adopt v1.1.0 - Recommended)

- Add SR-001 to SR-009 to spec.md in new "Security Requirements" section
- Update plan.md Constitution Check with security gates table
- Add security validation tasks to tasks.md (TSEC01-TSEC37 from tasks-template.md)
- Generate security checklist using security-checklist-template.md

### Option 3: Phased Adoption

- Implement P0 security requirements now: SR-001, SR-003, SR-004, SR-007 (critical)
- Defer P1 requirements to polish phase: SR-002, SR-006, SR-008 (important but not blocking)
- Consider P2 optional: SR-005, SR-009 (nice-to-have)

---

## Backward Compatibility

**Guarantee**: All proposed SR-001 to SR-009 are **additive**. They do NOT invalidate existing FR-001 to FR-020.

**No Breaking Changes**:
- Existing acceptance scenarios remain valid
- Existing functional requirements unchanged
- Implementation can proceed with current spec
- SR additions are enhancements, not replacements

**Grace Period**: Feature development can continue using v1.0.0 compliance. V1.1.0 adoption is **recommended** but **not mandatory** for this feature cycle.

---

## Next Steps

1. **Decision**: Choose implementation option (Minimal, Full, or Phased)
2. **If Full Compliance**: Update `specs/1-user-auth/spec.md` with Security Requirements section (SR-001 to SR-009)
3. **Update plan.md**: Fill in security gates table in Constitution Check section
4. **Update tasks.md**: Add Security Validation phase (TSEC tasks)
5. **Generate checklist**: Create `specs/1-user-auth/checklists/security.md` using security-checklist-template.md
6. **Proceed with implementation**: No blocking issues

---

## Approval

**Recommendation**: Adopt **Option 2 (Full Compliance)** to establish strong security foundation from the start. The 9 additive requirements are low-cost to implement during initial development but costly to retrofit later.

**Estimated Effort**: +2-4 hours for SR implementation (mostly configuration and documentation, minimal code changes)

**Risk**: Low - requirements are standard security practices, no experimental dependencies

---

**Analysis Complete** | Constitution v1.1.0 Compliance | Gap Analysis v1.0.0
