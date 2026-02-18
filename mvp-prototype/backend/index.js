const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize database on startup
db.initDb().then(() => {
  console.log('✅ Database initialized');
}).catch(err => {
  console.error('❌ Database initialization failed:', err);
  process.exit(1);
});

// ============================================
// HEALTH CHECK
// ============================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'AppPelis MVP Backend v2 (with SQLite) Running'
  });
});

// ============================================
// AUTH ENDPOINTS
// ============================================

// Register
app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const user = db.createUser(username, password);
    db.saveDb();
    res.json({
      success: true,
      user: { id: user.id, username: user.username },
      message: 'User created successfully'
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = db.findUserByUsername(username);

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  res.json({
    success: true,
    user: { id: user.id, username: user.username },
    message: 'Login successful'
  });
});

// ============================================
// MOVIE ENDPOINTS
// ============================================

// Get all movies with optional filters
app.get('/api/movies', (req, res) => {
  const { genre, minYear, maxYear, maxDuration } = req.query;

  let movies;

  if (genre || minYear || maxYear || maxDuration) {
    movies = db.getMoviesFiltered(
      genre,
      minYear ? parseInt(minYear) : null,
      maxYear ? parseInt(maxYear) : null,
      maxDuration ? parseInt(maxDuration) : null
    );
  } else {
    movies = db.getAllMovies();
  }

  res.json({ movies });
});

// Get genres
app.get('/api/genres', (req, res) => {
  const genres = db.getDistinctGenres();
  res.json({ genres });
});

// ============================================
// RATING ENDPOINTS
// ============================================

// Add rating
app.post('/api/ratings', (req, res) => {
  const { userId, movieId, rating } = req.body;

  if (!userId || !movieId || !rating) {
    return res.status(400).json({ error: 'userId, movieId, and rating required' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  try {
    const result = db.addRating(userId, movieId, rating);
    db.saveDb();
    res.json({ success: true, rating: result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user ratings
app.get('/api/ratings/:userId', (req, res) => {
  const { userId } = req.params;
  const ratings = db.getUserRatings(parseInt(userId));
  res.json({ ratings });
});

// ============================================
// INVITATION ENDPOINTS
// ============================================

// Create invitation
app.post('/api/invitations', (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'userId required' });
  }

  const user = db.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const token = uuidv4();
  const invitation = db.createInvitation(token, userId);
  db.saveDb();

  res.json({
    success: true,
    token: invitation.token,
    url: `http://localhost:3000/?token=${invitation.token}`,
    creatorUsername: user.username,
    expiresAt: invitation.expiresAt
  });
});

// Get invitation
app.get('/api/invitations/:token', (req, res) => {
  const { token } = req.params;
  const invitation = db.getInvitationByToken(token);

  if (!invitation) {
    return res.status(404).json({
      success: false,
      error: 'Invitation link is invalid or has expired'
    });
  }

  const now = new Date();
  const expiresAt = new Date(invitation.expiresAt);

  if (now > expiresAt) {
    return res.status(404).json({
      success: false,
      error: 'Invitation link is invalid or has expired'
    });
  }

  const creator = db.findUserById(invitation.creatorUserId);

  res.json({
    success: true,
    creatorUserId: invitation.creatorUserId,
    creatorUsername: creator.username,
    expiresAt: invitation.expiresAt
  });
});

// ============================================
// RECOMMENDATIONS ENDPOINT
// ============================================

app.post('/api/recommendations/generate', (req, res) => {
  const { token, userBId, genre, minYear, maxYear, maxDuration, mode } = req.body;

  // Validate invitation
  const invitation = db.getInvitationByToken(token);
  if (!invitation) {
    return res.status(404).json({
      success: false,
      error: 'Invitation link is invalid or has expired'
    });
  }

  const userAId = invitation.creatorUserId;
  const userA = db.findUserById(userAId);
  const userB = db.findUserById(userBId);

  if (!userB) {
    return res.status(400).json({ error: 'User B not found' });
  }

  if (userAId === userBId) {
    return res.status(400).json({
      error: 'Cannot generate recommendations with yourself'
    });
  }

  // Get movies (with optional filters)
  let movies;
  if (genre || minYear || maxYear || maxDuration) {
    movies = db.getMoviesFiltered(
      genre,
      minYear ? parseInt(minYear) : null,
      maxYear ? parseInt(maxYear) : null,
      maxDuration ? parseInt(maxDuration) : null
    );
  } else {
    movies = db.getAllMovies();
  }

  // Get already-rated movies (exclude from recommendations)
  const ratedByA = db.getUserRatedMovieIds(userAId);
  const ratedByB = db.getUserRatedMovieIds(userBId);
  const excludeIds = new Set([...ratedByA, ...ratedByB]);

  // Calculate genre affinities
  const genreAffinityA = {};
  const genreAffinityB = {};

  db.getAverageRatingByGenre(userAId).forEach(row => {
    genreAffinityA[row.genre] = (row.avgRating - 1) / 4; // Normalize to 0-1
  });

  db.getAverageRatingByGenre(userBId).forEach(row => {
    genreAffinityB[row.genre] = (row.avgRating - 1) / 4;
  });

  // Score all movies
  const recommendations = movies
    .filter(movie => !excludeIds.has(movie.id))
    .map(movie => {
      // Get ratings (default 3 if not rated)
      const ratingA = db.getUserRating(userAId, movie.id)?.rating || 3;
      const ratingB = db.getUserRating(userBId, movie.id)?.rating || 3;

      // Individual scores
      const scoreA = ratingA;
      const scoreB = ratingB;

      // Genre affinity contribution
      const genreAffinityContribA = genreAffinityA[movie.genre] || 0.5;
      const genreAffinityContribB = genreAffinityB[movie.genre] || 0.5;

      // Weighted individual score (60% rating, 40% genre affinity)
      const weightedScoreA = (scoreA * 0.6) + (genreAffinityContribA * 5 * 0.4);
      const weightedScoreB = (scoreB * 0.6) + (genreAffinityContribB * 5 * 0.4);

      // Joint score with disagreement penalty
      const disagreement = Math.abs(weightedScoreA - weightedScoreB);
      const lambda = 0.5;
      const jointScore = (weightedScoreA + weightedScoreB) / 2 - (lambda * disagreement);

      // Explanation
      let factors = [];
      if (genreAffinityA[movie.genre] > 0.6) factors.push(`${userA.username} loves ${movie.genre}`);
      if (genreAffinityB[movie.genre] > 0.6) factors.push(`${userB.username} loves ${movie.genre}`);
      if (movie.tmdbRating >= 8.5) factors.push(`High TMDB rating (${movie.tmdbRating}/10)`);

      const explanation = factors.length > 0
        ? factors.join('. ')
        : `Both might enjoy ${movie.genre} movies`;

      return {
        id: movie.id,
        title: movie.title,
        genre: movie.genre,
        poster: movie.poster,
        tmdbRating: movie.tmdbRating,
        releaseYear: movie.releaseYear,
        runtime: movie.runtime,
        scoreA: parseFloat(weightedScoreA.toFixed(2)),
        scoreB: parseFloat(weightedScoreB.toFixed(2)),
        jointScore: parseFloat(jointScore.toFixed(2)),
        explanation
      };
    });

  // Sort by joint score and take top 10
  const top10 = recommendations
    .sort((a, b) => b.jointScore - a.jointScore)
    .slice(0, 10)
    .map((movie, index) => ({
      ...movie,
      rank: index + 1
    }));

  res.json({
    success: true,
    userA: userA.username,
    userB: userB.username,
    recommendations: top10,
    generatedAt: new Date().toISOString(),
    filters: {
      genre: genre || null,
      yearRange: { min: minYear || null, max: maxYear || null },
      maxDuration: maxDuration || null
    }
  });
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`\n✅ AppPelis MVP v2 Backend running on http://localhost:${PORT}`);
  console.log(`📍 SQLite Database: apppelis.db`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health\n`);
});
