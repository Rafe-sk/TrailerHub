export function TmdbAttribution() {
  return (
    <div className="attribution">
      <a className="tmdb-link" href="https://www.themoviedb.org/" aria-label="The Movie Database">
        <img src={`${import.meta.env.BASE_URL}tmdb-logo.svg`} alt="TMDB" width="58" height="18" loading="lazy" />
      </a>
      <small>This product uses the TMDB API but is not endorsed or certified by TMDB.</small>
    </div>
  );
}
