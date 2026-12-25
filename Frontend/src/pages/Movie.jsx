import { useEffect, useRef } from 'react';
import { Button, Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getMovie } from '../services/movieApi';
import { ErrorState, LoadingState, MessageState } from '../components/States';
import { MovieArtwork, yearOf } from '../components/MovieArtwork';
import { MovieRating } from '../components/MovieRating';
import { MovieGrid } from '../components/MovieGrid';
import { TrailerPreview } from '../components/TrailerPreview';

function formatDate(value) {
  if (!yearOf(value)) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.valueOf()) ? '' : new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}

function MovieContent({ movie }) {
  const [params, setParams] = useSearchParams();
  const watch = params.get('watch') === '1';
  const trailerSection = useRef(null);
  const trailer = movie.trailers.find(item => typeof item?.key === 'string' && /^[\w-]{11}$/.test(item.key));
  const release = formatDate(movie.release_date);

  useEffect(() => {
    if (watch && !trailer) trailerSection.current?.focus();
  }, [watch, trailer]);

  function setWatch(open) {
    const next = new URLSearchParams(params);
    if (open) next.set('watch', '1');
    else next.delete('watch');
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="detail-hero">
        <MovieArtwork path={movie.backdrop_path} size="w1280" priority alt="" className="hero-image" />
        <div className="hero-scrim" />
        <div className="detail-hero-content">
          <MovieArtwork path={movie.poster_path} size="w342" alt={`${movie.title} poster`} className="detail-poster" />
          <div className="detail-title">
            <h1>{movie.title}</h1>
            {movie.tagline && <p>{movie.tagline}</p>}
            <div className="hero-meta">
              <MovieRating movie={movie} />
              {release && <span>{release}</span>}
              {movie.runtime > 0 && <span>{movie.runtime} min</span>}
            </div>
            {trailer && <Button onClick={() => setWatch(true)} variant="contained" startIcon={<PlayArrowRounded />}>Watch trailer</Button>}
          </div>
        </div>
      </div>
      <div className="detail-facts">
        <section aria-labelledby="overview-heading">
          <h2 id="overview-heading">Overview</h2>
          <p>{movie.overview || 'A synopsis is unavailable for this movie.'}</p>
          {!!movie.genres.length && <div className="genre-links" aria-label="Genres">
            {movie.genres.map(genre => <Button key={genre.id} size="small" variant="outlined" component={Link} to={`/genres?genre=${genre.id}`}>{genre.name}</Button>)}
          </div>}
          {movie.director && <p><strong>Director</strong> · {movie.director}</p>}
        </section>
        <section className="trailer-panel" ref={trailerSection} tabIndex={-1} aria-labelledby="trailer-heading">
          <h2 id="trailer-heading">Trailer</h2>
          {trailer
            ? <TrailerPreview key={trailer.key} movie={movie} trailer={trailer} onPlay={() => setWatch(true)} />
            : <p>A YouTube trailer is unavailable for this movie.</p>}
        </section>
      </div>
      {!!movie.cast.length && <section className="movie-section" aria-labelledby="cast-heading">
        <div className="section-heading"><h2 id="cast-heading">Cast</h2></div>
        <ul className="cast-grid">
          {movie.cast.map((person, index) => <li key={`${person.id}-${index}`}>
            <MovieArtwork path={person.profile_path} size="w185" alt="" person />
            <div><strong>{person.name}</strong>{person.character && <span>{person.character}</span>}</div>
          </li>)}
        </ul>
      </section>}
      {!!movie.related.length && <section className="movie-section" aria-labelledby="related-heading">
        <div className="section-heading"><h2 id="related-heading">Related movies</h2></div>
        <MovieGrid movies={movie.related} />
      </section>}
      {trailer && <Dialog open={watch} onClose={() => setWatch(false)} fullWidth maxWidth="md" aria-labelledby="player-title">
        <DialogTitle id="player-title" className="dialog-heading">
          <span>{movie.title} trailer</span>
          <IconButton aria-label="Close trailer" onClick={() => setWatch(false)} autoFocus><CloseRounded /></IconButton>
        </DialogTitle>
        <DialogContent>
          {watch && <iframe className="trailer-frame" title={`${movie.title} trailer player`}
            src={`https://www.youtube-nocookie.com/embed/${trailer.key}`}
            referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" />}
          <Button component="a" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</Button>
        </DialogContent>
      </Dialog>}
    </>
  );
}

export default function Movie() {
  const { id } = useParams();
  const valid = /^\d+$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647;
  const query = useQuery({ queryKey: ['movie', id], queryFn: ({ signal }) => getMovie(id, signal), enabled: valid });
  const title = query.data?.title;
  useEffect(() => { document.title = `${title || 'Movie details'} · TrailerHub`; }, [title]);

  return (
    <div className="shell content-stack">
      <Button className="back-link" component={Link} to="/" startIcon={<ArrowBackRounded />}>Back to Discover</Button>
      {!valid ? <MessageState title="Invalid movie link" error>Open a movie from Discover or search for its title.</MessageState>
        : query.isPending ? <LoadingState count={3} label="Loading movie details" />
          : query.isError ? <ErrorState key={query.errorUpdatedAt} error={query.error} retry={() => query.refetch()} />
            : <MovieContent key={id} movie={query.data} />}
    </div>
  );
}
