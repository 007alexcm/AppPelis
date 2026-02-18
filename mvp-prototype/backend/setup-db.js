const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const { movies100 } = require('./data');

async function setupDatabase() {
  console.log('🗄️  Setting up AppPelis Database...\n');

  const SQL = await initSqlJs();
  const dbPath = path.join(__dirname, 'apppelis.db');

  // Create new database
  const db = new SQL.Database();

  // ============================================
  // CREATE TABLES
  // ============================================

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY,
      tmdbId INTEGER UNIQUE,
      title TEXT NOT NULL,
      genre TEXT NOT NULL,
      tmdbRating REAL,
      releaseYear INTEGER,
      runtime INTEGER,
      poster TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY,
      userId INTEGER NOT NULL,
      movieId INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      ratedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES users(id),
      FOREIGN KEY(movieId) REFERENCES movies(id),
      UNIQUE(userId, movieId)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS invitations (
      id INTEGER PRIMARY KEY,
      token TEXT UNIQUE NOT NULL,
      creatorUserId INTEGER NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      expiresAt DATETIME NOT NULL,
      FOREIGN KEY(creatorUserId) REFERENCES users(id)
    );
  `);

  console.log('✅ Tables created\n');

  // ============================================
  // SEED USERS
  // ============================================

  const seedUsers = [
    { username: 'alice', password: 'alice123' },
    { username: 'bob', password: 'bob123' }
  ];

  seedUsers.forEach(user => {
    try {
      db.run('INSERT INTO users (username, password) VALUES (?, ?)', [user.username, user.password]);
    } catch (e) {
      // User might already exist
    }
  });

  console.log(`✅ ${seedUsers.length} users seeded\n`);

  // ============================================
  // SEED MOVIES (100)
  // ============================================

  movies100.forEach((movie, idx) => {
    try {
      db.run(
        'INSERT INTO movies (tmdbId, title, genre, tmdbRating, releaseYear, runtime, poster) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [idx + 1, movie.title, movie.genre, movie.tmdbRating, movie.releaseYear, movie.runtime, movie.poster]
      );
    } catch (e) {
      // Duplicate might exist
    }
  });

  console.log(`✅ ${movies100.length} movies seeded\n`);

  // ============================================
  // SEED RATINGS
  // ============================================

  // Alice's ratings (prefers action, sci-fi)
  const aliceRatings = [
    { movieId: 1, rating: 5 },   // Avengers
    { movieId: 2, rating: 4 },   // Inception
    { movieId: 4, rating: 5 },   // Dark Knight
    { movieId: 6, rating: 4 },   // Dune
    { movieId: 8, rating: 5 },   // Interstellar
    { movieId: 12, rating: 4 },  // The Matrix
    { movieId: 13, rating: 5 },  // Gladiator
    { movieId: 18, rating: 4 },  // Avengers 2
    { movieId: 20, rating: 4 },  // Top Gun
    { movieId: 26, rating: 5 },  // Mad Max
    { movieId: 30, rating: 4 },  // Blade Runner
    { movieId: 35, rating: 4 },  // Terminator
    { movieId: 40, rating: 5 }   // John Wick
  ];

  // Bob's ratings (prefers comedy, drama, sci-fi)
  const bobRatings = [
    { movieId: 1, rating: 3 },   // Avengers
    { movieId: 2, rating: 5 },   // Inception
    { movieId: 3, rating: 5 },   // The Office
    { movieId: 5, rating: 4 },   // Forrest Gump
    { movieId: 8, rating: 5 },   // Interstellar
    { movieId: 9, rating: 5 },   // Shawshank
    { movieId: 11, rating: 4 },  // Fight Club
    { movieId: 14, rating: 4 },  // Joker
    { movieId: 15, rating: 5 },  // Godfather
    { movieId: 25, rating: 5 },  // Pulp Fiction
    { movieId: 28, rating: 4 },  // Goodfellas
    { movieId: 32, rating: 5 }   // Parasite
  ];

  aliceRatings.forEach(r => {
    try {
      db.run('INSERT INTO ratings (userId, movieId, rating) VALUES (?, ?, ?)', [1, r.movieId, r.rating]);
    } catch (e) {}
  });

  bobRatings.forEach(r => {
    try {
      db.run('INSERT INTO ratings (userId, movieId, rating) VALUES (?, ?, ?)', [2, r.movieId, r.rating]);
    } catch (e) {}
  });

  console.log(`✅ ${aliceRatings.length + bobRatings.length} ratings seeded\n`);

  // ============================================
  // VERIFY
  // ============================================

  const userResult = db.exec('SELECT COUNT(*) as count FROM users');
  const userCount = userResult.length > 0 ? userResult[0].values[0][0] : 0;

  const movieResult = db.exec('SELECT COUNT(*) as count FROM movies');
  const movieCount = movieResult.length > 0 ? movieResult[0].values[0][0] : 0;

  const ratingResult = db.exec('SELECT COUNT(*) as count FROM ratings');
  const ratingCount = ratingResult.length > 0 ? ratingResult[0].values[0][0] : 0;

  console.log('📊 Database Status:');
  console.log(`   Users: ${userCount}`);
  console.log(`   Movies: ${movieCount}`);
  console.log(`   Ratings: ${ratingCount}`);
  console.log(`\n✅ Database setup complete!\n`);

  // Save to file
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);

  db.close();
}

setupDatabase().catch(err => {
  console.error('❌ Setup error:', err);
  process.exit(1);
});
