
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { logger } from '../utils/logger.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

/**
 * Parse an uploaded file into raw text with metadata.
 * @param {string} filePath — absolute path to the uploaded file
 * @returns {{ text: string, metadata: object }}
 */
export async function parseFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const filename = path.basename(filePath);

  logger.info(`Parsing file: ${filename} (type: ${ext})`);

  switch (ext) {
    case '.pdf':
      return await parsePDF(filePath, filename);
    case '.docx':
      return await parseDOCX(filePath, filename);
    case '.txt':
    case '.md':
      return parseTXT(filePath, filename);
    default:
      throw new Error(`Unsupported file type: ${ext}. Supported: .pdf, .docx, .txt, .md`);
  }
}

// ── PDF Parsing ──────────────────────────────────────────────────

async function parsePDF(filePath, filename) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);

  logger.info(`PDF parsed: ${data.numpages} pages, ${data.text.length} characters`);

  return {
    text: data.text,
    metadata: {
      source: filename,
      type: 'pdf',
      pages: data.numpages,
      characters: data.text.length,
    },
  };
}

// ── DOCX Parsing ─────────────────────────────────────────────────

async function parseDOCX(filePath, filename) {
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });

  // Log any conversion warnings (e.g., unsupported features)
  if (result.messages.length > 0) {
    logger.warn(`DOCX conversion warnings for ${filename}:`, result.messages);
  }

  logger.info(`DOCX parsed: ${result.value.length} characters`);

  return {
    text: result.value,
    metadata: {
      source: filename,
      type: 'docx',
      characters: result.value.length,
    },
  };
}

// ── TXT Parsing ──────────────────────────────────────────────────

function parseTXT(filePath, filename) {
  const text = fs.readFileSync(filePath, 'utf-8');

  logger.info(`TXT parsed: ${text.length} characters`);

  return {
    text,
    metadata: {
      source: filename,
      type: 'txt',
      characters: text.length,
    },
  };
}
