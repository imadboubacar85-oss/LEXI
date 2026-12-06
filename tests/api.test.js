import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function post(path, body) {
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('GET /api/health répond ok', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.status, 'ok');
  assert.ok(payload.topics >= 15);
});

test('GET /api/topics expose catégories, sujets et suggestions', async () => {
  const response = await fetch(`${baseUrl}/api/topics`);
  const payload = await response.json();
  assert.equal(payload.categories.length, 8);
  assert.ok(payload.topics.length >= 15);
  assert.ok(payload.suggestions.length >= 5);
  assert.ok(payload.topics.every((topic) => topic.categoryLabel.length > 0));
});

test('POST /api/chat renvoie une réponse budget structurée', async () => {
  const response = await post('/api/chat', { message: 'Comment faire un budget avec 1 500 € par mois ?' });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.intent, 'budget-epargne');
  assert.equal(payload.reply.type, 'knowledge');
  assert.equal(payload.reply.category, 'budget');
  assert.equal(payload.reply.figures.length, 3);
  assert.ok(payload.reply.steps.length >= 3);
  assert.ok(payload.sessionId.length >= 6);
  assert.equal(payload.turn, 2);
});

test('POST /api/chat conserve le fil de la session', async () => {
  const first = await (await post('/api/chat', { message: 'Je cherche une place en crèche', sessionId: 'session-test-1' })).json();
  assert.equal(first.sessionId, 'session-test-1');
  assert.equal(first.intent, 'famille-enfants');

  const second = await (await post('/api/chat', { message: 'et pour les enfants ?', sessionId: 'session-test-1' })).json();
  assert.equal(second.sessionId, 'session-test-1');
  assert.equal(second.reply.type, 'followup');
  assert.equal(second.turn, 4);

  const history = await (await fetch(`${baseUrl}/api/history?sessionId=session-test-1`)).json();
  assert.equal(history.messages.length, 4);
  assert.equal(history.lastIntentId, 'famille-enfants');
  assert.equal(history.messages[0].role, 'user');
});

test('POST /api/chat priorise les situations d’urgence', async () => {
  const payload = await (await post('/api/chat', { message: 'Je n’en peux plus, je pense au suicide' })).json();
  assert.equal(payload.intent, 'urgence');
  assert.equal(payload.reply.type, 'emergency');
  const phones = payload.reply.resources.map((resource) => resource.url);
  assert.ok(phones.includes('tel:112'));
  assert.ok(phones.includes('tel:3114'));
});

test('POST /api/chat valide l’entrée', async () => {
  const empty = await post('/api/chat', { message: '   ' });
  assert.equal(empty.status, 400);
  assert.equal((await empty.json()).error, 'message_required');

  const tooLong = await post('/api/chat', { message: 'a'.repeat(1200) });
  assert.equal(tooLong.status, 400);
  assert.equal((await tooLong.json()).error, 'message_too_long');
});

test('POST /api/session/reset vide la conversation', async () => {
  await post('/api/chat', { message: 'Comment mieux dormir ?', sessionId: 'session-reset' });
  const reset = await (await post('/api/session/reset', { sessionId: 'session-reset' })).json();
  assert.equal(reset.sessionId, 'session-reset');
  const history = await (await fetch(`${baseUrl}/api/history?sessionId=session-reset`)).json();
  assert.equal(history.messages.length, 0);
});

test('les routes inconnues de l’API renvoient un JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/inexistant`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, 'not_found');
});

test('la page d’accueil est servie avec le client LEXI', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /LEXI/);
  assert.match(html, /Aide dans la Vie/);
  assert.match(html, /\/app\.js/);
});

test('le client et les styles sont accessibles', async () => {
  for (const file of ['/app.js', '/styles.css', '/favicon.svg']) {
    const response = await fetch(`${baseUrl}${file}`);
    assert.equal(response.status, 200, `${file} devrait être servi`);
  }
});
