/**
 * ═══════════════════════════════════════════════════════════════════
 * EXPRESS SERVER — APPLICATION ENTRY POINT
 * ═══════════════════════════════════════════════════════════════════
 * Architecture Decision: The server is intentionally minimal — it
 * wires up middleware, mounts route modules, and serves the frontend
 * as static files. All business logic lives in the route handlers,
 * ingestion modules, and RAG chain.
 *
 * The frontend is served from ../frontend as static assets, making
 * this a self-contained single-process deployment (no separate
 * frontend server needed).
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Point d'entrée serveur Express. Monte middleware, routes API,
et sert fichiers frontend statiques. Redirige toutes routes non-API
vers index.html pour frontend single-page.
*/

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import uploadRouter from './routes/upload.js';
import queryRouter from './routes/query.js';
import sourcesRouter from './routes/sources.js';
import { logger } from './utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ── Middleware ────────────────────────────────────────────────────

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve the frontend static files (HTML, CSS, JS)
const frontendPath = path.resolve(__dirname, '../../frontend');
app.use(express.static(frontendPath));

// ── API Routes ───────────────────────────────────────────────────

app.use('/api/upload', uploadRouter);
app.use('/api/query', queryRouter);
app.use('/api/sources', sourcesRouter);

// Health check — useful for verifying all services are connected
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    config: {
      llmModel: config.ollama.llmModel,
      embeddingModel: config.ollama.embeddingModel,
      chromaUrl: config.chroma.url,
      collection: config.chroma.collection,
    },
  });
});

// ── Catch-all: serve frontend for any non-API route ──────────────

app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ── Global Error Handler ─────────────────────────────────────────

app.use((err, _req, res, _next) => {
  logger.error('Unhandled error:', err.message);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// ── Start Server ─────────────────────────────────────────────────

app.listen(config.port, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════════╗');
  console.log('  ║     📚 RAG Research Assistant is running!       ║');
  console.log('  ╠══════════════════════════════════════════════════╣');
  console.log(`  ║  🌐 URL:        http://localhost:${config.port}            ║`);
  console.log(`  ║  🤖 LLM:        ${config.ollama.llmModel.padEnd(30)}║`);
  console.log(`  ║  🔢 Embeddings: ${config.ollama.embeddingModel.padEnd(30)}║`);
  console.log(`  ║  🗄️  ChromaDB:   ${config.chroma.url.padEnd(30)}║`);
  console.log('  ╚══════════════════════════════════════════════════╝');
  console.log('');
  logger.info('Server started successfully');
});
