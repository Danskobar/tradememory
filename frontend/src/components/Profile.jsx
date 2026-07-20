import { useEffect, useState } from "react";

export default function Profile({ userId, apiUrl, profile, onRefresh }) {
  const [clearing, setClearing] = useState(false);

  const clearMemory = async () => {
    if (!confirm("Reset all your memory? This cannot be undone.")) return;
    setClearing(true);
    await fetch(`${apiUrl}/memories/${userId}`, { method: "DELETE" });
    onRefresh?.();
    setClearing(false);
  };

  if (!profile) {
    return (
      <div className="empty-state-card">
        <div className="empty-icon">👤</div>
        <h3>No profile data yet</h3>
        <p>Start chatting to build one.</p>
      </div>
    );
  }

  const { stats } = profile;
  const panicLevel = Math.min(100, stats.panic_seller_score * 20);
  const fomoLevel = Math.min(100, stats.fomo_buyer_score * 20);
  const accuracy = stats.accuracy_pct;

  const getBehaviorTag = () => {
    if (panicLevel > 60) return { label: "Panic Seller", color: "red" };
    if (fomoLevel > 60) return { label: "FOMO Buyer", color: "amber" };
    if (accuracy > 70) return { label: "Sharp Trader", color: "green" };
    if (accuracy > 50) return { label: "Developing", color: "blue" };
    return { label: "Learning", color: "muted" };
  };

  const tag = getBehaviorTag();

  return (
    <div className="profile">
      <div className="profile-hero">
        <div className="profile-avatar">👤</div>
        <div>
          <h2>Your Trading Profile</h2>
          <span className={`behavior-tag tag-${tag.color}`}>{tag.label}</span>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_messages}</div>
          <div className="stat-label">Total Messages</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.prediction_count}</div>
          <div className="stat-label">Predictions Made</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-value">{accuracy}%</div>
          <div className="stat-label">Prediction Accuracy</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.correct_predictions}</div>
          <div className="stat-label">Correct Calls</div>
        </div>
      </div>

      <div className="behavior-section">
        <h3>Behavioral Analysis</h3>
        <p className="behavior-intro">
          Your coach has detected these patterns across your conversations.
          Awareness is the first step to better trading discipline.
        </p>

        <div className="behavior-card">
          <div className="behavior-header">
            <span>😱 Panic-Selling Tendency</span>
            <span className="behavior-score" style={{ color: panicLevel > 50 ? "var(--red)" : "var(--green)" }}>
              {panicLevel > 60 ? "HIGH" : panicLevel > 30 ? "MODERATE" : "LOW"}
            </span>
          </div>
          <div className="behavior-bar">
            <div className="behavior-fill red-fill" style={{ width: `${panicLevel}%` }} />
          </div>
          <p className="behavior-note">
            {panicLevel > 60
              ? "⚠️ You've shown strong panic signals. When markets dip, you tend to catastrophize. Your coach will challenge this."
              : panicLevel > 30
              ? "You've shown some panic tendencies. Stay aware during volatile periods."
              : "✅ Good emotional control detected. Keep it up."}
          </p>
        </div>

        <div className="behavior-card">
          <div className="behavior-header">
            <span>🚀 FOMO-Buying Tendency</span>
            <span className="behavior-score" style={{ color: fomoLevel > 50 ? "var(--amber)" : "var(--green)" }}>
              {fomoLevel > 60 ? "HIGH" : fomoLevel > 30 ? "MODERATE" : "LOW"}
            </span>
          </div>
          <div className="behavior-bar">
            <div className="behavior-fill amber-fill" style={{ width: `${fomoLevel}%` }} />
          </div>
          <p className="behavior-note">
            {fomoLevel > 60
              ? "⚠️ You tend to ask 'should I buy?' after assets have already run up. Classic FOMO pattern."
              : fomoLevel > 30
              ? "Some FOMO signals detected. Watch for chase-buying behavior."
              : "✅ No significant FOMO patterns detected so far."}
          </p>
        </div>
      </div>

      {profile.recent_memories?.length > 0 && (
        <div className="memories-preview">
          <h3>Recent Memory Snapshots</h3>
          {profile.recent_memories.slice(0, 4).map((m, i) => (
            <div key={i} className="memory-item">
              <span className="memory-type">{m.type}</span>
              <span>{m.content}</span>
              <span className="memory-date">{m.created_at?.slice(0, 10)}</span>
            </div>
          ))}
        </div>
      )}

      <button className="btn-danger" onClick={clearMemory} disabled={clearing}>
        {clearing ? "Clearing..." : "🗑️ Reset All Memory"}
      </button>
    </div>
  );
}
