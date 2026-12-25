import { createApp } from './src/app.js';
import { readConfig } from './src/config/env.js';

try {
  try {
    process.loadEnvFile(new URL('./.env', import.meta.url));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const config = readConfig();
  const server = createApp(config).listen(config.port, config.host, () => {
    console.info('TrailerHub API listening on port %d', config.port);
    if (!config.token) console.warn('TMDB is unconfigured. Movie endpoints will return HTTP 503.');
  });
  server.on('error', () => {
    console.error('TrailerHub API could not bind to the configured address.');
    process.exitCode = 1;
  });
} catch {
  console.error('TrailerHub API configuration is invalid.');
  process.exitCode = 1;
}
