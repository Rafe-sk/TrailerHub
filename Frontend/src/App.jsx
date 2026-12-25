import { lazy, Suspense, useMemo, useState } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { createTrailerTheme } from './theme/theme';
import { Layout } from './components/Layout';
import { ErrorBoundary, LoadingState } from './components/States';

const Discover = lazy(() => import('./pages/Discover'));
const Movie = lazy(() => import('./pages/Movie'));
const Info = lazy(() => import('./pages/Info'));
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 120_000, gcTime: 300_000, retry: false, networkMode: 'always', refetchOnWindowFocus: false, refetchOnReconnect: true } },
});

function savedMode() {
  try {
    return localStorage.getItem('trailerhub-theme') === 'light' || (!localStorage.getItem('trailerhub-theme') && localStorage.getItem('theme') === 'light') ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [mode, setMode] = useState(savedMode);
  const theme = useMemo(() => createTrailerTheme(mode), [mode]);
  const toggleTheme = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    try {
      localStorage.setItem('trailerhub-theme', next);
    } catch {
      // The current theme still works without browser storage.
    }
  };

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <MotionConfig reducedMotion="user">
            <BrowserRouter basename={import.meta.env.BASE_URL} useTransitions={false}>
              <Routes>
                <Route element={<Layout mode={mode} toggleTheme={toggleTheme} />}>
                  <Route path="/" element={<Suspense fallback={<LoadingState />}><Discover key="home" category="home" /></Suspense>} />
                  {['search', 'genres', 'trending', 'top-rated', 'upcoming', 'bollywood'].map(category => (
                    <Route key={category} path={`/${category}`} element={<Suspense fallback={<LoadingState />}><Discover key={category} category={category} /></Suspense>} />
                  ))}
                  <Route path="/movie/:id" element={<Suspense fallback={<LoadingState />}><Movie /></Suspense>} />
                  {['about', 'contact', 'privacy', '*'].map(page => (
                    <Route key={page} path={page} element={<Suspense fallback={<LoadingState />}><Info page={page} /></Suspense>} />
                  ))}
                </Route>
              </Routes>
            </BrowserRouter>
          </MotionConfig>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
