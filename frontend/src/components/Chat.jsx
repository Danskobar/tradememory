import { useState, useRef, useEffect } from "react";

const STARTER_QUESTIONS = [
  "What's your read on Bitcoin right now?",
  "Should I be worried about the macro environment?",
  "I think ETH is going to 10k this year",
  "I'm feeling FOMO on Nvidia — should I buy?",
  "Review my trading psychology based on what you know about me",
  "What have I been consistently wrong about?",
];

export default function Chat({ userId, apiUrl, onMessage }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    setStarted(true);

    const newMsgs = [...messages, { role: "user", content: msg }];
    setMessages(newMsgs);
    setLoading(true);

    try {
      const res = await fetch(`${apiUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: msg }),
      });
      const data = await res.json();
      setMessages([...newMsgs, { role: "assistant", content: data.reply }]);
      onMessage?.();
    } catch {
      setMessages([...newMsgs, { role: "assistant", content: "Connection error. Is the backend running?" }]);
    }
    setLoading(false);
  };

  if (!started) {
    return (
      <div className="hero">
        <div className="hero-badge">🟢 PERSISTENT MEMORY · QWEN CLOUD</div>
        <h2 className="hero-title">
          The trading coach that <span className="hero-gradient">remembers you.</span>
        </h2>
        <p className="hero-subtitle">
          Chat, get called out on your patterns, log predictions, and watch your
          behavioral profile evolve over time.
        </p>

        <div className="hero-card">
          <div className="coach-avatar">🧠</div>
          <h3>Your AI Trading Coach</h3>
          <p>
            I remember everything — your past predictions, behavioral patterns, wins
            and losses. I get smarter about <em>you</em> the more we talk.
          </p>

          <div className="feature-pills">
            <span className="feature-pill">🎯 Tracks accuracy</span>
            <span className="feature-pill">⚠️ Calls out FOMO</span>
            <span className="feature-pill">📈 Personal coaching</span>
            <span className="feature-pill">🧠 Persistent memory</span>
          </div>

          <p className="try-asking-label">TRY ASKING</p>
          <div className="starters-grid">
            {STARTER_QUESTIONS.map((q, i) => (
              <button key={i} className="starter-btn" onClick={() => send(q)}>{q}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat">
      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.role === "assistant" && <div className="msg-avatar">🧠</div>}
            <div className="bubble">
              {m.content.split("\n").map((line, j) => <p key={j}>{line}</p>)}
            </div>
            {m.role === "user" && <div className="msg-avatar user-av">👤</div>}
          </div>
        ))}
        {loading && (
          <div className="msg assistant">
            <div className="msg-avatar">🧠</div>
            <div className="bubble typing"><span/><span/><span/></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="quick-replies">
        {STARTER_QUESTIONS.slice(0, 3).map((q, i) => (
          <button key={i} className="quick-btn" onClick={() => send(q)}>{q}</button>
        ))}
      </div>

      <div className="input-row">
        <input
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask your trading coach..."
          disabled={loading}
        />
        <button className="send-btn" onClick={() => send()} disabled={loading || !input.trim()}>➤</button>
      </div>
    </div>
  );
}
