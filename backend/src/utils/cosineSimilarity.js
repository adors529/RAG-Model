/**
 * Measures how similar two embedding vectors are (1 = identical meaning,
 * 0 = unrelated). This is how we find which chunks match a question.
 */
export function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Given a query embedding and a list of {text, embedding} chunks,
 * returns the topK most similar chunks, best match first.
 */
export function findTopMatches(queryEmbedding, chunks, topK = 4) {
  const scored = chunks.map((chunk) => ({
    ...chunk,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}
