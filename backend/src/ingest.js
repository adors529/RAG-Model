// This script runs ONCE (before you start the server) to build your knowledge base:
// 1. Chunk each document into small pieces
// 2. Generate embeddings locally using Transformers.js
// 3. Save everything to data/embeddings.json

import "dotenv/config";
import fs from "fs";
import { pipeline } from "@huggingface/transformers";
import { chunkText } from "./utils/chunk.js";

const DOCUMENTS = [
  {
    source: "RAG Basics",
    text: `
Retrieval-Augmented Generation, commonly called RAG, is a technique that combines
information retrieval with a large language model. Instead of asking an LLM to
answer a question only from its training knowledge, a RAG system first searches
a knowledge base for relevant information and then provides that information
to the language model as context.

A typical RAG system has several steps. Documents are divided into smaller
chunks. Each chunk is converted into a numerical vector called an embedding.
When a user asks a question, the question is also converted into an embedding.
The system compares the question embedding with document embeddings using
similarity measures such as cosine similarity. The most relevant chunks are
then sent to the language model to generate the final answer.
`,
  },
  {
    source: "Embeddings",
    text: `
Embeddings are numerical representations of text. Text with similar meanings
should have similar vector representations. For example, the sentences
"What is artificial intelligence?" and "Explain AI" should have relatively
similar embeddings.

Embeddings allow a computer to perform semantic search. Instead of searching
only for exact keywords, the system can find documents that have a similar
meaning to the user's question.
`,
  },
  {
    source: "Vector Search",
    text: `
Vector search compares the embedding of a user's question with the embeddings
of stored documents. Cosine similarity is commonly used for this comparison.
A higher cosine similarity generally means that two pieces of text are more
semantically similar.

After calculating similarity scores, the system can select the top few chunks
and provide them as context to the language model.
`,
  },
];

async function main() {
  console.log("Loading local embedding model...");

  const extractor = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2"
  );

  console.log("Embedding model loaded.");

  const allChunks = []; // { text, source, embedding }

  for (const document of DOCUMENTS) {
    const pieces = chunkText(document.text, 800, 150);
    console.log(`  "${document.source}" -> ${pieces.length} chunks`);
    pieces.forEach((text) => {
      allChunks.push({ text, source: document.source });
    });
  }

  console.log(`\nGenerating embeddings for ${allChunks.length} chunks...`);

  for (let i = 0; i < allChunks.length; i++) {
    const output = await extractor(allChunks[i].text, {
      pooling: "mean",
      normalize: true,
    });
    allChunks[i].embedding = Array.from(output.data);
    console.log(`  embedded ${i + 1}/${allChunks.length}`);
  }

  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync("data/embeddings.json", JSON.stringify(allChunks, null, 2));

  console.log(`\nDone! Saved ${allChunks.length} chunks to data/embeddings.json`);
}

main().catch((err) => {
  console.error("\nIngestion failed:", err);
});