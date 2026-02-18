// 100 movies dataset
const movies100 = [
  // Action
  { title: 'Avengers: Endgame', genre: 'Action', tmdbRating: 8.4, releaseYear: 2019, runtime: 181, poster: '🦸' },
  { title: 'The Dark Knight', genre: 'Action', tmdbRating: 9.0, releaseYear: 2008, runtime: 152, poster: '🦇' },
  { title: 'Gladiator', genre: 'Action', tmdbRating: 8.5, releaseYear: 2000, runtime: 155, poster: '⚔️' },
  { title: 'The Avengers', genre: 'Action', tmdbRating: 8.0, releaseYear: 2012, runtime: 143, poster: '⚡' },
  { title: 'Top Gun: Maverick', genre: 'Action', tmdbRating: 8.3, releaseYear: 2022, runtime: 131, poster: '✈️' },
  { title: 'Mad Max: Fury Road', genre: 'Action', tmdbRating: 8.1, releaseYear: 2015, runtime: 120, poster: '🚗' },
  { title: 'John Wick', genre: 'Action', tmdbRating: 7.4, releaseYear: 2014, runtime: 101, poster: '🔫' },
  { title: 'Fast & Furious', genre: 'Action', tmdbRating: 6.5, releaseYear: 2009, runtime: 107, poster: '🏁' },
  { title: 'Mission: Impossible', genre: 'Action', tmdbRating: 8.1, releaseYear: 1996, runtime: 110, poster: '🕵️' },
  { title: 'Die Hard', genre: 'Action', tmdbRating: 8.5, releaseYear: 1988, runtime: 131, poster: '💥' },

  // Sci-Fi
  { title: 'Inception', genre: 'Sci-Fi', tmdbRating: 8.8, releaseYear: 2010, runtime: 148, poster: '🌀' },
  { title: 'The Matrix', genre: 'Sci-Fi', tmdbRating: 8.7, releaseYear: 1999, runtime: 136, poster: '💊' },
  { title: 'Dune', genre: 'Sci-Fi', tmdbRating: 8.0, releaseYear: 2021, runtime: 166, poster: '🪐' },
  { title: 'Interstellar', genre: 'Sci-Fi', tmdbRating: 8.6, releaseYear: 2014, runtime: 169, poster: '🚀' },
  { title: 'Avatar', genre: 'Sci-Fi', tmdbRating: 7.8, releaseYear: 2009, runtime: 162, poster: '🌍' },
  { title: 'Blade Runner', genre: 'Sci-Fi', tmdbRating: 8.1, releaseYear: 1982, runtime: 117, poster: '🤖' },
  { title: 'The Terminator', genre: 'Sci-Fi', tmdbRating: 8.1, releaseYear: 1984, runtime: 107, poster: '🦾' },
  { title: '2001: A Space Odyssey', genre: 'Sci-Fi', tmdbRating: 8.3, releaseYear: 1968, runtime: 149, poster: '🛸' },
  { title: 'Back to the Future', genre: 'Sci-Fi', tmdbRating: 8.5, releaseYear: 1985, runtime: 116, poster: '⏰' },
  { title: 'Arrival', genre: 'Sci-Fi', tmdbRating: 7.9, releaseYear: 2016, runtime: 116, poster: '👽' },

  // Drama
  { title: 'The Shawshank Redemption', genre: 'Drama', tmdbRating: 9.3, releaseYear: 1994, runtime: 142, poster: '🔓' },
  { title: 'Forrest Gump', genre: 'Drama', tmdbRating: 8.8, releaseYear: 1994, runtime: 142, poster: '🏃' },
  { title: 'Fight Club', genre: 'Drama', tmdbRating: 8.8, releaseYear: 1999, runtime: 139, poster: '👊' },
  { title: 'Joker', genre: 'Drama', tmdbRating: 8.4, releaseYear: 2019, runtime: 122, poster: '🃏' },
  { title: 'Oppenheimer', genre: 'Drama', tmdbRating: 8.5, releaseYear: 2023, runtime: 180, poster: '☢️' },
  { title: 'The Godfather Part II', genre: 'Drama', tmdbRating: 9.0, releaseYear: 1974, runtime: 202, poster: '👨‍⚖️' },
  { title: 'Parasite', genre: 'Drama', tmdbRating: 8.5, releaseYear: 2019, runtime: 132, poster: '🏚️' },
  { title: 'Whiplash', genre: 'Drama', tmdbRating: 8.5, releaseYear: 2014, runtime: 106, poster: '🥁' },
  { title: 'Moonlight', genre: 'Drama', tmdbRating: 7.4, releaseYear: 2016, runtime: 111, poster: '🌙' },
  { title: 'La La Land', genre: 'Drama', tmdbRating: 8.0, releaseYear: 2016, runtime: 128, poster: '🎬' },

  // Comedy
  { title: 'The Office', genre: 'Comedy', tmdbRating: 9.0, releaseYear: 2005, runtime: 24, poster: '😂' },
  { title: 'Superbad', genre: 'Comedy', tmdbRating: 7.6, releaseYear: 2007, runtime: 113, poster: '🤓' },
  { title: 'The Grand Budapest Hotel', genre: 'Comedy', tmdbRating: 8.1, releaseYear: 2014, runtime: 99, poster: '🏨' },
  { title: 'Knives Out', genre: 'Comedy', tmdbRating: 7.9, releaseYear: 2019, runtime: 130, poster: '🔪' },
  { title: 'Juno', genre: 'Comedy', tmdbRating: 7.5, releaseYear: 2007, runtime: 96, poster: '🤰' },
  { title: 'Groundhog Day', genre: 'Comedy', tmdbRating: 8.0, releaseYear: 1993, runtime: 101, poster: '☃️' },
  { title: 'Ferris Bueller\'s Day Off', genre: 'Comedy', tmdbRating: 7.8, releaseYear: 1986, runtime: 103, poster: '🚗' },
  { title: 'The Princess Bride', genre: 'Comedy', tmdbRating: 8.1, releaseYear: 1987, runtime: 98, poster: '👸' },
  { title: 'Singin\' in the Rain', genre: 'Comedy', tmdbRating: 8.3, releaseYear: 1952, runtime: 103, poster: '☔' },
  { title: 'Some Like It Hot', genre: 'Comedy', tmdbRating: 8.2, releaseYear: 1959, runtime: 120, poster: '🎺' },

  // Crime/Thriller
  { title: 'Pulp Fiction', genre: 'Crime', tmdbRating: 8.9, releaseYear: 1994, runtime: 154, poster: '🎥' },
  { title: 'The Godfather', genre: 'Crime', tmdbRating: 9.2, releaseYear: 1972, runtime: 175, poster: '🍷' },
  { title: 'Goodfellas', genre: 'Crime', tmdbRating: 8.7, releaseYear: 1990, runtime: 146, poster: '🎩' },
  { title: 'The Departed', genre: 'Crime', tmdbRating: 8.5, releaseYear: 2006, runtime: 151, poster: '🚨' },
  { title: 'Se7en', genre: 'Crime', tmdbRating: 8.6, releaseYear: 1995, runtime: 127, poster: '🔍' },
  { title: 'Mystic River', genre: 'Crime', tmdbRating: 8.2, releaseYear: 2003, runtime: 138, poster: '💧' },
  { title: 'The Usual Suspects', genre: 'Crime', tmdbRating: 8.5, releaseYear: 1995, runtime: 106, poster: '🎭' },
  { title: 'Donnie Brasco', genre: 'Crime', tmdbRating: 7.5, releaseYear: 1997, runtime: 127, poster: '🕵️‍♂️' },
  { title: 'Scarface', genre: 'Crime', tmdbRating: 8.3, releaseYear: 1983, runtime: 170, poster: '💰' },
  { title: 'The Wolf of Wall Street', genre: 'Crime', tmdbRating: 8.2, releaseYear: 2013, runtime: 180, poster: '📈' },

  // Romance
  { title: 'Titanic', genre: 'Romance', tmdbRating: 7.8, releaseYear: 1997, runtime: 194, poster: '🚢' },
  { title: 'The Notebook', genre: 'Romance', tmdbRating: 7.8, releaseYear: 2004, runtime: 123, poster: '💔' },
  { title: 'Pride and Prejudice', genre: 'Romance', tmdbRating: 7.8, releaseYear: 2005, runtime: 127, poster: '💌' },
  { title: 'Breakfast at Tiffany\'s', genre: 'Romance', tmdbRating: 7.8, releaseYear: 1961, runtime: 115, poster: '💎' },
  { title: 'Roman Holiday', genre: 'Romance', tmdbRating: 8.0, releaseYear: 1953, runtime: 118, poster: '🛴' },
  { title: 'Casablanca', genre: 'Romance', tmdbRating: 8.5, releaseYear: 1942, runtime: 102, poster: '🚬' },
  { title: 'The Great Gatsby', genre: 'Romance', tmdbRating: 7.2, releaseYear: 2013, runtime: 143, poster: '🍾' },
  { title: 'Notting Hill', genre: 'Romance', tmdbRating: 7.1, releaseYear: 1999, runtime: 124, poster: '🏘️' },
  { title: 'Amélie', genre: 'Romance', tmdbRating: 8.3, releaseYear: 2001, runtime: 122, poster: '🎨' },
  { title: 'Eternal Sunshine of the Spotless Mind', genre: 'Romance', tmdbRating: 8.3, releaseYear: 2004, runtime: 108, poster: '☀️' },

  // Horror
  { title: 'The Shining', genre: 'Horror', tmdbRating: 8.4, releaseYear: 1980, runtime: 146, poster: '👻' },
  { title: 'The Exorcist', genre: 'Horror', tmdbRating: 8.0, releaseYear: 1973, runtime: 132, poster: '😈' },
  { title: 'Hereditary', genre: 'Horror', tmdbRating: 7.3, releaseYear: 2018, runtime: 127, poster: '🪶' },
  { title: 'The Conjuring', genre: 'Horror', tmdbRating: 7.5, releaseYear: 2013, runtime: 112, poster: '👿' },
  { title: 'A Nightmare on Elm Street', genre: 'Horror', tmdbRating: 7.5, releaseYear: 1984, runtime: 91, poster: '💤' },
  { title: 'The Ring', genre: 'Horror', tmdbRating: 7.1, releaseYear: 2002, runtime: 115, poster: '📹' },
  { title: 'Halloween', genre: 'Horror', tmdbRating: 7.8, releaseYear: 1978, runtime: 91, poster: '🎃' },
  { title: 'Insidious', genre: 'Horror', tmdbRating: 6.8, releaseYear: 2010, runtime: 103, poster: '🕷️' },
  { title: 'The Sixth Sense', genre: 'Horror', tmdbRating: 8.1, releaseYear: 1999, runtime: 107, poster: '👁️' },
  { title: 'Poltergeist', genre: 'Horror', tmdbRating: 7.3, releaseYear: 1982, runtime: 114, poster: '📺' },

  // Animation
  { title: 'Spirited Away', genre: 'Animation', tmdbRating: 8.6, releaseYear: 2001, runtime: 125, poster: '🐉' },
  { title: 'Howl\'s Moving Castle', genre: 'Animation', tmdbRating: 8.2, releaseYear: 2004, runtime: 119, poster: '🏰' },
  { title: 'Your Name', genre: 'Animation', tmdbRating: 8.2, releaseYear: 2016, runtime: 106, poster: '☄️' },
  { title: 'Toy Story', genre: 'Animation', tmdbRating: 8.3, releaseYear: 1995, runtime: 81, poster: '🤠' },
  { title: 'Finding Nemo', genre: 'Animation', tmdbRating: 8.1, releaseYear: 2003, runtime: 100, poster: '🐠' },
  { title: 'The Lion King', genre: 'Animation', tmdbRating: 8.5, releaseYear: 1994, runtime: 88, poster: '🦁' },
  { title: 'Frozen', genre: 'Animation', tmdbRating: 7.4, releaseYear: 2013, runtime: 102, poster: '❄️' },
  { title: 'Coco', genre: 'Animation', tmdbRating: 8.4, releaseYear: 2017, runtime: 105, poster: '💀' },
  { title: 'The Incredibles', genre: 'Animation', tmdbRating: 7.7, releaseYear: 2004, runtime: 115, poster: '🦸' },
  { title: 'Inside Out', genre: 'Animation', tmdbRating: 8.2, releaseYear: 2015, runtime: 98, poster: '😊' },

  // Adventure
  { title: 'Raiders of the Lost Ark', genre: 'Adventure', tmdbRating: 8.4, releaseYear: 1981, runtime: 115, poster: '🏺' },
  { title: 'Indiana Jones and the Last Crusade', genre: 'Adventure', tmdbRating: 8.3, releaseYear: 1989, runtime: 127, poster: '🍷' },
  { title: 'The Lord of the Rings: Fellowship', genre: 'Adventure', tmdbRating: 8.8, releaseYear: 2001, runtime: 178, poster: '💍' },
  { title: 'The Hobbit', genre: 'Adventure', tmdbRating: 7.1, releaseYear: 2012, runtime: 169, poster: '🧙' },
  { title: 'Pirates of the Caribbean', genre: 'Adventure', tmdbRating: 8.1, releaseYear: 2003, runtime: 143, poster: '🏴‍☠️' },
  { title: 'Jungle Book', genre: 'Adventure', tmdbRating: 7.4, releaseYear: 2016, runtime: 106, poster: '🐯' },
  { title: 'The Great Adventure', genre: 'Adventure', tmdbRating: 7.0, releaseYear: 2018, runtime: 110, poster: '⛰️' },
  { title: 'National Treasure', genre: 'Adventure', tmdbRating: 6.8, releaseYear: 2004, runtime: 131, poster: '🗺️' },
  { title: 'Journey to the Center of the Earth', genre: 'Adventure', tmdbRating: 5.7, releaseYear: 2008, runtime: 93, poster: '🌋' },
  { title: 'The Mummy', genre: 'Adventure', tmdbRating: 7.1, releaseYear: 1999, runtime: 125, poster: '🪦' }
];

module.exports = {
  movies100
};
