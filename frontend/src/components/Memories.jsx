import { useState, useEffect } from "react";

const TYPE_LABELS = {
  asset_interest: { label: "Asset Interest", color: "blue", icon: "📈" },
  behavior: { label: "Behavior Signal", color: "amber", icon: "⚠️" },
  preference: { label: "Preference", color: "green", icon: "✓" },
  risk: { label: "Risk Flag", color: "red", icon: "🚨" },
  default: { label: "Memory", color: "muted", icon: "🧠" },
};

export default function Memories({ userId, apiUrl }) {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch(`${apiUrl}/memories/${userId}`)
      .then(r => r.json())
      .then(d => { setMemories(d.memories || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const types = ["all", ...new Set(memories.map(m => m.type))];
  const filtered = filter === "all" ? memories : memories.filter(m => m.type === filter);

  return (
    <div className="memories-tab">
      <div className="mem-header">
        <h2>Memory Log</h2>
        <p>
          Everything your AI coach has learned about you. This is what gives TradeMemory
          its personalized edge — a growing, queryable model of your trading psychology.
        </p>
      </div>

      <div className="mem-filters">
        <button className={`mem-filter ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>
          All ({memories.length})
        </button>
        {types.filter(t => t !== "all").map(t => (
          <button key={t} className={`mem-filter ${filter === t ? "active" : ""}`} onClick={() => setFilter(t)}>
            {TYPE_LABELS[t]?.icon || "🧠"} {t} ({memories.filter(m => m.type === t).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">Loading memories...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon">🧠</div>
          <h3>No memories of this type yet</h3>
          <p>The more you chat with your coach, the richer your memory profile becomes.</p>
        </div>
      ) : (
        <div className="mem-list">
          {filtered.map((m, i) => {
            const meta = TYPE_LABELS[m.type] || TYPE_LABELS.default;
            return (
              <div key={i} className={`mem-item border-${meta.color}`}>
                <div className="mem-top">
                  <span className={`mem-type type-${meta.color}`}>{meta.icon} {meta.label}</span>
                  <span className="mem-importance">Importance: {m.importance}/10</span>
                  <span className="mem-date">{m.created_at?.slice(0, 16)}</span>
                </div>
                <p className="mem-content">{m.content}</p>
              </div>
            );
          })}
        </div>
      )}

      <div className="mem-note">
        <h4>🔒 How Memory Works</h4>
        <p>
          TradeMemory uses persistent SQLite storage to maintain your complete interaction
          history across sessions. Unlike standard AI chatbots that forget everything when
          you close the tab, your coach builds a growing behavioral model that makes each
          conversation more personalized than the last.
        </p>
      </div>
    </div>
  );
}
