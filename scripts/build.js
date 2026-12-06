import { access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const requiredFiles = [
  'server.js',
  'src/app.js',
  'src/store.js',
  'src/assistant/engine.js',
  'src/assistant/intents.js',
  'src/assistant/normalize.js',
  'src/assistant/money.js',
  'public/index.html',
  'public/styles.css',
  'public/app.js',
];

const missing = [];
for (const file of requiredFiles) {
  try {
    await access(path.join(root, file));
  } catch {
    missing.push(file);
  }
}

if (missing.length > 0) {
  console.error(`Fichiers manquants : ${missing.join(', ')}`);
  process.exit(1);
}

const { createApp } = await import('../src/app.js');
const { intents, categories, suggestions } = await import('../src/assistant/intents.js');

const app = createApp();
if (typeof app.listen !== 'function') {
  console.error('L’application Express ne démarre pas.');
  process.exit(1);
}

if (suggestions.length === 0 || intents.length === 0) {
  console.error('La base de connaissances de LEXI est vide.');
  process.exit(1);
}

console.log(
  `Build LEXI terminé — ${requiredFiles.length} fichiers vérifiés, ${intents.length} sujets, ${categories.length} catégories.`,
);
