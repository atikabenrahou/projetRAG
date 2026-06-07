/**
 * CENTRALIZED CONFIGURATION
 */

/*
FR: Fichier de config central. Variables: Ollama, Chroma, chunking,
retriever, chemins locaux, et port serveur. Peut être surchargé via
variables d'environnement (.env).
*/

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  // =========================
  // OLLAMA CONFIG
  // =========================
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
    llmModel: process.env.LLM_MODEL || 'llama3.2',
    embeddingModel: process.env.EMBEDDING_MODEL || 'nomic-embed-text',
  },

  // =========================
  // CHROMA DB CONFIG
  // =========================
  chroma: {
    url: process.env.CHROMA_URL || 'http://127.0.0.1:8000',
    collection: process.env.CHROMA_COLLECTION || 'research_assistant',
  },

  // =========================
  // CHUNKING SETTINGS
  // =========================
  chunking: {
    size: parseInt(process.env.CHUNK_SIZE) || 1000,
    overlap: parseInt(process.env.CHUNK_OVERLAP) || 200,
  },

  // =========================
  // RETRIEVER SETTINGS
  // =========================
  retriever: {
    k: parseInt(process.env.RETRIEVER_K) || 4,
  },

  // =========================
  // PATHS
  // =========================
  paths: {
    data: path.resolve(__dirname, '../../data'),
    vectorstore: path.resolve(__dirname, '../../vectorstore'),
  },

  // =========================
  // SERVER PORT
  // =========================
  port: parseInt(process.env.PORT) || 3000,
};