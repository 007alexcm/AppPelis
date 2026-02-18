const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;

// Initialize database
async function initDb() {
  const SQL = await initSqlJs();
  const dbPath = path.join(__dirname, 'apppelis.db');

  // Load existing DB or create new
  let fileBuffer = null;
  if (fs.existsSync(dbPath)) {
    fileBuffer = fs.readFileSync(dbPath);
  }

  db = new SQL.Database(fileBuffer);
  return db;
}

// Save DB to disk
function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(path.join(__dirname, 'apppelis.db'), buffer);
}

// ============================================
// USERS
// ============================================
function findUserByUsername(username) {
  try {
    const result = db.exec('SELECT * FROM users WHERE username = ?', [username]);
    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      return {
        id: row[0],
        username: row[1],
        password: row[2],
        createdAt: row[3]
      };
    }
    return null;
  } catch (e) {
    console.error('findUserByUsername error:', e);
    return null;
  }
}

function findUserById(id) {
  try {
    const result = db.exec('SELECT * FROM users WHERE id = ?', [id]);
    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      return {
        id: row[0],
        username: row[1],
        password: row[2],
        createdAt: row[3]
      };
    }
    return null;
  } catch (e) {
    console.error('findUserById error:', e);
    return null;
  }
}

function createUser(username, password) {
  try {
    db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, password]);
    saveDb();

    // Get the new user
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result.length > 0 ? result[0].values[0][0] : null;

    return { id, username, password };
  } catch (e) {
    throw new Error('User already exists');
  }
}

// ============================================
// MOVIES
// ============================================
function getAllMovies() {
  try {
    const result = db.exec('SELECT * FROM movies ORDER BY title');
    if (result.length === 0) return [];

    return result[0].values.map(row => ({
      id: row[0],
      tmdbId: row[1],
      title: row[2],
      genre: row[3],
      tmdbRating: row[4],
      releaseYear: row[5],
      runtime: row[6],
      poster: row[7],
      createdAt: row[8]
    }));
  } catch (e) {
    console.error('getAllMovies error:', e);
    return [];
  }
}

function getMoviesFiltered(genre, minYear, maxYear, maxDuration) {
  try {
    let query = 'SELECT * FROM movies WHERE 1=1';
    const params = [];

    if (genre && genre !== 'All') {
      query += ' AND genre = ?';
      params.push(genre);
    }

    if (minYear && maxYear) {
      query += ' AND releaseYear BETWEEN ? AND ?';
      params.push(minYear, maxYear);
    } else if (minYear) {
      query += ' AND releaseYear >= ?';
      params.push(minYear);
    } else if (maxYear) {
      query += ' AND releaseYear <= ?';
      params.push(maxYear);
    }

    if (maxDuration) {
      query += ' AND runtime <= ?';
      params.push(maxDuration);
    }

    query += ' ORDER BY title';

    // Use prepared statements with sql.js
    const stmt = db.prepare(query);
    stmt.bind(params);

    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();

    return rows.map(row => ({
      id: row.id,
      tmdbId: row.tmdbId,
      title: row.title,
      genre: row.genre,
      tmdbRating: row.tmdbRating,
      releaseYear: row.releaseYear,
      runtime: row.runtime,
      poster: row.poster,
      createdAt: row.createdAt
    }));
  } catch (e) {
    console.error('getMoviesFiltered error:', e);
    return [];
  }
}

function getDistinctGenres() {
  try {
    const result = db.exec('SELECT DISTINCT genre FROM movies ORDER BY genre');
    if (result.length === 0) return [];

    return result[0].values.map(row => row[0]);
  } catch (e) {
    console.error('getDistinctGenres error:', e);
    return [];
  }
}

function getMovieById(id) {
  try {
    const result = db.exec('SELECT * FROM movies WHERE id = ?', [id]);
    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      return {
        id: row[0],
        tmdbId: row[1],
        title: row[2],
        genre: row[3],
        tmdbRating: row[4],
        releaseYear: row[5],
        runtime: row[6],
        poster: row[7],
        createdAt: row[8]
      };
    }
    return null;
  } catch (e) {
    console.error('getMovieById error:', e);
    return null;
  }
}

// ============================================
// RATINGS
// ============================================
function getUserRatings(userId) {
  try {
    const result = db.exec(`
      SELECT r.id, r.userId, r.movieId, r.rating, r.ratedAt,
             m.id as mid, m.tmdbId, m.title, m.genre, m.tmdbRating, m.releaseYear, m.runtime, m.poster
      FROM ratings r
      JOIN movies m ON r.movieId = m.id
      WHERE r.userId = ?
      ORDER BY r.ratedAt DESC
    `, [userId]);

    if (result.length === 0) return [];

    return result[0].values.map(row => ({
      id: row[0],
      userId: row[1],
      movieId: row[2],
      rating: row[3],
      ratedAt: row[4],
      movie: {
        id: row[5],
        tmdbId: row[6],
        title: row[7],
        genre: row[8],
        tmdbRating: row[9],
        releaseYear: row[10],
        runtime: row[11],
        poster: row[12]
      }
    }));
  } catch (e) {
    console.error('getUserRatings error:', e);
    return [];
  }
}

function getUserRatedMovieIds(userId) {
  try {
    const result = db.exec('SELECT movieId FROM ratings WHERE userId = ?', [userId]);
    if (result.length === 0) return [];

    return result[0].values.map(row => row[0]);
  } catch (e) {
    console.error('getUserRatedMovieIds error:', e);
    return [];
  }
}

function getUserRating(userId, movieId) {
  try {
    const result = db.exec('SELECT rating FROM ratings WHERE userId = ? AND movieId = ?', [userId, movieId]);
    if (result.length > 0 && result[0].values.length > 0) {
      return { rating: result[0].values[0][0] };
    }
    return null;
  } catch (e) {
    console.error('getUserRating error:', e);
    return null;
  }
}

function addRating(userId, movieId, rating) {
  try {
    // Try to insert
    db.run('INSERT INTO ratings (userId, movieId, rating) VALUES (?, ?, ?)', [userId, movieId, rating]);
    saveDb();
    return { userId, movieId, rating };
  } catch (e) {
    // Update if exists
    try {
      db.run('UPDATE ratings SET rating = ? WHERE userId = ? AND movieId = ?', [rating, userId, movieId]);
      saveDb();
      return { userId, movieId, rating };
    } catch (e2) {
      console.error('addRating error:', e2);
      throw e2;
    }
  }
}

function getAverageRatingByGenre(userId) {
  try {
    const result = db.exec(`
      SELECT m.genre, AVG(r.rating) as avgRating, COUNT(r.id) as count
      FROM ratings r
      JOIN movies m ON r.movieId = m.id
      WHERE r.userId = ?
      GROUP BY m.genre
    `, [userId]);

    if (result.length === 0) return [];

    return result[0].values.map(row => ({
      genre: row[0],
      avgRating: row[1],
      count: row[2]
    }));
  } catch (e) {
    console.error('getAverageRatingByGenre error:', e);
    return [];
  }
}

// ============================================
// INVITATIONS
// ============================================
function createInvitation(token, creatorUserId) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  try {
    db.run(
      'INSERT INTO invitations (token, creatorUserId, expiresAt) VALUES (?, ?, ?)',
      [token, creatorUserId, expiresAt]
    );
    saveDb();

    return {
      token,
      creatorUserId,
      expiresAt
    };
  } catch (e) {
    console.error('createInvitation error:', e);
    throw e;
  }
}

function getInvitationByToken(token) {
  try {
    const result = db.exec('SELECT * FROM invitations WHERE token = ?', [token]);
    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      return {
        id: row[0],
        token: row[1],
        creatorUserId: row[2],
        createdAt: row[3],
        expiresAt: row[4]
      };
    }
    return null;
  } catch (e) {
    console.error('getInvitationByToken error:', e);
    return null;
  }
}

function deleteExpiredInvitations() {
  try {
    db.run('DELETE FROM invitations WHERE expiresAt < datetime("now")');
    saveDb();
  } catch (e) {
    console.error('deleteExpiredInvitations error:', e);
  }
}

// ============================================
// EXPORTS
// ============================================
module.exports = {
  // Initialize
  initDb,
  saveDb,

  // Users
  findUserByUsername,
  findUserById,
  createUser,

  // Movies
  getAllMovies,
  getMoviesFiltered,
  getDistinctGenres,
  getMovieById,

  // Ratings
  getUserRatings,
  getUserRatedMovieIds,
  getUserRating,
  addRating,
  getAverageRatingByGenre,

  // Invitations
  createInvitation,
  getInvitationByToken,
  deleteExpiredInvitations
};
