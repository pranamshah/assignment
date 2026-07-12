import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Dev-only middleware so `npm run dev` handles /api/ai without Vercel.
// The Groq key lives in this Node process (loaded from .env.local) and
// never reaches the browser bundle. In production, api/ai.js serves the
// same route as a serverless function.
function devGroqProxy(env) {
  return {
    name: 'dev-groq-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end();
        }
        const apiKey = env.GROQ_API_KEY;
        if (!apiKey) {
          res.statusCode = 401;
          return res.end(JSON.stringify({ error: 'NO_KEY' }));
        }

        let raw = '';
        for await (const chunk of req) raw += chunk;
        const { model, messages, jsonMode, maxTokens } = JSON.parse(raw || '{}');

        const body = {
          model: model || 'llama-3.3-70b-versatile',
          messages,
          temperature: 0.3,
          max_tokens: maxTokens || 2048,
        };
        if (jsonMode) body.response_format = { type: 'json_object' };

        try {
          const upstream = await fetch(GROQ_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify(body),
          });
          res.setHeader('Content-Type', 'application/json');
          if (!upstream.ok) {
            const err = await upstream.json().catch(() => ({}));
            res.statusCode = upstream.status;
            return res.end(JSON.stringify({ error: err.error?.message || `Groq error ${upstream.status}` }));
          }
          const data = await upstream.json();
          res.end(JSON.stringify({ content: data.choices[0].message.content }));
        } catch (e) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: e.message }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), devGroqProxy(env)],
    server: {
      port: parseInt(process.env.PORT || '5173'),
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            docx: ['docx'],
          },
        },
      },
    },
  };
});
