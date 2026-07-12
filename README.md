# LabForge

Turns rough lab notes + your own screenshots into a submission-ready lab report (VIT house style), with a live A4 preview and DOCX/PDF export. Single-use, no login, nothing is persisted — refreshing clears the form.

## Run locally

```
npm install
npm run dev
```

Set `GROQ_API_KEY` (get a free key at console.groq.com) as an env var for the `/api/ai` function — locally via `vercel dev`, or on Vercel under Project Settings → Environment Variables.

## Stack

Vite + React + Tailwind, Groq (`llama-3.3-70b-versatile`) via a serverless proxy at `api/ai.js`, `docx` for Word export, browser print-to-PDF for vector PDF export.
