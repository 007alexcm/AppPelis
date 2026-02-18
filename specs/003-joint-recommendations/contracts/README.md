# API Contracts: Joint Movie Recommendations

**Feature**: 003-joint-recommendations
**Date**: 2026-02-18
**API Style**: REST (JSON)
**Base URL**: `/api/v1`

## Overview

This directory contains API endpoint specifications for joint recommendation generation. All endpoints require JWT authentication unless specified otherwise.

**Endpoints**:
1. `POST /invitations` - Create invitation link (User A)
2. `GET /invitations/:token` - Validate invitation token (User B)
3. `POST /recommendations/generate` - Generate joint recommendations
4. `GET /recommendations/modes` - List available recommendation modes

**Global Headers**:
- `Authorization: Bearer {jwt_token}` ← Required for authenticated endpoints
- `Content-Type: application/json` ← Required for POST requests
- `Accept: application/json` ← Client expects JSON responses

**Rate Limiting**:
- Authenticated users: 20 requests/hour for recommendation generation (FR-007, SR-007)
- All endpoints: 100 requests/15min general limit (Constitution IV.E)

**Error Format**:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional, only for validation errors
  }
}
```

**Error Codes**:
- `401` - Unauthorized (missing/invalid JWT)
- `404` - Not Found (invalid token, user not found)
- `400` - Bad Request (validation errors)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error (generic fallback)

**Security Headers** (All Responses):
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (HTTPS only)

---

## Constitution Compliance

| Principle | Implementation |
|-----------|----------------|
| **IV.A Authentication** | JWT required on all endpoints, validated via middleware |
| **IV.B Input Validation** | Schema validation on POST bodies, parameterized queries |
| **IV.C PII Handling** | Generic error messages ("Invalid token"), no email leaking |
| **IV.E API Security** | Rate limiting 20/hour for recommendations, CORS configured |
| **IV.F Secure Communication** | HTTPS enforced in production, Secure cookies |
| **IV.H Error Handling** | Generic errors to users, detailed logs server-side only |
| **IV.I Separation** | Controllers call service layer (business logic), no SQL in routes |

---

See individual endpoint files for detailed specifications.
