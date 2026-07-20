import { useState, useEffect } from "react";
import Chat from "./components/Chat";
import Profile from "./components/Profile";
import Predictions from "./components/Predictions";
import Memories from "./components/Memories";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const DEFAULT_USER = "user_" + Math.random().toString(36).slice(2, 10);

const TABS = [
  { id: "chat", label: "Chat", icon: "💬" },
  { id: "profile", label: "Profile", icon: "👤" },
  { id: "predictions", label: "Predictions", icon: "🎯" },
  { id: "memories", label: "Memory Log", icon: "🧠" },
];

export default function App() {
  const [userId] = useState(() => localStorage.getItem("tm_user_id") || (() => {
    const id = DEFAULT_USER;
    localStorage.setItem("tm_user_id", id);
    return id;
  })());
  const [tab, setTab] = useState("chat");
  const [profile, setProfile] = useState(null);
  const [online, setOnline] = useState(false);

  const loadProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/profile/${userId}`);
      if (res.ok) { setProfile(await res.json()); setOnline(true); }
    } catch {
      setOnline(false);
    }
  };

  useEffect(() => {
    loadProfile();
    fetch(`${API_URL}/health`).then((r) => setOnline(r.ok)).catch(() => setOnline(false));
  }, []);

  return (
    <div className="app">
      <div className="bg-blob bg-blob-1" />
      <div className="bg-blob bg-blob-2" />

      <header className="header">
        <div className="header-left">
          <span className="logo-icon">🧠</span>
          <div>
            <h1 className="logo-text">
              Trade<span className="logo-accent">Memory</span>
            </h1>
            <span className="logo-sub">AI Trading Coach with Persistent Memory</span>
          </div>
        </div>
        <div className="header-right">
          <div className={`status-pill ${online ? "status-online" : "status-offline"}`}>
            <span className="status-dot" />
            {online ? "online" : "offline"}
          </div>
          <div className="user-badge">{userId.slice(0, 14)}</div>
        </div>
      </header>

      <div className="info-banner">
        QwenCloud Global AI Hackathon 2026 · MemoryAgent Track · api {API_URL}
      </div>

      <nav className="pill-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`pill-tab ${tab === t.id ? "active" : ""}`}
            onClick={() => { setTab(t.id); loadProfile(); }}
          >
            <span className="pill-icon">{t.icon}</span> {t.label}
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
        <p>Built for QwenCloud Global AI Hackathon 2026 · MemoryAgent Track</p>
      </footer>
    </div>
  );
}
