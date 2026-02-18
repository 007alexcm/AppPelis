# AppPelis Frontend

React + Vite frontend for the AppPelis joint movie recommendation system.

## Quick Start

### With Docker Compose
```bash
docker-compose up
# Frontend available at http://localhost:3000
```

### Manual Setup

**Prerequisites**: Node.js 18+

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure backend API URL
# VITE_API_URL=http://localhost:5001/api/v1

# Start development server
npm run dev
# Server on http://localhost:3000

# Build for production
npm run build

# Preview production build
npm run preview
```

## Environment Variables

```env
VITE_API_URL=http://localhost:5001/api/v1  # Backend API URL
NODE_ENV=development | production
```

## Project Structure

```
frontend/
├── src/
│   ├── main.jsx              # React entry point
│   ├── App.jsx               # Main component
│   ├── index.css             # Global styles
│   ├── components/
│   │   ├── LoginScreen.jsx        # Auth UI
│   │   ├── MainApp.jsx            # Main layout
│   │   ├── InvitationFlow.jsx     # Invitation generation
│   │   ├── RecommendationsFlow.jsx # Recommendations display
│   │   ├── FilterPanel.jsx        # Filter controls
│   │   ├── GenreSelector.jsx      # Genre picker
│   │   ├── ModeSelector.jsx       # Mode selection
│   │   ├── RecommendationCard.jsx # Movie card
│   │   └── ExplanationAccordion.jsx # Explanation details
│   ├── pages/                 # Page components
│   │   ├── RecommendationsPage.jsx
│   │   ├── JoinPage.jsx
│   │   └── LoginPage.jsx
│   ├── hooks/                 # Custom React hooks
│   │   ├── useRecommendations.js
│   │   ├── useInvitation.js
│   │   └── useFilters.js
│   └── styles/
│       └── tailwind.config.js
├── vite.config.js
├── package.json
├── index.html
└── Dockerfile
```

## Key Components

### LoginScreen
- User authentication (login/register)
- Form validation
- Error handling
- Demo credentials display

### InvitationFlow
- Generate invitation links
- Display shareable URL
- Copy to clipboard
- Share via native share sheet

### RecommendationsFlow
- User B ID input
- Optional filters (genre, year, duration)
- Recommendation generation
- Top 10 results display
- Individual & joint scores
- Human-readable explanations

### FilterPanel
- Collapsible filter accordion (mobile-first)
- Genre multi-select
- Year range input
- Duration limiter
- Apply/Clear buttons

### ModeSelector
- 3 recommendation modes:
  - Balanced: Equal preference/quality weighting
  - Rating-Focused: Prioritize highly-rated movies
  - Preference-Focused: Emphasize personal taste
- Mode descriptions

## Custom Hooks

### useRecommendations
```javascript
const { recommendations, metadata, isLoading, error } = useRecommendations()
await generateRecommendations(invitationToken, filters, mode)
```

### useInvitation
```javascript
const { token, url, isLoading } = useInvitation()
await createInvitation()
await validateInvitation(token)
```

### useFilters
```javascript
const { filters, updateFilters, clearFilters, hasActiveFilters } = useFilters()
```

## Styling

### Mobile-First Design
- Base styles optimized for mobile (< 640px)
- Responsive breakpoints:
  - Mobile: default
  - Tablet: 768px+
  - Desktop: 1024px+

### Touch-Friendly
- Minimum 44px touch targets (buttons, interactive elements)
- Readable 16px base font size (prevents iOS zoom)
- Smooth transitions and animations

### Color Palette
- Primary Blue: #5c7cff
- Success Green: #4caf50
- Error Red: #d32f2f
- Background: #f5f5f5
- Text: #333333

## API Integration

### Authentication
```javascript
// Login
POST /api/v1/auth/login
Body: { username, password }
Response: { token, user }

// Register
POST /api/v1/auth/register
Body: { username, password, passwordConfirm }
Response: { token, user }
```

### Recommendations
```javascript
// Generate recommendations
POST /api/v1/recommendations/generate
Headers: { Authorization: Bearer <token> }
Body: { token: invitationToken, filters, mode }
Response: { recommendations: [...], metadata: {...} }
```

### Genres
```javascript
// Get available genres
GET /api/v1/genres
Headers: { Authorization: Bearer <token> }
Response: { genres: [strings] }
```

## Performance

- Mobile-first design ensures fast load on slow connections
- React hooks minimize re-renders
- Image lazy-loading prevents unnecessary downloads
- Filter debouncing (500ms) prevents excessive API calls
- Local state management reduces server requests

## Accessibility

- Semantic HTML
- ARIA labels on interactive elements
- Keyboard navigation support
- High contrast colors
- Clear error messages

## Development

### Hot Module Replacement (HMR)
Changes are auto-reloaded in browser during development

```bash
npm run dev
```

### Debugging
- React DevTools browser extension recommended
- Console logging for API calls
- Network tab for request inspection

### Testing
```bash
# Manual testing checklist (in docs/TESTING.md)
npm run test  # When tests implemented
```

## Production Build

```bash
# Create optimized production bundle
npm run build

# Output: dist/ folder ready for deployment
# Can be served by any static file server

# Preview production build locally
npm run preview
```

## Deployment

### Vercel (Recommended)
```bash
vercel deploy
# Automatically builds and deploys from repo
```

### Docker
```bash
docker build -t apppelis-frontend .
docker run -p 3000:3000 apppelis-frontend
```

### Static Hosting (Netlify, GitHub Pages)
```bash
npm run build
# Deploy dist/ folder to static host
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile: iOS 14+, Android 6+

## Contributing

See main AppPelis documentation for contribution guidelines.

## License

Proprietary - AppPelis Project
