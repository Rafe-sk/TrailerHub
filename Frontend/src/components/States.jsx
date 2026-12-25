import { Component, useEffect, useState } from 'react';
import { Button, Skeleton } from '@mui/material';
import ErrorOutline from '@mui/icons-material/ErrorOutline';
import MovieOutlined from '@mui/icons-material/MovieOutlined';

export function LoadingState({ count = 6, label = 'Loading movies' }) {
  return (
    <div className="loading-state" role="status" aria-label={label}>
      <div className="movie-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => <Skeleton key={index} variant="rounded" className="poster-skeleton" />)}
      </div>
    </div>
  );
}

export function MessageState({ title, children, error = false, action }) {
  const Icon = error ? ErrorOutline : MovieOutlined;
  return (
    <div className="message-state" role={error ? 'alert' : 'status'}>
      <Icon aria-hidden="true" />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, retry }) {
  const [waiting, setWaiting] = useState(() => error?.retryAfter || 0);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setWaiting(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [waiting]);
  const missing = error?.status === 404;
  const busy = error?.status === 429;
  const title = missing ? 'Movie not found' : busy ? 'Too many requests' : 'Movie data is unavailable';
  const description = busy ? 'The movie service is busy. Please wait before trying again.'
    : missing ? 'This movie may no longer be available. Try another title.'
      : error?.status === 400 ? error.message : 'Check your connection and try again.';
  return (
    <MessageState title={title} error action={retry && !missing && error?.status !== 400
      ? <Button variant="outlined" disabled={waiting > 0} onClick={retry}>{waiting ? `Retry in ${waiting}s` : 'Try again'}</Button>
      : null}>
      {description}
    </MessageState>
  );
}

export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <MessageState title="Something went wrong" error action={<Button onClick={() => window.location.reload()}>Reload page</Button>}>
          Reload TrailerHub to try again.
        </MessageState>
      );
    }
    return this.props.children;
  }
}
