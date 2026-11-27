import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import carparkAvailableHandler from './api/carparkavailable.ts';
import carparkRatesHandler from './api/carparkrates.ts';
import directionsHandler from './api/directions.ts';
import geospatialHandler from './api/geospatial.ts';
import healthHandler from './api/health.ts';
import trafficIncidentsHandler from './api/trafficincidents.ts';
import trainAlertsHandler from './api/trainalerts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    healthHandler(req, res);
  });

  app.get('/api/carparkavailable', async (req, res) => {
    await carparkAvailableHandler(req, res);
  });

  app.get('/api/carparkrates', async (req, res) => {
    await carparkRatesHandler(req, res);
  });

  app.get('/api/directions', async (req, res) => {
    await directionsHandler(req, res);
  });

  app.get('/api/trafficincidents', async (req, res) => {
    await trafficIncidentsHandler(req, res);
  });

  app.get('/api/trainalerts', async (req, res) => {
    await trainAlertsHandler(req, res);
  });

  app.get('/api/geospatial', async (req, res) => {
    await geospatialHandler(req, res);
  });

  app.get('/api/carparks', async (req, res) => {
    await carparkAvailableHandler(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ParkSG server listening on http://localhost:${PORT}`);
  });
}

startServer();
