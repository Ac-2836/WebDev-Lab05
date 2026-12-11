import cors from 'cors';
import express from 'express';

export function createApp({ clientOrigin, routers = [] }) {
  const app = express();
  // Behind Render's proxy: req.ip is the client, not the load balancer.
  app.set('trust proxy', 1);
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());
  routers.forEach((router) => app.use(router));

  // Express 5 routes rejected async handlers here; answers stay JSON.
  app.use((err, req, res, next) => {
    const status = err.name === 'CastError' ? 400 : err.status ?? 500;
    res.status(status).json({
      error: status === 500 ? 'Internal server error' : err.message,
    });
  });
  return app;
}
