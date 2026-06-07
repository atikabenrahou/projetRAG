/**
 * ═══════════════════════════════════════════════════════════════════
 * EMBEDDING & VECTOR STORE MODULE
 * ═══════════════════════════════════════════════════════════════════
 * Architecture Decision:
 * - OllamaEmbeddings (nomic-embed-text) runs locally, keeping all
 *   data private with zero API cost. nomic-embed-text produces
 *   768-dimensional vectors, good quality for document retrieval.
 * - ChromaDB is used as the persistent vector store. It runs as a
 *   Docker container and supports collection-based organization.
 * - Singleton pattern ensures we reuse the same connection across
 *   the application lifecycle (ingestion + retrieval).
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Module embeddings + stockage vecteurs. Initialise OllamaEmbeddings
et connecte ChromaDB. Fournit embedAndStore(documents).
*/

import { OllamaEmbeddings } from '@langchain/ollama';
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

// ── Singleton Instances ──────────────────────────────────────────

let embeddingsInstance = null;
let vectorStoreInstance = null;

/**
 * Get or create the OllamaEmbeddings instance.
 * Uses nomic-embed-text model running on the local Ollama server.
 */
export function getEmbeddings() {
  if (!embeddingsInstance) {
    embeddingsInstance = new OllamaEmbeddings({
      model: config.ollama.embeddingModel,
      baseUrl: config.ollama.baseUrl,
    });
    logger.info(`Initialized OllamaEmbeddings (model: ${config.ollama.embeddingModel})`);
  }
  return embeddingsInstance;
}

/**
 * Get or create the ChromaDB vector store connection.
 * Connects to the specified collection, creating it if it doesn't exist.
 */
export async function getVectorStore() {
  if (!vectorStoreInstance) {
    vectorStoreInstance = new Chroma(getEmbeddings(), {
      collectionName: config.chroma.collection,
      url: config.chroma.url,
    });
    logger.info(
      `Connected to ChromaDB (url: ${config.chroma.url}, ` +
      `collection: "${config.chroma.collection}")`
    );
  }
  return vectorStoreInstance;
}

/**
 * Embed an array of LangChain Document objects and store them in ChromaDB.
 * Each document's metadata (source, chunkIndex, etc.) is preserved
 * in the vector store for retrieval-time citation.
 *
 * @param {Document[]} documents — chunked documents from chunker.js
 * @returns {number} — count of successfully stored chunks
 */
export async function embedAndStore(documents) {
  const store = await getVectorStore();

  logger.info(`Embedding ${documents.length} chunks with ${config.ollama.embeddingModel}...`);

  // addDocuments handles both embedding generation and storage
  await store.addDocuments(documents);

  logger.info(`✅ Stored ${documents.length} chunks in ChromaDB`);
  return documents.length;
}
