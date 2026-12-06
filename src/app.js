import express from 'express';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { generateReply } from './assistant/engine.js';
import { categories, describeIntent, intents, suggestions } from './assistant/intents.js';
import { createStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MAX_MESSAGE_LENGTH = 1000;

function sanitizeSessionId(raw) {
  if (typeof raw !== 'string') return null;
  const id = raw.trim();
  return /^[A-Za-z0-9_-]{6,64}$/.test(id) ? id : null;
}

export function createApp({ store = createStore() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
    next();
  });

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      app: 'LEXI — Aide dans la Vie',
      version: '1.0.0',
      topics: intents.length,
      sessions: store.stats().sessions,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.get('/api/topics', (req, res) => {
    res.json({
      categories,
      suggestions,
      topics: intents.map(describeIntent),
    });
  });

  app.post('/api/chat', (req, res) => {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      return res.status(400).json({
        error: 'message_required',
        message: 'Écris une question pour que LEXI puisse t’aider.',
      });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        error: 'message_too_long',
        message: `Message trop long (${MAX_MESSAGE_LENGTH} caractères maximum).`,
      });
    }

    const sessionId = sanitizeSessionId(body.sessionId) ?? randomUUID();
    const session = store.get(sessionId);
    const result = generateReply(message, { context: { lastIntentId: session.lastIntentId } });

    store.append(sessionId, { role: 'user', text: message });
    store.append(sessionId, { role: 'lexi', text: result.answer.title, intentId: result.intentId });

    return res.json({
      sessionId,
      intent: result.intentId,
      confidence: result.confidence,
      matchedKeywords: result.matchedKeywords,
      reply: result.answer,
      turn: store.get(sessionId).messages.length,
    });
  });

  app.get('/api/history', (req, res) => {
    const sessionId = sanitizeSessionId(req.query.sessionId);
    if (!sessionId) {
      return res.status(400).json({ error: 'session_required', message: 'Identifiant de session invalide.' });
    }
    const session = store.get(sessionId);
    return res.json({ sessionId, lastIntentId: session.lastIntentId, messages: store.history(sessionId) });
  });

  app.post('/api/session/reset', (req, res) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId) ?? randomUUID();
    store.reset(sessionId);
    return res.json({ sessionId, messages: [] });
  });

  app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: '1h', index: 'index.html' }));

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Cette route de l’API n’existe pas.' });
  });

  // Toute autre route renvoie l'application (navigation côté client).
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  app.use((error, req, res, next) => {
    if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
      return res.status(400).json({ error: 'invalid_payload', message: 'Requête invalide.' });
    }
    console.error('Erreur LEXI:', error);
    if (res.headersSent) return next(error);
    return res.status(500).json({ error: 'server_error', message: 'LEXI a rencontré un problème. Réessaie.' });
  });

  return app;
}
