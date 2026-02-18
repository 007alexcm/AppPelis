# GET /api/v1/recommendations/modes

Retrieve available recommendation modes and their descriptions.

---

## Authentication

**Required**: Yes (JWT)

**Authorization**:
- Any authenticated user can view modes

---

## Request

**Method**: `GET`
**Path**: `/api/v1/recommendations/modes`
**Headers**:
- `Authorization: Bearer {jwt_token}`

**Query Parameters**: None

---

## Response

### Success (200 OK)

```json
{
  "modes": [
    {
      "id": "balanced",
      "name": "Balanced",
      "description": "Equal emphasis on your preferences and external ratings. Best for most situations.",
      "icon": "⚖️",
      "isDefault": true
    },
    {
      "id": "rating-focused",
      "name": "Rating-Focused",
      "description": "Prioritizes highly-rated movies from TMDB. Great when you want crowd-tested picks.",
      "icon": "⭐",
      "isDefault": false
    },
    {
      "id": "preference-focused",
      "name": "Preference-Focused",
      "description": "Emphasizes your personal tastes (genres, actors, directors). Best with 20+ ratings.",
      "icon": "❤️",
      "isDefault": false
    }
  ]
}
```

**Fields**:
- `modes` (Array): List of available recommendation modes (FR-015)
  - `id` (String): Mode identifier (used in POST /recommendations/generate)
  - `name` (String): Human-readable display name
  - `description` (String): User-friendly explanation of mode behavior
  - `icon` (String): Emoji icon for mobile UI
  - `isDefault` (Boolean): Whether this is the default mode

**Note**: Weights (Wg, Wa, Wd, Wr, λ) are NOT exposed to frontend (SR-012)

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

---

## Business Logic

1. Load mode definitions from `config/recommendation-modes.json` (read-only operation)
2. Map to user-friendly format with descriptions
3. Return static list (no database queries)

**Performance Target**: <10ms (in-memory static data)

---

## Rate Limiting

- **Limit**: 100 requests/15min per user (general API limit)
- Not subject to recommendation-specific limit (informational endpoint)

---

## Security Considerations

| Principle | Implementation |
|-----------|----------------|
| **IV.A Authentication** | JWT validated, but no authorization beyond authentication |
| **IV.E API Security** | Algorithm weights NOT exposed (only mode descriptions) |
| **IV.I Separation** | Descriptions hardcoded in service layer, not derived from config weights |

**Critical (SR-012)**: Weights (Wg, Wa, Wd, Wr, λ) NEVER returned in this endpoint. Only human-readable descriptions.

---

## Example Request

```bash
curl -X GET https://apppelis.com/api/v1/recommendations/modes \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## Example Response

```json
{
  "modes": [
    {
      "id": "balanced",
      "name": "Balanced",
      "description": "Equal emphasis on your preferences and external ratings. Best for most situations.",
      "icon": "⚖️",
      "isDefault": true
    },
    {
      "id": "rating-focused",
      "name": "Rating-Focused",
      "description": "Prioritizes highly-rated movies from TMDB. Great when you want crowd-tested picks.",
      "icon": "⭐",
      "isDefault": false
    },
    {
      "id": "preference-focused",
      "name": "Preference-Focused",
      "description": "Emphasizes your personal tastes (genres, actors, directors). Best with 20+ ratings.",
      "icon": "❤️",
      "isDefault": false
    }
  ]
}
```

---

## Frontend Integration (Mobile-First)

**React Usage**:
```javascript
const [modes, setModes] = useState([]);

useEffect(() => {
  const fetchModes = async () => {
    const response = await fetch('/api/v1/recommendations/modes', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('jwt')}`
      }
    });
    const data = await response.json();
    setModes(data.modes);
  };

  fetchModes();
}, []);

// Render mode selector
<select value={selectedMode} onChange={(e) => setSelectedMode(e.target.value)}>
  {modes.map(mode => (
    <option key={mode.id} value={mode.id}>
      {mode.icon} {mode.name} {mode.isDefault && '(Default)'}
    </option>
  ))}
</select>

// Tooltip/description below selector
<p className="text-sm text-gray-600">
  {modes.find(m => m.id === selectedMode)?.description}
</p>
```

**Mobile UI**:
- Dropdown selector (native `<select>` for mobile compatibility)
- Selected mode shows icon + name
- Description text below (14px, gray)
- Default mode pre-selected on page load

---

## Testing Scenarios

### Happy Path
1. Authenticated user GETs `/api/v1/recommendations/modes` → 200 OK with 3 modes
2. `balanced` mode has `isDefault: true`
3. Response includes user-friendly descriptions (no weights)

### Error Cases
1. **Unauthenticated**: GET without Authorization header → 401 Unauthorized

### Security Validation
1. **Weights Not Exposed**: Response DOES NOT contain `Wg`, `Wa`, `Wd`, `Wr`, `lambda` values
2. **Static Data**: Endpoint returns same data for all users (no personalization, no queries)

---

**Status**: ✅ Specification Complete
