/**
 * Mémoire de conversation en RAM, par session.
 * Volontairement simple : LEXI garde le fil d'une discussion pour proposer
 * des relances pertinentes, sans stocker de données personnelles durables.
 */
const SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 h
const MAX_SESSIONS = 2000;
const MAX_MESSAGES_PER_SESSION = 60;
const MAX_MESSAGE_LENGTH = 2000;

function now() {
  return Date.now();
}

function sanitizeMessage(message) {
  const text = typeof message === 'string' ? message : '';
  return text.length > MAX_MESSAGE_LENGTH ? text.slice(0, MAX_MESSAGE_LENGTH) : text;
}

export function createStore({ ttlMs = SESSION_TTL_MS, maxSessions = MAX_SESSIONS } = {}) {
  /** @type {Map<string, {id: string, messages: Array, lastIntentId: string|null, createdAt: number, updatedAt: number}>} */
  const sessions = new Map();

  function prune() {
    const limit = now() - ttlMs;
    for (const [id, session] of sessions) {
      if (session.updatedAt < limit) sessions.delete(id);
    }
    while (sessions.size > maxSessions) {
      const oldest = sessions.keys().next();
      if (oldest.done) break;
      sessions.delete(oldest.value);
    }
  }

  function get(sessionId) {
    prune();
    const existing = sessions.get(sessionId);
    if (existing) return existing;
    const session = {
      id: sessionId,
      messages: [],
      lastIntentId: null,
      createdAt: now(),
      updatedAt: now(),
    };
    sessions.set(sessionId, session);
    return session;
  }

  function append(sessionId, entry) {
    const session = get(sessionId);
    session.messages.push({
      role: entry.role,
      text: sanitizeMessage(entry.text),
      intentId: entry.intentId ?? null,
      at: now(),
    });
    if (session.messages.length > MAX_MESSAGES_PER_SESSION) {
      session.messages.splice(0, session.messages.length - MAX_MESSAGES_PER_SESSION);
    }
    if (entry.intentId) session.lastIntentId = entry.intentId;
    session.updatedAt = now();
    return session;
  }

  function reset(sessionId) {
    sessions.delete(sessionId);
    return get(sessionId);
  }

  function history(sessionId) {
    return get(sessionId).messages.slice();
  }

  function stats() {
    prune();
    return { sessions: sessions.size };
  }

  return { get, append, reset, history, stats, prune };
}

export const sessionStore = createStore();
