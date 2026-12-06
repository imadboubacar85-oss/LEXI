const STORAGE_KEY = 'lexi.sessionId';
const MAX_LENGTH = 1000;

const messagesEl = document.getElementById('messages');
const composerEl = document.getElementById('composer');
const inputEl = document.getElementById('input');
const sendButton = document.getElementById('sendButton');
const resetButton = document.getElementById('resetButton');
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const categoriesEl = document.getElementById('categories');
const suggestionsEl = document.getElementById('suggestions');
const suggestionsTitle = document.getElementById('suggestionsTitle');

let topicsData = { categories: [], suggestions: [], topics: [] };
let pending = false;

function newId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `lexi-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

function getSessionId() {
  let id = localStorage.getItem(STORAGE_KEY);
  if (!id || !/^[A-Za-z0-9_-]{6,64}$/.test(id)) {
    id = newId();
    localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderUserMessage(text) {
  const wrap = el('div', 'message message--user');
  wrap.appendChild(el('div', 'bubble', text));
  messagesEl.appendChild(wrap);
  scrollToBottom();
}

function renderFigures(figures) {
  const grid = el('div', 'figures');
  for (const figure of figures) {
    const card = el('div', 'figure');
    card.appendChild(el('span', 'figure-label', figure.label));
    card.appendChild(el('span', 'figure-value', figure.value));
    if (figure.note) card.appendChild(el('span', 'figure-note', figure.note));
    grid.appendChild(card);
  }
  return grid;
}

function renderList(items, className, tag = 'li') {
  const list = el(className === 'steps' ? 'ol' : 'ul', className);
  for (const item of items) list.appendChild(el(tag, null, item));
  return list;
}

function renderResources(resources) {
  const wrap = el('div', 'resources');
  for (const resource of resources) {
    const link = el('a', 'resource');
    link.href = resource.url;
    const isPhone = resource.url.startsWith('tel:');
    if (!isPhone) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.appendChild(el('span', 'resource-label', resource.label));
    if (resource.detail) link.appendChild(el('span', 'resource-detail', resource.detail));
    wrap.appendChild(link);
  }
  return wrap;
}

function sendMessage(text) {
  inputEl.value = text;
  composerEl.requestSubmit();
}

function renderFollowUps(followUps) {
  const wrap = el('div', 'follow-ups');
  for (const suggestion of followUps) {
    const button = el('button', 'follow-up', suggestion);
    button.type = 'button';
    button.addEventListener('click', () => sendMessage(suggestion));
    wrap.appendChild(button);
  }
  return wrap;
}

function renderLexiMessage(reply) {
  const type = reply.type || 'knowledge';
  const wrap = el('div', `message message--lexi message--${type}`);
  wrap.appendChild(el('div', 'avatar', 'L'));

  const card = el('div', 'card');
  const meta = el('div', 'card-meta');
  const category = topicsData.categories.find((item) => item.id === reply.category);
  if (type === 'emergency') {
    meta.appendChild(el('span', 'chip chip--urgent', '⚠ Urgence'));
  } else if (category) {
    const chip = el('span', 'chip');
    chip.textContent = `${category.icon} ${category.label}`;
    meta.appendChild(chip);
  }
  if (meta.childElementCount > 0) card.appendChild(meta);

  card.appendChild(el('h2', 'card-title', reply.title));
  if (reply.intro) card.appendChild(el('p', 'card-intro', reply.intro));

  if (reply.figures?.length) card.appendChild(renderFigures(reply.figures));

  if (reply.steps?.length) {
    card.appendChild(el('h3', null, 'Étapes concrètes'));
    card.appendChild(renderList(reply.steps, 'steps'));
  }

  if (reply.tips?.length) {
    card.appendChild(el('h3', null, 'Conseils'));
    card.appendChild(renderList(reply.tips, 'tips'));
  }

  if (reply.resources?.length) {
    card.appendChild(el('h3', null, 'Ressources utiles'));
    card.appendChild(renderResources(reply.resources));
  }

  if (reply.disclaimer) card.appendChild(el('p', 'card-disclaimer', reply.disclaimer));

  wrap.appendChild(card);

  if (reply.followUps?.length) card.appendChild(renderFollowUps(reply.followUps));

  messagesEl.appendChild(wrap);
  scrollToBottom();
}

function showTyping() {
  const wrap = el('div', 'message message--lexi');
  wrap.id = 'typingIndicator';
  wrap.appendChild(el('div', 'avatar', 'L'));
  const bubble = el('div', 'card typing');
  bubble.setAttribute('aria-label', 'LEXI réfléchit');
  bubble.append(el('span'), el('span'), el('span'));
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
  scrollToBottom();
}

function hideTyping() {
  document.getElementById('typingIndicator')?.remove();
}

function setPending(value) {
  pending = value;
  sendButton.disabled = value;
  sendButton.textContent = value ? '…' : 'Envoyer';
}

async function requestReply(message) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId: getSessionId() }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || 'LEXI n’a pas pu répondre.');
  }

  return response.json();
}

function showError(message) {
  const wrap = el('div', 'message message--lexi');
  wrap.appendChild(el('div', 'avatar', 'L'));
  const card = el('div', 'card');
  card.appendChild(el('h2', 'card-title', 'Connexion interrompue'));
  card.appendChild(el('p', 'card-intro', message));
  card.appendChild(el('p', 'card-disclaimer', 'Vérifie ta connexion, puis renvoie ta question.'));
  wrap.appendChild(card);
  messagesEl.appendChild(wrap);
  scrollToBottom();
}

async function handleSubmit(event) {
  event.preventDefault();
  if (pending) return;

  const message = inputEl.value.trim();
  if (!message) return;

  renderUserMessage(message);
  inputEl.value = '';
  autoResize();
  setPending(true);
  showTyping();

  try {
    const data = await requestReply(message);
    if (data.sessionId) localStorage.setItem(STORAGE_KEY, data.sessionId);
    hideTyping();
    renderLexiMessage(data.reply);
  } catch (error) {
    hideTyping();
    showError(error.message || 'Une erreur est survenue.');
  } finally {
    setPending(false);
    inputEl.focus();
  }
}

function renderWelcome() {
  renderLexiMessage({
    type: 'knowledge',
    title: 'Bonjour 👋 je suis LEXI',
    intro:
      'Ton aide dans la vie : budget, démarches, santé, maison, travail, famille. Décris ta situation en une phrase, même maladroite — on la découpe en étapes concrètes.',
    steps: [
      'Choisis un sujet à gauche, ou écris directement ta question.',
      'Je te donne les étapes, les pièges à éviter et les ressources officielles.',
      'Tu peux enchaîner les questions : je garde le fil de la conversation.',
    ],
    followUps: topicsData.suggestions.slice(0, 3),
  });
}

function renderCategories() {
  categoriesEl.replaceChildren();
  if (topicsData.categories.length === 0) {
    categoriesEl.appendChild(el('span', 'loading-hint', 'Sujets indisponibles pour le moment.'));
    return;
  }

  for (const category of topicsData.categories) {
    const button = el('button', 'category');
    button.type = 'button';
    button.dataset.category = category.id;
    button.setAttribute('aria-pressed', 'false');
    button.appendChild(el('span', 'category-icon', category.icon));
    button.appendChild(el('span', null, category.label));
    button.addEventListener('click', () => {
      const alreadyOpen = button.getAttribute('aria-pressed') === 'true';
      for (const other of categoriesEl.querySelectorAll('.category')) {
        other.setAttribute('aria-pressed', 'false');
      }
      if (alreadyOpen) {
        renderSuggestions(topicsData.suggestions, 'Exemples de questions');
        return;
      }
      button.setAttribute('aria-pressed', 'true');
      const examples = topicsData.topics
        .filter((topic) => topic.category === category.id)
        .flatMap((topic) => topic.examples.slice(0, 1));
      renderSuggestions(examples, category.label);
    });
    categoriesEl.appendChild(button);
  }
}

function renderSuggestions(items, title) {
  suggestionsEl.replaceChildren();
  suggestionsTitle.textContent = title;
  for (const item of items) {
    const button = el('button', 'suggestion', item);
    button.type = 'button';
    button.addEventListener('click', () => sendMessage(item));
    suggestionsEl.appendChild(button);
  }
}

async function loadTopics() {
  try {
    const response = await fetch('/api/topics');
    if (!response.ok) throw new Error('topics_unavailable');
    topicsData = await response.json();
  } catch {
    topicsData = { categories: [], suggestions: [], topics: [] };
  }
  renderCategories();
  renderSuggestions(topicsData.suggestions, 'Exemples de questions');
}

function autoResize() {
  inputEl.style.height = 'auto';
  inputEl.style.height = `${Math.min(inputEl.scrollHeight, 160)}px`;
}

function toggleSidebar(force) {
  const open = force ?? !sidebar.classList.contains('is-open');
  sidebar.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

async function resetConversation() {
  const sessionId = getSessionId();
  messagesEl.replaceChildren();
  try {
    const response = await fetch('/api/session/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    const data = await response.json().catch(() => ({}));
    if (data.sessionId) localStorage.setItem(STORAGE_KEY, data.sessionId);
  } catch {
    localStorage.setItem(STORAGE_KEY, newId());
  }
  renderWelcome();
  inputEl.focus();
}

composerEl.addEventListener('submit', handleSubmit);

inputEl.addEventListener('input', () => {
  if (inputEl.value.length > MAX_LENGTH) inputEl.value = inputEl.value.slice(0, MAX_LENGTH);
  autoResize();
});

inputEl.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    composerEl.requestSubmit();
  }
});

resetButton.addEventListener('click', resetConversation);
menuToggle.addEventListener('click', () => toggleSidebar());
messagesEl.addEventListener('click', () => {
  if (sidebar.classList.contains('is-open')) toggleSidebar(false);
});

getSessionId();
loadTopics().then(renderWelcome);
inputEl.focus();
