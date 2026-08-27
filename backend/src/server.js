// This is the main server. It exposes one endpoint, POST /api/ask, which:
// 1. Turns the user's question into an embedding (locally, no API call)
// 2. Finds the most similar chunks from data/embeddings.json
// 3. Sends those chunks + the question to Groq (free, fast LLM API)
// 4. Returns the answer along with the sources used

import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "fs";
import { pipeline } from "@huggingface/transformers";
import Groq from "groq-sdk";
import { findTopMatches } from "./utils/cosineSimilarity.js";

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Load the pre-built knowledge base (run `npm run ingest` first!)
let knowledgeBase = [];
try {
  knowledgeBase = JSON.parse(fs.readFileSync("data/embeddings.json", "utf-8"));
  console.log(`Loaded ${knowledgeBase.length} chunks into memory.`);
} catch (err) {
  console.warn("No data/embeddings.json found yet — run `npm run ingest` first.");
}

// Load the same local embedding model used during ingestion.
// IMPORTANT: this must match the model used in ingest.js, or the vectors
// won't be comparable to each other.
console.log("Loading local embedding model (first run downloads it)...");
const extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
console.log("Embedding model ready.");

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", chunksLoaded: knowledgeBase.length });
});

app.post("/api/ask", async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "question is required" });
    }
    if (knowledgeBase.length === 0) {
      return res.status(500).json({ error: "Knowledge base is empty. Run `npm run ingest` first." });
    }

    // 1. Embed the question locally (same model as ingest.js)
    const output = await extractor(question, { pooling: "mean", normalize: true });
    const queryEmbedding = Array.from(output.data);

    // 2. Find the most relevant chunks
    const topMatches = findTopMatches(queryEmbedding, knowledgeBase, 4);

    // 3. Build a prompt that forces the model to only use retrieved context
    const context = topMatches
      .map((m, i) => `[${i + 1}] (source: ${m.source})\n${m.text}`)
      .join("\n\n");

    const systemPrompt = `You are a helpful assistant that answers questions using ONLY the provided context.
If the answer isn't in the context, say "I don't have enough information in the provided documents to answer that."
Always mention which source number(s) you used, like [1] or [2].`;

    const userPrompt = `Context:\n${context}\n\nQuestion: ${question}`;

    // 4. Generate the answer with Groq (free, fast Llama inference)
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      max_tokens: 500,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const answer = completion.choices[0].message.content;

    res.json({
      answer,
      sources: topMatches.map((m) => ({
        source: m.source,
        snippet: m.text.slice(0, 200) + "...",
        score: Number(m.score.toFixed(3)),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong processing your question." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`RAG backend running on http://localhost:${PORT}`);
});