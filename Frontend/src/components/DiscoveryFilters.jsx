import { useId, useState } from 'react';
import { Button, useMediaQuery } from '@mui/material';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';

const industries = [
  ['hollywood', 'Hollywood'], ['bollywood', 'Bollywood'], ['tollywood_telugu', 'Tollywood (Telugu)'],
  ['kollywood', 'Kollywood'], ['malayalam', 'Malayalam'],
];
const years = Array.from({ length: 130 }, (_, index) => new Date().getFullYear() + 1 - index);

export function DiscoveryFilters({ values, update, reset, genres, genreUnavailable, retryGenres, category }) {
  const { q, genre, year, industry } = values;
  const compact = useMediaQuery('(max-width:599px)');
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const searching = Boolean(q.trim());
  const filterCount = [genre, year, industry].filter(Boolean).length;
  return (
    <form className="discovery-filter" aria-label="Search and filter movies" onSubmit={event => event.preventDefault()}>
      <div className="filter-top">
        {compact
          ? <Button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(open => !open)}
            startIcon={<TuneRounded />} endIcon={<ExpandMoreRounded sx={{ transform: expanded ? 'rotate(180deg)' : undefined }} />}>
            Filters{filterCount > 0 && ` (${filterCount})`}
          </Button>
          : <div className="filter-title"><TuneRounded aria-hidden="true" /><span>Search &amp; filters</span></div>}
        {(q || filterCount > 0) && <Button size="small" onClick={reset}>Reset filters</Button>}
      </div>
      <div className="filter-fields">
        <label className="search-field">Movie title
          <span className="search-wrap"><SearchRounded aria-hidden="true" />
            <input type="search" value={q} onChange={event => update('q', event.target.value)} placeholder="Search for a movie" maxLength={120} />
          </span>
        </label>
        <div id={panelId} className="filter-panel" hidden={compact && !expanded}>
          <label>Genre
            <select value={genre} onChange={event => update('genre', event.target.value)} disabled={searching || !genres.length}>
              <option value="">All genres</option>
              {genres.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>Release year
            <select value={year} onChange={event => update('year', event.target.value)}>
              <option value="">Any year</option>
              {years.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>Industry
            <select value={category === 'bollywood' ? 'bollywood' : industry} onChange={event => update('industry', event.target.value)}
              disabled={searching || category === 'bollywood'}>
              <option value="">All industries</option>
              {industries.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </div>
      {(!compact || expanded) && searching && <p className="filter-note">Title search covers all genres and industries. Release year still applies.</p>}
      {(!compact || expanded) && !searching && genreUnavailable && <p className="filter-note">Genres could not load. <button type="button" className="text-action" onClick={retryGenres}>Retry genres</button></p>}
    </form>
  );
}
