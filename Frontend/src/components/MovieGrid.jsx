import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MovieArtwork, yearOf } from './MovieArtwork';
import { MovieRating } from './MovieRating';

export function MovieGrid({ movies, priority = false }) {
  return (
    <div className="movie-grid">
      {movies.map((movie, index) => <MovieCard key={movie.id} movie={movie} priority={priority && index < 2} />)}
    </div>
  );
}

function MovieCard({ movie, priority }) {
  return (
    <motion.article className="movie-card" whileHover={{ y: -4 }} transition={{ duration: 0.16 }}>
      <Link to={`/movie/${movie.id}`}>
        <div className="poster"><MovieArtwork path={movie.poster_path} size="w342" alt="" priority={priority} /></div>
        <div className="card-copy">
          <h3>{movie.title}</h3>
          <div className="card-meta">
            <span>{yearOf(movie.release_date) || 'Year unavailable'}</span>
            <MovieRating movie={movie} />
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
