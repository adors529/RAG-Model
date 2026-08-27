import Chat from "./components/Chat.jsx";

export default function App() {
  return (
    <div className="app">
      <header>
        <h1>📚 RAG Q&A Bot</h1>
        <p>Ask questions — answers are grounded in the indexed documents.</p>
      </header>
      <Chat />
    </div>
  );
}
