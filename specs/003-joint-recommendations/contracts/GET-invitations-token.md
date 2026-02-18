# GET /api/v1/invitations/:token

Validate an invitation token and retrieve metadata (User B clicks link).

---

## Authentication

**Required**: Yes (JWT)

**Authorization**:
- Any authenticated user can validate tokens
- User ID (User B) extracted from JWT payload

---

## Request

**Method**: `GET`
**Path**: `/api/v1/invitations/:token`
**Headers**:
- `Authorization: Bearer {jwt_token}`

**Path Parameters**:
- `token` (UUID, required): Invitation token from shareable URL

---

## Response

### Success (200 OK)

```json
{
  "invitation": {
    "token": "550e8400-e29b-41d4-a716-446655440000",
    "creatorUserId": 123,
    "creatorUsername": "alice",
    "createdAt": "2026-02-18T14:32:00Z",
    "expiresAt": "2026-02-19T14:32:00Z",
    "isValid": true
  }
}
```

**Fields**:
- `token` (UUID): Validated invitation token
- `creatorUserId` (Integer): User A ID (who created the link)
- `creatorUsername` (String): User A display name (for "Alice invited you" message)
- `createdAt` (ISO 8601): Link generation timestamp
- `expiresAt` (ISO 8601): Link expiration timestamp
- `isValid` (Boolean): Always `true` for 200 responses (expired links return 404)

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

#### 404 Not Found (Invalid/Expired Token)

```json
{
  "error": {
    "code": "INVITATION_NOT_FOUND",
    "message": "Invitation link is invalid or has expired"
  }
}
```

**Trigger**: Token doesn't exist in `invitation_links` table OR `expires_at < NOW()`

**Security** (IV.C): Generic message - doesn't distinguish between "token never existed" vs "token expired" to prevent enumeration

---

#### 500 Internal Server Error (Database Failure)

```json
{
  "error": {
    "code": "SERVER_ERROR",
    "message": "Unable to validate invitation. Please try again later."
  }
}
```

**Trigger**: Database SELECT fails
**Security** (IV.H): Generic message, detailed logs server-side only

---

## Business Logic

1. Extract `token` from URL path parameter
2. Extract `userBId` from JWT payload (`req.user.id`)
3. Query `invitation_links` table:
   ```sql
   SELECT il.token, il.creator_user_id, il.created_at, il.expires_at, u.username AS creator_username
   FROM invitation_links il
   JOIN users u ON il.creator_user_id = u.id
   WHERE il.token = ? AND il.expires_at > NOW()
   ```
4. If no rows returned → 404 "Invitation link is invalid or has expired"
5. If row found → Return invitation metadata with `isValid: true`
6. Frontend proceeds to recommendation generation page

**Performance Target**: <50ms (single indexed SELECT)

---

## Validation Rules

- `token` MUST be valid UUID format (regex validation)
- JWT must be valid and not expired (middleware)
- User B ID (JWT) MUST NOT equal User A ID (creator_user_id) - self-recommendations blocked
  - **Validation**: `if (userBId === creatorUserId) return 400 "Cannot create recommendations with yourself"`

---

## Rate Limiting

- **Limit**: 100 requests/15min per user (general API limit)
- **Header**: `X-RateLimit-Remaining: 95`
- **Exceeded**: 429 Too Many Requests

---

## Security Considerations

| Principle | Implementation |
|-----------|----------------|
| **IV.A Authentication** | JWT validated, User B must be authenticated to accept invitation |
| **IV.B Input Validation** | Token regex validated (UUID format), parameterized query |
| **IV.C PII Handling** | Generic 404 for expired/invalid tokens (no enumeration) |
| **IV.F Secure Communication** | HTTPS enforced, no token leakage in logs |
| **IV.H Error Handling** | Generic database errors, no schema leakage |

---

## Example Request

```bash
curl -X GET https://apppelis.com/api/v1/invitations/7c9e6679-7425-40de-944b-e07fc1f90ae7 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## Example Response

```json
{
  "invitation": {
    "token": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "creatorUserId": 456,
    "creatorUsername": "alice",
    "createdAt": "2026-02-18T14:32:00.000Z",
    "expiresAt": "2026-02-19T14:32:00.000Z",
    "isValid": true
  }
}
```

---

## Frontend Integration

**React Usage** (Mobile-First):
```javascript
// User B clicks invitation link → Navigate to /join/:token
useEffect(() => {
  const validateToken = async () => {
    const response = await fetch(`/api/v1/invitations/${token}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('jwt')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      // Show: "Alice invited you to find movies together!"
      // Button: "Generate Recommendations" → Navigate to recommendations page
    } else if (response.status === 404) {
      // Show: "This invitation link has expired or is invalid"
    } else if (response.status === 401) {
      // Redirect to login, preserve token in query param for post-login redirect
      navigate(`/login?redirect=/join/${token}`);
    }
  };

  validateToken();
}, [token]);
```

**Mobile UI**:
- Large hero text: "🎬 Alice invited you!"
- Subtext: "Find the perfect movie to watch together"
- CTA button: "Let's Go" (min 48px height)
- Error state: Expired link shows "Request a new link" button

---

## Testing Scenarios

### Happy Path
1. User A creates invitation link → Gets token `abc-123`
2. User B (authenticated) GETs `/api/v1/invitations/abc-123` → 200 OK with metadata
3. Frontend displays "Alice invited you" → User B proceeds to recommendations

### Error Cases
1. **Unauthenticated**: GET without Authorization header → 401 Unauthorized
2. **Invalid Token**: GET with non-UUID or nonexistent token → 404 Not Found
3. **Expired Token**: GET with token where `expires_at < NOW()` → 404 Not Found (same message as invalid)
4. **Self-Invitation**: User A clicks own link → 400 Bad Request "Cannot create recommendations with yourself"

---

**Status**: ✅ Specification Complete
