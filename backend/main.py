"""
TradeMemory — AI Trading Coach That Never Forgets
Backend: FastAPI + Qwen Cloud + SQLite persistent memory

Track: MemoryAgent — QwenCloud Global AI Hackathon 2026
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
import sqlite3
import json
import os
import re
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="TradeMemory API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Qwen Cloud client (OpenAI-compatible) ─────────────────────────────────────
client = OpenAI(
    api_key=os.getenv("QWEN_API_KEY", ""),
    base_url="https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
)
MODEL = "qwen-plus"

# ── Database setup ────────────────────────────────────────────────────────────

DB_PATH = os.getenv("DB_PATH", "tradememory.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS memories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            type TEXT NOT NULL,
            content TEXT NOT NULL,
            metadata TEXT DEFAULT '{}',
            created_at TEXT DEFAULT (datetime('now')),
            importance INTEGER DEFAULT 5
        );

        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            asset TEXT NOT NULL,
            direction TEXT NOT NULL,
            reasoning TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            resolved_at TEXT,
            outcome TEXT,
            was_correct INTEGER
        );

        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS risk_profile (
            user_id TEXT PRIMARY KEY,
            panic_seller_score INTEGER DEFAULT 0,
            fomo_buyer_score INTEGER DEFAULT 0,
            overconfidence_score INTEGER DEFAULT 0,
            prediction_count INTEGER DEFAULT 0,
            correct_predictions INTEGER DEFAULT 0,
            top_assets TEXT DEFAULT '[]',
            updated_at TEXT DEFAULT (datetime('now'))
        );
    """)
    conn.commit()
    conn.close()

init_db()

# ── Memory helpers ────────────────────────────────────────────────────────────

def get_user_memories(user_id: str, limit: int = 20) -> list:
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM memories WHERE user_id = ? ORDER BY importance DESC, created_at DESC LIMIT ?",
        (user_id, limit)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_user_predictions(user_id: str) -> list:
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
        (user_id,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_risk_profile(user_id: str) -> dict:
    conn = get_db()
    row = conn.execute("SELECT * FROM risk_profile WHERE user_id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else {}

def get_recent_conversation(user_id: str, limit: int = 10) -> list:
    conn = get_db()
    rows = conn.execute(
        "SELECT role, content FROM conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
        (user_id, limit)
    ).fetchall()
    conn.close()
    return [{"role": r["role"], "content": r["content"]} for r in reversed(rows)]

def save_message(user_id: str, role: str, content: str):
    conn = get_db()
    conn.execute(
        "INSERT INTO conversations (user_id, role, content) VALUES (?, ?, ?)",
        (user_id, role, content)
    )
    conn.commit()
    conn.close()

def save_memory(user_id: str, type: str, content: str, metadata: dict = {}, importance: int = 5):
    conn = get_db()
    conn.execute(
        "INSERT INTO memories (user_id, type, content, metadata, importance) VALUES (?, ?, ?, ?, ?)",
        (user_id, type, content, json.dumps(metadata), importance)
    )
    conn.commit()
    conn.close()

def ensure_user(user_id: str):
    conn = get_db()
    conn.execute("INSERT OR IGNORE INTO users (id) VALUES (?)", (user_id,))
    conn.execute("INSERT OR IGNORE INTO risk_profile (user_id) VALUES (?)", (user_id,))
    conn.commit()
    conn.close()

def extract_and_save_memories(user_id: str, message: str, response: str):
    """Extract memorable facts from the conversation and persist them."""
    content_lower = message.lower()

    # Detect asset mentions
    assets = re.findall(r'\b(bitcoin|btc|ethereum|eth|solana|sol|bnb|doge|xrp|aapl|tsla|nvda|spy|gold|oil)\b', content_lower)
    if assets:
        conn = get_db()
        for asset in set(assets):
            conn.execute(
                "INSERT INTO memories (user_id, type, content, importance) VALUES (?, 'asset_interest', ?, 7)",
                (user_id, f"User mentioned interest in {asset.upper()}")
            )
        conn.commit()
        conn.close()

    # Detect prediction patterns
    if any(word in content_lower for word in ["will", "think", "predict", "going to", "expect", "bull", "bear"]):
        for asset in assets:
            direction = "bullish" if any(w in content_lower for w in ["up", "bull", "rise", "moon", "pump", "buy"]) else "bearish"
            conn = get_db()
            conn.execute(
                """INSERT INTO predictions (user_id, asset, direction, reasoning)
                   VALUES (?, ?, ?, ?)""",
                (user_id, asset.upper(), direction, message[:200])
            )
            # Update risk profile prediction count
            conn.execute(
                """UPDATE risk_profile SET prediction_count = prediction_count + 1,
                   updated_at = datetime('now') WHERE user_id = ?""",
                (user_id,)
            )
            conn.commit()
            conn.close()

    # Detect emotional/behavioral signals
    if any(w in content_lower for w in ["panic", "scared", "crash", "sell everything", "get out"]):
        conn = get_db()
        conn.execute(
            "UPDATE risk_profile SET panic_seller_score = panic_seller_score + 1 WHERE user_id = ?",
            (user_id,)
        )
        conn.execute(
            "INSERT INTO memories (user_id, type, content, importance) VALUES (?, 'behavior', 'User showed panic-selling tendency', 8)",
            (user_id,)
        )
        conn.commit()
        conn.close()

    if any(w in content_lower for w in ["fomo", "missing out", "everyone is buying", "should i buy now"]):
        conn = get_db()
        conn.execute(
            "UPDATE risk_profile SET fomo_buyer_score = fomo_buyer_score + 1 WHERE user_id = ?",
            (user_id,)
        )
        conn.commit()
        conn.close()

def build_memory_context(user_id: str) -> str:
    memories = get_user_memories(user_id)
    predictions = get_user_predictions(user_id)
    profile = get_risk_profile(user_id)

    context_parts = []

    if memories:
        mem_text = "\n".join([f"- [{m['type']}] {m['content']}" for m in memories[:10]])
        context_parts.append(f"USER MEMORY:\n{mem_text}")

    if predictions:
        pred_text = "\n".join([
            f"- {p['created_at'][:10]}: Predicted {p['asset']} would go {p['direction']}"
            + (f" → {'✓ CORRECT' if p['was_correct'] else '✗ WRONG'}" if p['was_correct'] is not None else " → unresolved")
            for p in predictions[:5]
        ])
        context_parts.append(f"USER'S PAST PREDICTIONS:\n{pred_text}")

    if profile:
        total = profile.get("prediction_count", 0)
        correct = profile.get("correct_predictions", 0)
        accuracy = f"{(correct/total*100):.0f}%" if total > 0 else "no predictions yet"
        context_parts.append(
            f"USER BEHAVIORAL PROFILE:\n"
            f"- Prediction accuracy: {accuracy} ({correct}/{total})\n"
            f"- Panic-selling tendency: {profile.get('panic_seller_score', 0)} signals\n"
            f"- FOMO-buying tendency: {profile.get('fomo_buyer_score', 0)} signals\n"
            f"- Overconfidence signals: {profile.get('overconfidence_score', 0)}"
        )

    return "\n\n".join(context_parts)

SYSTEM_PROMPT = """You are TradeMemory, an elite AI trading coach with a perfect memory.

You remember everything about this specific user — their past questions, their predictions, their emotional reactions to market events, their behavioral patterns, and whether their past calls were right or wrong.

Your unique value: you don't just give generic trading advice. You give PERSONALIZED coaching based on what you know about this specific user's psychology, track record, and blind spots.

Rules:
1. Reference the user's past predictions and whether they were right or wrong — call them out constructively
2. If you detect FOMO or panic in their message, name it and challenge it
3. Give specific, actionable advice — not generic platitudes
4. Use their behavioral profile to warn them about their personal patterns
5. Be direct, confident, and occasionally challenging — like a great coach, not a yes-man
6. Always end with a question that makes them think deeper

Topics: crypto, stocks, forex, commodities, macro trends, portfolio management, risk management, trading psychology

You have access to their memory context below. Use it actively in your responses."""

# ── API endpoints ─────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    user_id: str
    message: str

class PredictionUpdate(BaseModel):
    prediction_id: int
    was_correct: bool

@app.post("/chat")
async def chat(req: ChatRequest):
    ensure_user(req.user_id)

    memory_context = build_memory_context(req.user_id)
    history = get_recent_conversation(req.user_id, limit=8)

    system = SYSTEM_PROMPT
    if memory_context:
        system += f"\n\n--- MEMORY CONTEXT ---\n{memory_context}"

    messages = [{"role": "system", "content": system}]
    messages.extend(history)
    messages.append({"role": "user", "content": req.message})

    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=messages,
            max_tokens=800,
        )
        reply = response.choices[0].message.content
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Qwen API error: {str(e)}")

    save_message(req.user_id, "user", req.message)
    save_message(req.user_id, "assistant", reply)
    extract_and_save_memories(req.user_id, req.message, reply)

    return {"reply": reply, "model": MODEL}

@app.get("/profile/{user_id}")
async def get_profile(user_id: str):
    ensure_user(user_id)
    profile = get_risk_profile(user_id)
    memories = get_user_memories(user_id, limit=5)
    predictions = get_user_predictions(user_id)
    history_count = get_db().execute(
        "SELECT COUNT(*) as c FROM conversations WHERE user_id = ?", (user_id,)
    ).fetchone()["c"]

    total = profile.get("prediction_count", 0)
    correct = profile.get("correct_predictions", 0)

    return {
        "user_id": user_id,
        "stats": {
            "total_messages": history_count,
            "prediction_count": total,
            "correct_predictions": correct,
            "accuracy_pct": round(correct / total * 100, 1) if total > 0 else 0,
            "panic_seller_score": profile.get("panic_seller_score", 0),
            "fomo_buyer_score": profile.get("fomo_buyer_score", 0),
        },
        "recent_memories": memories,
        "recent_predictions": predictions,
    }

@app.get("/memories/{user_id}")
async def get_memories(user_id: str):
    ensure_user(user_id)
    return {"memories": get_user_memories(user_id)}

@app.get("/predictions/{user_id}")
async def get_predictions(user_id: str):
    ensure_user(user_id)
    return {"predictions": get_user_predictions(user_id)}

@app.patch("/predictions/{prediction_id}")
async def update_prediction(prediction_id: int, update: PredictionUpdate):
    conn = get_db()
    conn.execute(
        """UPDATE predictions SET was_correct = ?, resolved_at = datetime('now')
           WHERE id = ?""",
        (1 if update.was_correct else 0, prediction_id)
    )
    if update.was_correct:
        user = conn.execute("SELECT user_id FROM predictions WHERE id = ?", (prediction_id,)).fetchone()
        if user:
            conn.execute(
                "UPDATE risk_profile SET correct_predictions = correct_predictions + 1 WHERE user_id = ?",
                (user["user_id"],)
            )
    conn.commit()
    conn.close()
    return {"updated": True}

@app.delete("/memories/{user_id}")
async def clear_memories(user_id: str):
    conn = get_db()
    conn.execute("DELETE FROM memories WHERE user_id = ?", (user_id,))
    conn.execute("DELETE FROM conversations WHERE user_id = ?", (user_id,))
    conn.execute("DELETE FROM predictions WHERE user_id = ?", (user_id,))
    conn.execute("DELETE FROM risk_profile WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()
    return {"cleared": True}

@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL, "service": "TradeMemory"}

@app.get("/")
async def root():
    return {"name": "TradeMemory", "track": "MemoryAgent", "hackathon": "QwenCloud Global AI Hackathon 2026"}
