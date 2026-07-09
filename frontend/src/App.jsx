import { useState, useEffect } from "react";
import Chat from "./components/Chat";
import Profile from "./components/Profile";
import Predictions from "./components/Predictions";
import Memories from "./components/Memories";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const DEFAULT_USER = "user_" + Math.random().toString(36).slice(2, 10);

export default function App() {
  const [userId] = useState(() => localStorage.getItem("tm_user_id") || (() => {
    const id = DEFAULT_USER;
    localStorage.setItem("tm_user_id", id);
    return id;
  })());
  const [tab, setTab] = useState("chat");
  const [profile, setProfile] = useState(null);

  const loadProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/profile/${userId}`);
      if (res.ok) setProfile(await res.json());
    } catch {}
  };

  useEffect(() => { loadProfile(); }, []);

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <span className="logo-icon">🧠</span>
          <div>
            <h1 className="logo-text">TradeMemory</h1>
            <span className="logo-sub">AI Trading Coach That Never Forgets</span>
          </div>
        </div>
        <div className="header-right">
          {profile && (
            <div className="header-stats">
              <div className="hstat">
                <span>{profile.stats.prediction_count}</span>
                <label>Predictions</label>
              </div>
              <div className="hstat">
                <span>{profile.stats.accuracy_pct}%</span>
                <label>Accuracy</label>
              </div>
              <div className="hstat">
                <span>{profile.stats.total_messages}</span>
                <label>Messages</label>
              </div>
            </div>
          )}
          <div className="user-badge">
            <span className="online-dot" />
            {userId.slice(0, 12)}
          </div>
        </div>
      </header>

      <div className="hackathon-banner">
        🏆 QwenCloud Global AI Hackathon 2026 · MemoryAgent Track · Powered by Qwen
      </div>

      <nav className="tabs">
        {[
          { id: "chat", label: "💬 Coach Chat" },
          { id: "profile", label: "📊 My Profile" },
          { id: "predictions", label: "🎯 Predictions" },
          { id: "memories", label: "🧠 Memory Log" },
        ].map(t => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => { setTab(t.id); loadProfile(); }}>
            {t.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {tab === "chat" && <Chat userId={userId} apiUrl={API_URL} onMessage={loadProfile} />}
        {tab === "profile" && <Profile userId={userId} apiUrl={API_URL} profile={profile} onRefresh={loadProfile} />}
        {tab === "predictions" && <Predictions userId={userId} apiUrl={API_URL} onUpdate={loadProfile} />}
        {tab === "memories" && <Memories userId={userId} apiUrl={API_URL} />}
      </main>

      <footer className="footer">
        <p>TradeMemory — Built with Qwen Cloud · QwenCloud Global AI Hackathon 2026 · MemoryAgent Track</p>
      </footer>
    </div>
  );
}
