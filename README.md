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
- AI layer: Gemma-ready prompt templates with a deterministic reasoning engine
- Data: Local JSON scheme catalog
- UX extras: Voice input, text-to-speech, PDF export, local history, dark/light mode

## Features

- AI scheme eligibility scoring with top recommendations
- Human-readable reasons, benefits, and application steps
- Document simplification for PDFs or pasted text
- Hindi, Hinglish, and English outputs
- Google-only login and secure session gating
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

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn src.api.main:app --reload --host 0.0.0.0 --port 8000
```

## API Endpoints

- `GET /health` - health check
- `POST /analyze-user` - rank schemes for a profile
- `POST /simplify-doc` - simplify pasted text or an uploaded file
- `POST /translate` - translate text into the selected language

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
- Authentication uses Google OAuth only.