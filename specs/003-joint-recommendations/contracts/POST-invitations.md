# POST /api/v1/invitations

Create a shareable invitation link for joint recommendations (User A initiates).

---

## Authentication

**Required**: Yes (JWT)

**Authorization**:
- Any authenticated user can create invitation links
- User ID extracted from JWT payload

---

## Request

**Method**: `POST`
**Path**: `/api/v1/invitations`
**Headers**:
- `Authorization: Bearer {jwt_token}`
- `Content-Type: application/json`

**Body**: None (user ID extracted from JWT)

---

## Response

### Success (201 Created)

```json
{
  "invitation": {
    "token": "550e8400-e29b-41d4-a716-446655440000",
    "url": "https://apppelis.com/join/550e8400-e29b-41d4-a716-446655440000",
    "createdAt": "2026-02-18T14:32:00Z",
    "expiresAt": "2026-02-19T14:32:00Z",
    "creatorUserId": 123
  }
}
```

**Fields**:
- `token` (UUID): Unique invitation identifier
- `url` (String): Full shareable URL for User B
- `createdAt` (ISO 8601): Link generation timestamp
- `expiresAt` (ISO 8601): Link expiration (24h from creation per FR-022)
- `creatorUserId` (Integer): User A ID (for frontend display)

---

### Error Responses

#### 401 Unauthorized (Missing/Invalid JWT)

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

**Trigger**: JWT missing, expired, or invalid signature

---

#### 500 Internal Server Error (Database/Redis Failure)

```json
{
  "error": {
    "code": "SERVER_ERROR",
    "message": "Unable to create invitation. Please try again later."
  }
}
```

**Trigger**: Database INSERT fails, UUID generation fails
**Security**: Generic message (IV.H) - no stack trace, detailed logs server-side only

---

## Business Logic

1. Extract `userId` from JWT payload (`req.user.id`)
2. Generate UUID v4 token using `uuid` npm package
3. Calculate `expiresAt` = `NOW() + 24 hours`
4. INSERT into `invitation_links` table:
   ```sql
   INSERT INTO invitation_links (token, creator_user_id, expires_at)
   VALUES (?, ?, ?)
   RETURNING id, token, created_at, expires_at
   ```
5. Construct shareable URL: `${process.env.FRONTEND_URL}/join/${token}`
6. Return response

**Performance Target**: <100ms (single INSERT query)

---

## Validation Rules

- JWT must be valid and not expired (middleware)
- User ID from JWT must exist in `users` table (foreign key enforces this)

---

## Rate Limiting

- **Limit**: 100 requests/15min per user (general API limit)
- **Header**: `X-RateLimit-Remaining: 95`
- **Exceeded**: 429 Too Many Requests

---

## Security Considerations

| Principle | Implementation |
|-----------|----------------|
| **IV.A Authentication** | JWT validated via `authenticate` middleware before route handler |
| **IV.B Input Validation** | No user input (token generated server-side) |
| **IV.D Secret Management** | UUID generation cryptographically secure (uuid v4) |
| **IV.F Secure Communication** | Response includes HTTPS URL only (no HTTP fallback) |
| **IV.H Error Handling** | Database errors return generic 500, no schema leakage |

---

## Example Request

```bash
curl -X POST https://apppelis.com/api/v1/invitations \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json"
```

## Example Response

```json
{
  "invitation": {
    "token": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "url": "https://apppelis.com/join/7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "createdAt": "2026-02-18T14:32:00.000Z",
    "expiresAt": "2026-02-19T14:32:00.000Z",
    "creatorUserId": 456
  }
}
```

---

## Frontend Integration

**React Usage**:
```javascript
const createInvitation = async () => {
  const response = await fetch('/api/v1/invitations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json'
    }
  });
  const data = await response.json();

  // Copy data.invitation.url to clipboard
  navigator.clipboard.writeText(data.invitation.url);

  // Show success toast: "Link copied! Share with your friend."
};
```

**Mobile-First UI**:
- Large "Generate Link" button (min 48px height)
- Tap to auto-copy URL to clipboard
- Share button opens native share sheet (WhatsApp, SMS, etc.)

---

## Testing Scenarios

### Happy Path
1. Authenticated user POSTs to `/api/v1/invitations`
2. Receives 201 with valid UUID token
3. Token stored in `invitation_links` table
4. URL is shareable and valid for 24 hours

### Error Cases
1. **Unauthenticated**: POST without Authorization header → 401 Unauthorized
2. **Expired JWT**: POST with expired token → 401 Unauthorized
3. **Database Down**: INSERT fails → 500 Internal Server Error (generic message)

---

**Status**: ✅ Specification Complete
