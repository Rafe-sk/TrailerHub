import { useState } from 'react';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import { MovieArtwork } from './MovieArtwork';

export function TrailerPreview({ movie, trailer, onPlay }) {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  return (
    <>
      <button className="trailer-preview" type="button" onClick={onPlay} aria-label={`Play trailer for ${movie.title}`}>
        {thumbnailFailed
          ? <MovieArtwork path={movie.backdrop_path || movie.poster_path} size="w780" alt="" />
          : <img src={`https://i.ytimg.com/vi/${trailer.key}/mqdefault.jpg`} alt="" loading="lazy" referrerPolicy="no-referrer"
            onError={() => setThumbnailFailed(true)} />}
        <span className="trailer-play"><PlayArrowRounded aria-hidden="true" /></span>
      </button>
      {trailer.name && <p>{trailer.name}</p>}
    </>
  );
}
