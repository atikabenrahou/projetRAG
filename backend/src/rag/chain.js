/**
 * ═══════════════════════════════════════════════════════════════════
 * RAG CHAIN — LCEL COMPOSITION
 * ═══════════════════════════════════════════════════════════════════
 * Architecture Decision: We use a HYBRID approach combining LCEL
 * (LangChain Expression Language) for the generation step with a
 * manual orchestration wrapper for the full pipeline.
 *
 * Why not a pure LCEL pipe for everything?
 *   A pure RunnableSequence pipe (retriever → format → prompt → LLM)
 *   loses access to the intermediate retrieved documents. We NEED
 *   those documents to return structured citation data in the API
 *   response. So we:
 *     1. Manually call the retriever (capture docs for citations)
 *     2. Format docs with citation headers
 *     3. Use LCEL for prompt → LLM → parser (the generation step)
 *     4. Return both the answer AND source metadata
 *
 * This gives us the best of both worlds: LCEL composability for
 * generation, and full control over the data flow for citations.
 *
 * LLM Config: temperature=0.1 for factual, deterministic responses.
 * Higher temperatures would introduce creativity/hallucination,
 * which is undesirable in a citation-heavy research assistant.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Construction de la chaîne RAG. Récupère documents via retriever,
formate contexte avec citations, puis génère réponse via ChatOllama.
Retourne réponse + métadonnées des sources pour frontend.
*/

import { ChatOllama } from '@langchain/ollama';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { config } from '../config.js';
import { RAG_PROMPT } from './prompts.js';
import { getRetriever, formatDocsWithCitations } from './retriever.js';
import { logger } from '../utils/logger.js';

// Cached chain instance
let ragChain = null;

/**
 * Build and return the RAG chain.
 * The chain exposes an invoke(question) method that returns:
 *   { answer: string, sources: Array<{ source, chunkIndex, content }> }
 */
export async function getRAGChain() {
  if (ragChain) return ragChain;

  const retriever = await getRetriever();

  // Initialize local LLM via Ollama
  const llm = new ChatOllama({
    model: config.ollama.llmModel,
    baseUrl: config.ollama.baseUrl,
    temperature: 0.1, // Low temp = factual, citation-heavy responses
  });

  logger.info(`ChatOllama initialized (model: ${config.ollama.llmModel}, temp: 0.1)`);

  // LCEL generation chain: prompt → LLM → string output
  const generationChain = RunnableSequence.from([
    RAG_PROMPT,
    llm,
    new StringOutputParser(),
  ]);

  // Full RAG chain with citation capture
  ragChain = {
    invoke: async (question) => {
      logger.info(`RAG query: "${question}"`);
      const startTime = Date.now();

      // ── Step 1: Retrieve relevant chunks from ChromaDB ──
      const retrievedDocs = await retriever.invoke(question);
      logger.info(`Retrieved ${retrievedDocs.length} chunks (${Date.now() - startTime}ms)`);

      // Handle case where no documents are found
      if (retrievedDocs.length === 0) {
        return {
          answer: 'No relevant documents found. Please upload some materials first.',
          sources: [],
        };
      }

      // ── Step 2: Format documents with citation headers ──
      const context = formatDocsWithCitations(retrievedDocs);

      // ── Step 3: Generate answer using LCEL chain ──
      const answer = await generationChain.invoke({
        context,
        question,
      });

      const elapsed = Date.now() - startTime;
      logger.info(`Answer generated (${answer.length} chars, ${elapsed}ms total)`);

      // ── Step 4: Build structured source metadata ──
      const sources = retrievedDocs.map((doc) => ({
        source: doc.metadata.source || 'Unknown',
        chunkIndex: doc.metadata.chunkIndex ?? 0,
        totalChunks: doc.metadata.totalChunks ?? 0,
        type: doc.metadata.type || 'unknown',
        // Include a preview of the chunk content (first 300 chars)
        preview: doc.pageContent.substring(0, 300) + (doc.pageContent.length > 300 ? '...' : ''),
      }));

      return { answer, sources };
    },
  };

  return ragChain;
}
