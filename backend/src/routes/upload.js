/**
 * ═══════════════════════════════════════════════════════════════════
 * UPLOAD ROUTE — POST /api/upload
 * ═══════════════════════════════════════════════════════════════════
 * Handles file uploads via multipart/form-data.
 * Pipeline: receive file → save to disk → parse → chunk → embed → store
 *
 * Architecture Decision: multer handles multipart parsing and disk
 * storage. Files are saved with a timestamp prefix to avoid name
 * collisions. The full ingestion pipeline runs synchronously within
 * the request — for large files, this could be moved to a job queue
 * in production, but for a local research tool, synchronous is fine.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Route POST /api/upload. Reçoit fichier multipart, le sauvegarde,
parse, chunk, embed et stocke vecteurs. Operation synchrone ici.
*/

import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { config } from '../config.js';
import { parseFile } from '../ingestion/parser.js';
import { chunkText } from '../ingestion/chunker.js';
import { embedAndStore } from '../ingestion/embedder.js';
import { logger } from '../utils/logger.js';

const router = Router();

// Ensure the data directory exists on startup
if (!fs.existsSync(config.paths.data)) {
  fs.mkdirSync(config.paths.data, { recursive: true });
  logger.info(`Created data directory: ${config.paths.data}`);
}

// ── Multer Configuration ─────────────────────────────────────────

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.paths.data),
  filename: (_req, file, cb) => {
    // Timestamp prefix prevents name collisions while keeping the original name readable
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.pdf', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${ext}. Allowed: ${allowedExtensions.join(', ')}`));
    }
  },
});

// ── Route Handler ────────────────────────────────────────────────

router.post('/', uploadMiddleware.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded. Send a file with field name "file".' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const fileSizeKB = (req.file.size / 1024).toFixed(1);

    logger.info(`📤 Upload received: ${originalName} (${fileSizeKB} KB)`);

    // Step 1: Parse the file into raw text + metadata
    const parsed = await parseFile(filePath);

    // Step 2: Chunk the text into semantically coherent pieces
    const chunks = await chunkText(parsed);

    // Step 3: Embed chunks and store in ChromaDB
    const storedCount = await embedAndStore(chunks);

    logger.info(`✅ Ingestion complete: ${originalName} → ${storedCount} chunks`);

    res.json({
      success: true,
      filename: originalName,
      storedAs: req.file.filename,
      fileType: parsed.metadata.type,
      fileSize: `${fileSizeKB} KB`,
      characters: parsed.metadata.characters,
      chunksCreated: storedCount,
      ...(parsed.metadata.pages && { pages: parsed.metadata.pages }),
    });
  } catch (error) {
    logger.error('Upload failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ── Multer Error Handler ─────────────────────────────────────────

router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, error: 'File too large. Maximum size is 50 MB.' });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
  if (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
