# JanSahayak AI

JanSahayak AI is a production-ready government benefits assistant for India. It helps citizens discover the schemes they are likely eligible for, simplifies complex documents into plain language, and supports Hindi, Hinglish, and English.

## Problem Statement

People often miss government benefits because the eligibility rules are scattered, written in legal language, or difficult to navigate in low-connectivity environments. JanSahayak AI turns that process into a guided, multilingual experience.

## Solution

The product combines three layers:

1. An eligibility engine that scores schemes against a user profile.
2. A document simplifier that explains welfare or legal text in simple language.
3. Google OAuth authentication with user-scoped history.

## Tech Stack

- Frontend: Next.js App Router, Tailwind CSS, Framer Motion, Lucide Icons
- Backend: FastAPI, Python, Pydantic
- AI layer: Groq-first runtime with Gemma4 fallback and deterministic safety mode
- Data: Local JSON scheme catalog plus live official government feeds
- UX extras: Voice input, text-to-speech, PDF export, local history, dark/light mode

## Features

- AI scheme eligibility scoring with top recommendations
- Human-readable reasons, benefits, and application steps
- Document simplification for PDFs or pasted text
- Hindi, Hinglish, and English outputs
- Google-only login and secure session gating
- Live scheme browser backed by official government feeds and a refresh button
- Same-origin frontend API proxy that is Vercel-ready
- Voice input and spoken output for accessibility
- Exportable eligibility report as PDF
- History scoped to the signed-in user on the device
- Premium startup-style UI with motion and responsive layouts

## Launch Flow

Use the Google sign-in flow, then show:

1. The dashboard returning relevant schemes with scores and reasons.
2. The document simplifier turning welfare/legal text into plain language.
3. The history page showing the saved runs for the signed-in account context.

## Local Setup

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Set `BACKEND_URL` in production to point the frontend proxy at the deployed FastAPI service. In local development the proxy defaults to `http://127.0.0.1:8000`.

Set these frontend environment variables before deployment:

```bash
NEXT_PUBLIC_APP_URL=https://your-frontend-domain
NEXTAUTH_URL=https://your-frontend-domain
BACKEND_URL=https://your-backend-domain
```

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn src.api.main:app --reload --host 0.0.0.0 --port 8000
```

For Vercel, deploy the backend project separately from the `backend` folder. The backend bundle is self-contained, including the scheme catalog under `backend/data/schemes.json`.

### AI Configuration

You can run the full app today without a local model and it will use Groq first, then Gemma4 when configured, then deterministic fallback.

```bash
JANSAHAYAK_GROQ_API_KEY=your_groq_key
JANSAHAYAK_GROQ_MODEL=llama-3.3-70b-versatile
JANSAHAYAK_GROQ_TIMEOUT_SECONDS=25
JANSAHAYAK_GEMMA_ENDPOINT=http://127.0.0.1:11434/api/generate
JANSAHAYAK_GEMMA_MODEL=gemma4
JANSAHAYAK_GEMMA_TIMEOUT_SECONDS=25
# Optional for hosted OpenAI-compatible Gemma endpoints
JANSAHAYAK_GEMMA_API_KEY=your_gemma_key
```

The backend auto-detects provider mode and reports AI readiness in `GET /health` and `GET /` under the `ai` field. The official scheme scraper can be called directly and also feeds official-page context into the AI prompts when available.

## API Endpoints

- `GET /health` - health check
- `POST /analyze-user` - rank schemes for a profile
- `POST /simplify-doc` - simplify pasted text or an uploaded file
- `POST /translate` - translate text into the selected language
- `GET /schemes` - return the current catalog and live official updates
- `GET /official-resources` - return the latest official government feed items
- `POST /scheme-scrape` - scrape an official scheme page by `scheme_id` or URL

## Project Structure

```text
/frontend   Next.js app
/backend    FastAPI app
/ai         Prompt templates and offline reasoning helpers
/data       Government schemes dataset
```

## Impact

JanSahayak AI is designed to feel like a funded startup MVP, not a student prototype. It focuses on accessibility, practical value, and a polished production experience that can stand up in a judge review.

## Notes

- The backend is built to support Gemma integration.
- Scheme data is stored locally in [data/schemes.json](data/schemes.json).
- The backend deployment also carries a copy at [backend/data/schemes.json](backend/data/schemes.json).
- Authentication uses Google OAuth only.

## SEO And Crawl Readiness

- Global metadata, Open Graph, Twitter cards, and JSON-LD schema are configured in the Next.js root layout.
- Route metadata is configured for indexable pages and `noindex` is applied on private user pages.
- XML sitemap is available at `/sitemap.xml`.
- Robots policy is available at `/robots.txt`.
- AI Insights quick-access route is available at `/ai-insights` and linked globally for crawl depth and user discoverability.
- Ensure `NEXT_PUBLIC_APP_URL` points to the production domain so canonical URLs and sitemap host values are correct.