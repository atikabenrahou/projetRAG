/**
 * ═══════════════════════════════════════════════════════════════════
 * TEXT CHUNKING MODULE
 * ═══════════════════════════════════════════════════════════════════
 * Architecture Decision: RecursiveCharacterTextSplitter is chosen
 * over simpler fixed-size splitting because it:
 *   1. Tries multiple separators (paragraphs → sentences → words)
 *   2. Preserves semantic boundaries wherever possible
 *   3. Includes configurable overlap for context continuity
 *
 * Each chunk carries metadata (source filename, chunk index) which
 * is critical for the citation system — the LLM references these
 * in its answers, and the API returns them to the frontend.
 *
 * Default: 1000 chars per chunk, 200 char overlap. This keeps
 * each chunk within embedding model limits while maintaining
 * enough context for meaningful retrieval.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Module de découpage. Transforme texte brut en chunks LangChain
avec métadonnées (source, index, total). Utilise RecursiveCharacterTextSplitter.
*/

import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Document } from '@langchain/core/documents';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

/**
 * Split parsed file text into LangChain Document chunks with metadata.
 * @param {{ text: string, metadata: object }} parsedFile — output from parser.js
 * @returns {Document[]} — array of LangChain Document objects
 */
export async function chunkText(parsedFile) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: config.chunking.size,
    chunkOverlap: config.chunking.overlap,
    // Try paragraph breaks first, then sentences, then words
    separators: ['\n\n', '\n', '. ', ', ', ' ', ''],
  });

  const rawChunks = await splitter.splitText(parsedFile.text);

  // Convert raw text chunks into LangChain Document objects with rich metadata
  const documents = rawChunks.map((chunk, index) => {
    return new Document({
      pageContent: chunk,
      metadata: {
        source: parsedFile.metadata.source,
        type: parsedFile.metadata.type,
        chunkIndex: index,
        totalChunks: rawChunks.length,
        // Include page count for PDFs (useful context for citations)
        ...(parsedFile.metadata.pages && { totalPages: parsedFile.metadata.pages }),
      },
    });
  });

  const avgChunkSize = Math.round(parsedFile.text.length / documents.length);
  logger.info(
    `Chunked "${parsedFile.metadata.source}" → ${documents.length} chunks ` +
    `(avg ${avgChunkSize} chars/chunk, overlap: ${config.chunking.overlap})`
  );

  return documents;
}
