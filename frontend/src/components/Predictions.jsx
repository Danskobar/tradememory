import { useState, useEffect } from "react";

export default function Predictions({ userId, apiUrl, onUpdate }) {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await fetch(`${apiUrl}/predictions/${userId}`);
      const data = await res.json();
      setPredictions(data.predictions || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resolve = async (id, wasCorrect) => {
    await fetch(`${apiUrl}/predictions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prediction_id: id, was_correct: wasCorrect }),
    });
    load();
    onUpdate?.();
  };

  const resolved = predictions.filter(p => p.was_correct !== null);
  const unresolved = predictions.filter(p => p.was_correct === null);
  const correct = resolved.filter(p => p.was_correct === 1).length;
  const accuracy = resolved.length > 0 ? Math.round(correct / resolved.length * 100) : 0;

  return (
    <div className="predictions-tab">
      <div className="pred-header">
        <h2>Prediction Tracker</h2>
        <p>Every market call you make is logged and scored. Your coach uses this to hold you accountable.</p>
      </div>

      {predictions.length > 0 && (
        <div className="pred-stats">
          <div className="pred-stat">
            <span>{predictions.length}</span><label>Total Calls</label>
          </div>
          <div className="pred-stat accent">
            <span>{accuracy}%</span><label>Accuracy</label>
          </div>
          <div className="pred-stat">
            <span>{correct}/{resolved.length}</span><label>Correct/Resolved</label>
          </div>
          <div className="pred-stat">
            <span>{unresolved.length}</span><label>Open Calls</label>
          </div>
        </div>
      )}

      {unresolved.length > 0 && (
        <div className="pred-section">
          <h3>⏳ Open Predictions — Mark the Outcome</h3>
          {unresolved.map(p => (
            <div key={p.id} className="pred-card open">
              <div className="pred-top">
                <span className={`pred-direction ${p.direction}`}>{p.direction === "bullish" ? "📈 BULLISH" : "📉 BEARISH"}</span>
                <span className="pred-asset">{p.asset}</span>
                <span className="pred-date">{p.created_at?.slice(0, 10)}</span>
              </div>
              {p.reasoning && <p className="pred-reasoning">"{p.reasoning.slice(0, 120)}..."</p>}
              <div className="pred-actions">
                <button className="btn-correct" onClick={() => resolve(p.id, true)}>✓ I was right</button>
                <button className="btn-wrong" onClick={() => resolve(p.id, false)}>✗ I was wrong</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {resolved.length > 0 && (
        <div className="pred-section">
          <h3>📋 Resolved Predictions</h3>
          {resolved.map(p => (
            <div key={p.id} className={`pred-card ${p.was_correct ? "correct" : "wrong"}`}>
              <div className="pred-top">
                <span className={`pred-direction ${p.direction}`}>{p.direction === "bullish" ? "📈 BULLISH" : "📉 BEARISH"}</span>
                <span className="pred-asset">{p.asset}</span>
                <span className={`pred-outcome ${p.was_correct ? "green" : "red"}`}>
                  {p.was_correct ? "✓ CORRECT" : "✗ WRONG"}
                </span>
                <span className="pred-date">{p.created_at?.slice(0, 10)}</span>
              </div>
              {p.reasoning && <p className="pred-reasoning">"{p.reasoning.slice(0, 120)}..."</p>}
            </div>
          ))}
        </div>
      )}

      {predictions.length === 0 && !loading && (
        <div className="empty-state">
          <p>No predictions tracked yet.</p>
          <p>Go to Chat and tell your coach what you think will happen — it automatically tracks your calls.</p>
        </div>
      )}
    </div>
  );
}
