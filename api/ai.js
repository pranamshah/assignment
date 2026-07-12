// Server-side Groq proxy — keeps the API key out of the browser bundle.
// Uses GROQ_API_KEY env var (Vercel → Settings → Environment Variables).
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { model, messages, jsonMode, maxTokens } = req.body || {};
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(401).json({ error: 'NO_KEY' });
  }

  try {
    const body = {
      model: model || 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.3,
      max_tokens: maxTokens || 2048,
    };
    if (jsonMode) body.response_format = { type: 'json_object' };

    const upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!upstream.ok) {
      const err = await upstream.json().catch(() => ({}));
      if (upstream.status === 401) return res.status(401).json({ error: 'Invalid Groq API key' });
      if (upstream.status === 429) return res.status(429).json({ error: 'RATE_LIMIT' });
      if (upstream.status === 413) return res.status(413).json({ error: 'TOO_LARGE' });
      return res.status(upstream.status).json({ error: err.error?.message || `Groq error ${upstream.status}` });
    }

    const data = await upstream.json();
    return res.json({ content: data.choices[0].message.content });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
