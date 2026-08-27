import { useState } from "react";

export default function Chat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]); // { role, text, sources? }
  const [loading, setLoading] = useState(false);

  async function handleAsk(e) {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || "";
const res = await fetch(`${API_URL}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Request failed");

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${err.message}`, error: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat">
      <div className="messages">
        {messages.length === 0 && (
          <p className="empty">Try: "What is deep learning?"</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role} ${m.error ? "error" : ""}`}>
            <p>{m.text}</p>
            {m.sources && m.sources.length > 0 && (
              <details className="sources">
                <summary>Sources ({m.sources.length})</summary>
                {m.sources.map((s, idx) => (
                  <div key={idx} className="source-item">
                    <strong>[{idx + 1}] {s.source}</strong>{" "}
                    <span className="score">match: {s.score}</span>
                    <p>{s.snippet}</p>
                  </div>
                ))}
              </details>
            )}
          </div>
        ))}
        {loading && <div className="bubble assistant loading">Thinking...</div>}
      </div>

      <form onSubmit={handleAsk} className="input-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about the indexed documents..."
          disabled={loading}
        />
        <button type="submit" disabled={loading}>Ask</button>
      </form>
    </div>
  );
}
