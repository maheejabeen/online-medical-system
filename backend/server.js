// Online Medical System — Express API (demo data only)
// Start: npm run dev   →   http://localhost:5000/api/health
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { loadDb, saveNow } from './src/db.js';
import { logger, sanitize, notFound, errorHandler } from './src/middleware.js';
import routes from './src/routes.js';

export function createApp() {
  const app = express();
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',');

  // Middleware runs in this order for every request
  app.use(helmet()); // security headers
  app.use(cors({ origin: (origin, done) => done(null, !origin || allowedOrigins.includes(origin)) })); // only our frontend
  app.use(express.json({ limit: '100kb' })); // read JSON bodies
  app.use(logger); // log method, path, status
  app.use(sanitize); // trim + strip HTML tags

  app.use('/api', routes);

  app.use(notFound); // unknown route → 404
  app.use(errorHandler); // any error → safe JSON message
  return app;
}

// Start the server only when this file is run directly (tests import createApp instead)
if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT) || 5000;
  await loadDb();
  const server = createApp().listen(port, () => console.log(`API running on http://localhost:${port}/api`));
  // Save data before stopping (Ctrl + C)
  process.on('SIGINT', async () => {
    await saveNow();
    server.close(() => process.exit(0));
  });
}
