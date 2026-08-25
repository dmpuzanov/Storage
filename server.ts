import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      pvz: 'PVZ.FLOW - ИП Пузанова Т.Ю. (Люблинская 39/2)',
      version: '2.0',
    });
  });

  // Storage info & system status
  app.get('/api/status', (req, res) => {
    res.json({
      status: 'online',
      system: 'PVZ.FLOW Fulfillment Engine',
      database: 'Local Store Sync v2.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    });
  });

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PVZ.FLOW] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('[PVZ.FLOW] Failed to start server:', err);
});
