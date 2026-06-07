/**
 * ═══════════════════════════════════════════════════════════════════
 * SOURCES ROUTE — GET /api/sources
 * ═══════════════════════════════════════════════════════════════════
 * Lists all ingested documents by scanning the local data directory.
 * Returns file metadata (name, size, type, upload timestamp).
 *
 * Architecture Decision: We read from the filesystem rather than
 * querying ChromaDB metadata because:
 *   1. Simpler and faster for listing purposes
 *   2. ChromaDB's metadata query API is oriented toward vector
 *      search, not inventory listing
 *   3. The filesystem is the ground truth for what files exist
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Route GET /api/sources. Liste fichiers ingérés depuis dossier local
et renvoie métadonnées (nom original, taille, type, date upload).
*/

import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const dataDir = config.paths.data;

    // If the data directory doesn't exist yet, no files have been uploaded
    if (!fs.existsSync(dataDir)) {
      return res.json({ success: true, sources: [], count: 0 });
    }

    const supportedExtensions = ['.pdf', '.docx', '.txt'];

    const sources = fs.readdirSync(dataDir)
      .filter((filename) => {
        const ext = path.extname(filename).toLowerCase();
        return supportedExtensions.includes(ext);
      })
      .map((filename) => {
        const filePath = path.join(dataDir, filename);
        const stats = fs.statSync(filePath);
        return {
          filename,
          // Strip the timestamp prefix to recover the original name
          originalName: filename.replace(/^\d+-/, ''),
          size: stats.size,
          sizeFormatted: formatFileSize(stats.size),
          type: path.extname(filename).toLowerCase().replace('.', ''),
          uploadedAt: stats.mtime.toISOString(),
        };
      })
      // Most recently uploaded first
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    logger.info(`📋 Sources listed: ${sources.length} files`);

    res.json({
      success: true,
      sources,
      count: sources.length,
    });
  } catch (error) {
    logger.error('Sources listing failed:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Format bytes into a human-readable file size string.
 */
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default router;
