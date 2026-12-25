import { useEffect } from 'react';
import { Button, Pagination, useMediaQuery } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { getGenres, getListing } from '../services/movieApi';
import { DiscoveryFilters } from '../components/DiscoveryFilters';
import { ErrorState, LoadingState, MessageState } from '../components/States';
import { Featured } from '../components/Featured';
import { MovieGrid } from '../components/MovieGrid';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const titles = {
  home: 'Discover movies', search: 'Search movies', genres: 'Discover by genre', trending: 'Trending movies',
  'top-rated': 'Top rated movies', upcoming: 'Upcoming movies', bollywood: 'Bollywood movies',
};

function useListing(mode, filters, enabled = true) {
  return useQuery({
    queryKey: ['movies', mode, filters],
    queryFn: ({ signal }) => getListing(mode, filters, signal),
    enabled,
  });
}

function Shelf({ mode, title, query }) {
  return (
    <section className="movie-section" aria-label={title}>
      <div className="section-heading">
        <h2>{title}</h2>
        <Button component={Link} to={`/${mode}`} endIcon={<ArrowForwardRounded />} aria-label={`View all ${title.toLowerCase()}`}>View all</Button>
      </div>
      <Results query={query} limit={6} />
    </section>
  );
}

function Results({ query, limit, waiting, reset }) {
  if (waiting || query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState key={query.errorUpdatedAt} error={query.error} retry={() => query.refetch()} />;
  if (!query.data.results.length) {
    return <MessageState title="No movies found" action={reset && <Button onClick={reset}>Clear filters</Button>}>Try another title or change the filters.</MessageState>;
  }
  return <MovieGrid movies={query.data.results.slice(0, limit)} priority={!limit} />;
}

export default function Discover({ category }) {
  const [params, setParams] = useSearchParams();
  const compact = useMediaQuery('(max-width:599px)');
  const q = (params.get('q') || '').slice(0, 120);
  const year = params.get('year') || '';
  const genre = q.trim() ? '' : params.get('genre') || '';
  const industry = q.trim() || category === 'bollywood' ? '' : params.get('industry') || '';
  const requestedPage = Number(params.get('page') || 1);
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 500 ? requestedPage : 1;
  const settled = useDebouncedValue(q.trim(), 350);
  const waiting = q.trim() !== settled;
  const landing = category === 'home' && !q.trim() && !genre && !year && !industry && page === 1;
  const mode = q.trim() ? 'search' : ['home', 'search', 'genres'].includes(category) ? 'discover' : category;
  const filters = q.trim() ? { q: settled, year, page } : { genre, industry, year, page };
  const featuredQuery = useListing('trending', { page: 1 }, landing);
  const top = useListing('top-rated', { page: 1 }, landing);
  const upcoming = useListing('upcoming', { page: 1 }, landing);
  const list = useListing(mode, filters, !landing && !waiting);
  const genres = useQuery({
    queryKey: ['genres'], queryFn: ({ signal }) => getGenres(signal), staleTime: 3_600_000,
  });

  useEffect(() => { document.title = `${titles[category]} · TrailerHub`; }, [category]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'q' && value.trim()) {
      next.delete('genre');
      next.delete('industry');
    }
    next.delete('page');
    setParams(next, { replace: key === 'q' && params.has('q') });
  }

  function reset() {
    setParams({});
  }

  const featured = featuredQuery.data?.results.find(movie => movie.backdrop_path) || featuredQuery.data?.results[0];
  const total = !waiting ? list.data?.total_pages ?? 0 : 0;
  const selectedGenre = genres.data?.find(item => String(item.id) === genre)?.name;
  const heading = q.trim() ? `Results for “${q.trim()}”` : selectedGenre || titles[category];

  return (
    <div className="shell content-stack">
      {landing && featured ? <Featured movie={featured} /> : (
        <div className="page-heading">
          <h1 id="results-title">{heading}</h1>
          {category === 'upcoming' && !q.trim() && <p>Movies with release dates in the next 90 days.</p>}
          {category === 'genres' && <Button component={Link} to="/bollywood" endIcon={<ArrowForwardRounded />}>Browse Bollywood</Button>}
        </div>
      )}
      <DiscoveryFilters values={{ q, genre, year, industry }} update={update} reset={reset} genres={genres.data ?? []}
        genreUnavailable={genres.isError} retryGenres={() => genres.refetch()} category={category} />
      {landing ? <>
        <Shelf mode="trending" title="Trending movies" query={featuredQuery} />
        <Shelf mode="top-rated" title="Top rated movies" query={top} />
        <Shelf mode="upcoming" title="Upcoming movies" query={upcoming} />
        {!!genres.data?.length && <section className="movie-section" aria-label="Browse by genre">
          <div className="section-heading"><h2>Browse by genre</h2><Button component={Link} to="/genres" endIcon={<ArrowForwardRounded />}>All genres</Button></div>
          <div className="genre-links">{genres.data.map(item => <Button key={item.id} variant="outlined" component={Link} to={`/genres?genre=${item.id}`}>{item.name}</Button>)}</div>
        </section>}
      </> : (
        <section className="movie-section" aria-labelledby="results-title">
          <Results query={list} waiting={waiting} reset={q || genre || year || industry ? reset : null} />
          {total > 1 && list.data?.results.length > 0 && <Pagination
            aria-label="Movie results pages" count={total} page={Math.min(page, total)}
            siblingCount={compact ? 0 : 1} boundaryCount={compact ? 0 : 1}
            onChange={(_, value) => {
              const next = new URLSearchParams(params);
              if (value === 1) next.delete('page');
              else next.set('page', String(value));
              setParams(next);
              document.getElementById('results-title')?.scrollIntoView({ block: 'start' });
            }}
          />}
        </section>
      )}
    </div>
  );
}
