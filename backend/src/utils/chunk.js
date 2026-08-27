/**
 * Splits a long text into overlapping chunks so the embedding model
 * can handle them, and so retrieval can find specific, relevant pieces.
 *
 * @param {string} text - full article text
 * @param {number} chunkSize - approx characters per chunk
 * @param {number} overlap - characters shared between consecutive chunks
 * @returns {string[]} array of text chunks
 */
export function chunkText(text, chunkSize = 800, overlap = 150) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push(cleaned.slice(start, end));
    start += chunkSize - overlap;
  }

  return chunks.filter((c) => c.trim().length > 30); // drop tiny fragments
}
