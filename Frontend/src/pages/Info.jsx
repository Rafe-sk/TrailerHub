import { useEffect } from 'react';
import { Button } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Link } from 'react-router-dom';
import { TmdbAttribution } from '../components/TmdbAttribution';

const pages = {
  about: {
    title: 'About TrailerHub',
    introduction: 'A movie discovery project for finding your next watch.',
    sections: [
      ['Discover movies', 'Browse weekly trends, high-rated titles, upcoming releases, genres, and regional film industries. Movie pages collect trailers, cast, and related titles when available.'],
      ['Data and artwork', 'Movie information and artwork come from The Movie Database (TMDB). Available trailers open in a YouTube player.'],
    ],
  },
  contact: {
    title: 'Contact',
    introduction: 'TrailerHub is an independent developer portfolio project.',
    sections: [
      ['Project feedback', 'This instance has no contact form, newsletter, or public support address. If a developer shared this project with you, send feedback through the original channel.'],
    ],
  },
  privacy: {
    title: 'Privacy',
    introduction: 'TrailerHub has no accounts, analytics integration, contact form, or newsletter.',
    sections: [
      ['Search and preferences', 'Search terms and filters appear in the page URL and are sent to the TrailerHub API to find movies. The API forwards the relevant search or filter parameters to TMDB. The browser stores your theme preference locally.'],
      ['Network requests', 'The API uses an in-memory, time-limited cache for movie responses and tracks client IP addresses briefly for rate limiting. Your hosting provider may keep separate access logs.'],
      ['Artwork and trailers', 'Your browser requests public artwork directly from TMDB. Trailer previews request a thumbnail from YouTube. When you open a trailer, your browser connects to YouTube’s privacy-enhanced player. Following external links takes you to the provider’s site, where its privacy terms apply.'],
    ],
  },
};

export default function Info({ page }) {
  const content = pages[page] || {
    title: 'Page not found',
    introduction: 'The page you requested is unavailable. Visit Discover or search for a movie.',
    sections: [],
  };
  useEffect(() => { document.title = `${content.title} · TrailerHub`; }, [content.title]);
  return (
    <div className="shell content-stack">
      <article className="info-page">
        {page === '*' && <p className="eyebrow">404</p>}
        <h1>{content.title}</h1>
        <p className="info-intro">{content.introduction}</p>
        {content.sections.map(([title, copy]) => <section key={title}><h2>{title}</h2><p>{copy}</p></section>)}
        {page === 'about' && <TmdbAttribution />}
        <Button component={Link} to="/" variant="contained" endIcon={<ArrowForwardRounded />}>Discover movies</Button>
      </article>
    </div>
  );
}
