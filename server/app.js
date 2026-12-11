import cors from 'cors';
import express from 'express';

// staticDir: the Vite build, served from the same origin in production.
export function createApp({ clientOrigin, routers = [], staticDir }) {
  const app = express();
  // Behind Render's proxy: req.ip is the client, not the load balancer.
  app.set('trust proxy', 1);
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));
  routers.forEach((router) => app.use(router));
  // Unknown API paths answer JSON, never the HTML page.
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  if (staticDir) app.use(express.static(staticDir));

  // Express 5 routes rejected async handlers here; answers stay JSON.
  app.use((err, req, res, next) => {
    const status = err.name === 'CastError' ? 400 : err.status ?? 500;
    res.status(status).json({
      error: status === 500 ? 'Internal server error' : err.message,
    });
  });
  return app;
}
