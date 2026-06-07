/**
 * ═══════════════════════════════════════════════════════════════════
 * QUERY ROUTE — POST /api/query
 * ═══════════════════════════════════════════════════════════════════
 * Accepts a question in the request body, runs the full RAG pipeline
 * (retrieve → format → generate), and returns the answer with
 * structured source citations.
 *
 * Architecture Decision: The route is thin — all logic lives in the
 * RAG chain module. This separation means we can swap the chain
 * implementation (e.g., add reranking, switch to streaming) without
 * touching the route layer.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Route POST /api/query. Reçoit question, invoque chaîne RAG,
retourne réponse textuelle et métadonnées des sources utilisées.
*/

import { Router } from 'express';
import { getRAGChain } from '../rag/chain.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { question } = req.body;

    // Validate input
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid question in the request body: { "question": "..." }',
      });
    }

    const trimmedQuestion = question.trim();
    logger.info(`❓ Query: "${trimmedQuestion}"`);

    // Run the RAG chain
    const chain = await getRAGChain();
    const result = await chain.invoke(trimmedQuestion);

    res.json({
      success: true,
      question: trimmedQuestion,
      answer: result.answer,
      sources: result.sources,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Query failed:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to process your question. Please ensure Ollama and ChromaDB are running.',
      details: error.message,
    });
  }
});

export default router;
