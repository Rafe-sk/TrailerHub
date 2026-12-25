import StarRounded from '@mui/icons-material/StarRounded';

export function MovieRating({ movie }) {
  const rating = movie.vote_average;
  if (!Number.isFinite(rating) || rating <= 0 || rating > 10) return null;

  return (
    <span className="rating" title="TMDB rating out of 10">
      <StarRounded aria-hidden="true" />{rating.toFixed(1)} <small>TMDB</small>
    </span>
  );
}
