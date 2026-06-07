/**
 * ═══════════════════════════════════════════════════════════════════
 * VECTOR STORE RETRIEVER
 * ═══════════════════════════════════════════════════════════════════
 * Architecture Decision:
 * - Uses ChromaDB's built-in similarity search via LangChain's
 *   asRetriever() interface, which returns the top-k most
 *   semantically similar chunks for a given query.
 * - k=4 by default: enough context for comprehensive answers
 *   without overwhelming the LLM's context window.
 * - formatDocsWithCitations() is a custom formatter that prepends
 *   source metadata to each chunk, making it easy for the LLM
 *   to reference sources in its citations.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Interface entre LangChain et ChromaDB. Crée retriever top-k
et formate documents récupérés avec en-têtes de citation.
*/

import { getVectorStore } from '../ingestion/embedder.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

/**
 * Create a LangChain retriever from the ChromaDB vector store.
 * @returns {VectorStoreRetriever}
 */
export async function getRetriever() {
  const store = await getVectorStore();

  const retriever = store.asRetriever({
    k: config.retriever.k,
  });

  logger.info(`Retriever ready (k=${config.retriever.k})`);
  return retriever;
}

/**
 * Format retrieved documents into a context string with citation headers.
 * Each chunk is prefixed with [Source: filename, Chunk #N] so the LLM
 * can easily reference them in its response.
 *
 * @param {Document[]} docs — documents returned by the retriever
 * @returns {string} — formatted context string
 */
export function formatDocsWithCitations(docs) {
  return docs
    .map((doc, i) => {
      const source = doc.metadata.source || 'Unknown';
      const chunkIndex = doc.metadata.chunkIndex ?? i;
      return `[Source: ${source}, Chunk #${chunkIndex}]\n${doc.pageContent}`;
    })
    .join('\n\n───\n\n');
}
