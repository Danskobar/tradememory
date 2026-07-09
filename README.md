# 🧠 TradeMemory — AI Trading Coach That Never Forgets

> The only trading coach that remembers your past predictions, tracks your accuracy,
> and calls you out on your behavioral patterns — getting smarter about YOU the more you talk.

**Built for: QwenCloud Global AI Hackathon 2026 — Track 1: MemoryAgent**

---

## The Problem

Every AI trading assistant forgets you the moment you close the tab. You explain your
portfolio, your risk tolerance, your goals — every single session. And it never learns
whether its advice was actually right or wrong. It's like having a coach who gets
amnesia every night.

## What TradeMemory Does Differently

TradeMemory builds a **persistent, growing behavioral model** of each user:

- 🎯 **Tracks every prediction you make** — when you say "I think BTC is going up," it logs it
- ✅ **Scores your accuracy** — you mark predictions as correct or wrong, building your track record
- ⚠️ **Detects behavioral patterns** — panic-selling signals, FOMO-buying tendencies, overconfidence
- 🧠 **References your history in every response** — "Last month you called BTC bearish and were wrong — what's different now?"
- 📈 **Gets smarter with every conversation** — the longer you use it, the more personalized it becomes

## Architecture

```
React Frontend (Vite)
       ↓
FastAPI Backend
       ↓
┌──────────────────┐
│   Qwen Cloud     │  ← AI reasoning (qwen-plus)
│   (OpenAI compat)│
└──────────────────┘
       ↓
┌──────────────────┐
│  SQLite Memory   │  ← Persistent storage
│  - conversations │
│  - predictions   │
│  - memories      │
│  - risk profiles │
└──────────────────┘
```

## Memory System

The memory engine extracts and persists:

| Memory Type | What It Captures |
|---|---|
| `asset_interest` | Every asset the user mentions |
| `behavior` | Panic-selling, FOMO-buying signals |
| `prediction` | Directional market calls with resolution tracking |
| `risk_profile` | Aggregate behavioral scores, prediction accuracy |

All memories are weighted by importance (1-10) and injected into Qwen's context
window on every request — so the AI always responds with full awareness of the
user's history, without exceeding token limits.

## Key Innovation: Behavioral Memory + Accountability

Most memory agent projects just remember facts ("user likes Bitcoin"). TradeMemory
goes deeper — it builds a **behavioral psychology model**, tracking:

1. How often the user panics vs stays rational
2. Whether they chase tops (FOMO)
3. Their actual prediction track record over time
4. Their most-followed assets

The coach then uses this model to give **personalized, sometimes challenging** advice —
not generic platitudes.

## Quick Start

```bash
# Backend
cd backend
pip install -r requirements.txt
cp .env.example .env
# Add your QWEN_API_KEY to .env
uvicorn main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open **http://localhost:5173**

## Get a Qwen Cloud API Key

1. Go to https://www.qwencloud.com
2. Sign up for free trial
3. Claim your hackathon credits (link on Devpost resources page)
4. Create an API key → add to `backend/.env` as `QWEN_API_KEY`

## Tech Stack

- **AI:** Qwen Cloud (qwen-plus) via OpenAI-compatible API
- **Backend:** Python FastAPI + SQLite
- **Frontend:** React + Vite, premium dark trading terminal UI
- **Memory:** SQLite with weighted importance scoring
- **Deployment:** Vercel (frontend) + Render (backend)

## Author

**Yakubu David** (DanskoBuild) — Computer Engineering student, Nigeria
GitHub: [github.com/Danskobar](https://github.com/Danskobar)
X: [@maxdeg0](https://x.com/maxdeg0)
