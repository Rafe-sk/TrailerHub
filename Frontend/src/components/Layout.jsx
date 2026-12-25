import { useEffect, useRef, useState } from 'react';
import { Box, Drawer, IconButton, List, ListItemButton } from '@mui/material';
import MenuRounded from '@mui/icons-material/MenuRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './States';
import { TmdbAttribution } from './TmdbAttribution';

const links = [['/', 'Discover'], ['/genres', 'Genres'], ['/top-rated', 'Top Rated'], ['/upcoming', 'Upcoming']];

function Brand() {
  return <Link className="brand" to="/" aria-label="TrailerHub home"><span className="brand-mark"><PlayArrowRounded /></span>Trailer<span className="brand-accent">Hub</span></Link>;
}

export function Layout({ mode, toggleTheme }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const main = useRef(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      setOpen(false);
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
  }, [pathname]);

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="shell topbar">
          <Box className="menu-toggle" sx={{ display: { xs: 'block', md: 'none' } }}>
            <IconButton aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}><MenuRounded /></IconButton>
          </Box>
          <Brand />
          <nav className="desktop-navigation" aria-label="Primary">
            {links.map(([path, label]) => <NavLink key={path} to={path} end>{label}</NavLink>)}
          </nav>
          <div className="toolbar-actions">
            <IconButton component={NavLink} to="/search" aria-label="Search movies"><SearchRounded /></IconButton>
            <IconButton aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
              {mode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
            </IconButton>
          </div>
        </div>
      </header>
      <Drawer open={open} onClose={() => setOpen(false)} PaperProps={{ role: 'dialog', 'aria-modal': true, 'aria-label': 'Navigation', sx: { width: 'min(310px, 88vw)' } }}>
        <div className="drawer-heading"><Brand /><IconButton aria-label="Close navigation" onClick={() => setOpen(false)}><CloseRounded /></IconButton></div>
        <nav aria-label="Mobile primary">
          <List disablePadding>
            {[...links, ['/search', 'Search']].map(([path, label]) => (
              <ListItemButton key={path} component={NavLink} to={path} end onClick={() => setOpen(false)} sx={{ minHeight: 48 }}>{label}</ListItemButton>
            ))}
          </List>
        </nav>
      </Drawer>
      <main id="main-content" ref={main} tabIndex={-1}>
        <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
      </main>
      <footer className="site-footer">
        <div className="shell footer-grid">
          <Brand />
          <nav aria-label="Footer">
            <Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link>
          </nav>
          <TmdbAttribution />
        </div>
      </footer>
    </div>
  );
}
