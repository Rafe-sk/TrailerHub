import { Button } from '@mui/material';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MovieArtwork, yearOf } from './MovieArtwork';
import { MovieRating } from './MovieRating';

export function Featured({ movie }) {
  if (!movie) return null;
  const year = yearOf(movie.release_date);
  return (
    <motion.section className="featured" aria-labelledby="featured-title" initial={{ opacity: 0.9 }} animate={{ opacity: 1 }}>
      <MovieArtwork path={movie.backdrop_path || movie.poster_path} size="w1280" priority alt="" className="hero-image" />
      <div className="hero-scrim" />
      <div className="hero-content">
        <p className="eyebrow">Featured · Trending this week</p>
        <h1 id="featured-title">{movie.title}</h1>
        <div className="hero-meta">
          <MovieRating movie={movie} />
          {year && <span>{year}</span>}
        </div>
        {movie.overview && <p className="hero-overview">{movie.overview}</p>}
        <div className="hero-actions">
          <Button component={Link} to={`/movie/${movie.id}?watch=1`} variant="contained" startIcon={<PlayArrowRounded />}>Watch trailer</Button>
          <Button component={Link} to={`/movie/${movie.id}`} variant="outlined" endIcon={<ArrowForwardRounded />}>View details</Button>
        </div>
      </div>
    </motion.section>
  );
}
