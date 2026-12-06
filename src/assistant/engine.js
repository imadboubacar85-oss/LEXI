import { containsKeyword, normalize, tokenize } from './normalize.js';
import {
  emergencyAnswer,
  fallbackAnswer,
  followUpAnswer,
  intents,
  smallTalk,
} from './intents.js';

/**
 * Signaux de détresse : traités en priorité absolue, avant toute autre règle.
 * Les motifs sont appliqués au texte normalisé (sans accent, minuscules).
 */
const EMERGENCY_PATTERNS = [
  /suicid/,
  /me tuer/,
  /me suicider/,
  /envie de mourir/,
  /veux mourir/,
  /vouloir mourir/,
  /plus envie de vivre/,
  /automutil/,
  /me faire du mal/,
  /fin a ma vie/,
  /violence conjugale/,
  /me frappe/,
  /frappe moi/,
  /je suis en danger/,
  /en danger immediat/,
  /\bviol\b/,
  /agression|agressee|agresse sexuel/,
  /harcelement|harceleur|harceler/,
  /attouchement/,
];

const IDENTITY_PATTERNS = [
  /qui es tu/,
  /tu es qui/,
  /qui est lexi/,
  /ton nom/,
  /comment tu t appelles/,
  /presente toi/,
  /qu est ce que lexi/,
];

const CAPABILITY_PATTERNS = [
  /que peux tu faire/,
  /que sais tu faire/,
  /que fais tu/,
  /tu peux m aider/,
  /tes capacites/,
  /a quoi sers tu/,
  /tu sers a quoi/,
  /comment ca marche/,
  /aide moi a/,
];

const GREETING_PATTERN = /^(bonjour|salut|bonsoir|coucou|hello|hey|yo|slt|cc|bonne journee|bonne soiree)\b/;
/**
 * Relances courtes : « et pour les enfants ? », « sinon ? », « et après ? ».
 * Elles n'ont de sens qu'avec le sujet de la question précédente.
 */
const CONTINUATION_PATTERN = /^(et|sinon|pareil|aussi|ensuite|apres|puis|dans ce cas|concretement|plus precisement)\b/;
const THANKS_PATTERN = /^(merci|super|parfait|genial|top|nickel|impeccable|ca marche|d accord)\b/;

const MULTI_WORD_BONUS = 2.5;
const SINGLE_WORD_POINTS = 1;
const MATCH_THRESHOLD = 1;
const CONFIDENCE_SCALE = 4;

function matchesAny(normalizedText, patterns) {
  return patterns.some((pattern) => pattern.test(normalizedText));
}

export function detectEmergency(normalizedText) {
  return matchesAny(normalizedText, EMERGENCY_PATTERNS);
}

/**
 * Note chaque intention selon les mots-clés présents.
 * Un mot-clé composé (« carte vitale ») pèse plus qu'un mot seul.
 */
export function scoreIntents(normalizedText) {
  const scored = [];
  for (const intent of intents) {
    const matchedKeywords = [];
    let score = 0;
    for (const keyword of intent.keywords) {
      if (containsKeyword(normalizedText, keyword)) {
        matchedKeywords.push(keyword);
        score += keyword.includes(' ') ? MULTI_WORD_BONUS : SINGLE_WORD_POINTS;
      }
    }
    if (score > 0) scored.push({ intent, score, matchedKeywords });
  }
  scored.sort((a, b) => b.score - a.score || a.intent.id.localeCompare(b.intent.id));
  return scored;
}

/**
 * Génère la réponse de LEXI.
 * @param {string} message message brut de l'utilisateur
 * @param {{context?: {lastIntentId?: string|null}}} options
 */
export function generateReply(message, { context = {} } = {}) {
  const raw = typeof message === 'string' ? message : '';
  const normalized = normalize(raw);
  const tokens = tokenize(raw);

  if (!normalized) {
    return {
      intentId: 'fallback',
      confidence: 0,
      matchedKeywords: [],
      answer: fallbackAnswer(),
    };
  }

  if (detectEmergency(normalized)) {
    return {
      intentId: 'urgence',
      confidence: 1,
      matchedKeywords: ['urgence'],
      answer: { ...emergencyAnswer, type: 'emergency', category: 'urgence' },
    };
  }

  if (matchesAny(normalized, IDENTITY_PATTERNS)) {
    return { intentId: 'identite', confidence: 1, matchedKeywords: [], answer: { type: 'smalltalk', ...smallTalk.identity() } };
  }

  if (matchesAny(normalized, CAPABILITY_PATTERNS)) {
    return { intentId: 'capacites', confidence: 1, matchedKeywords: [], answer: { type: 'smalltalk', ...smallTalk.capabilities() } };
  }

  const scored = scoreIntents(normalized);
  const best = scored[0];
  const lastIntent = context.lastIntentId
    ? intents.find((intent) => intent.id === context.lastIntentId)
    : null;

  // Une relance courte reste dans le sujet précédent, sauf si elle contient
  // une expression forte (« carte vitale ») qui indique un vrai changement.
  const isContinuation =
    Boolean(lastIntent) &&
    tokens.length <= 8 &&
    CONTINUATION_PATTERN.test(normalized) &&
    (!best || best.score < MULTI_WORD_BONUS);

  if (isContinuation) {
    return {
      intentId: lastIntent.id,
      confidence: 0.6,
      matchedKeywords: [],
      answer: { type: 'followup', category: lastIntent.category, ...followUpAnswer(lastIntent) },
    };
  }

  if (best && best.score >= MATCH_THRESHOLD) {
    const answer = best.intent.build({ message: raw, normalized });
    const category = best.intent.category;
    return {
      intentId: best.intent.id,
      confidence: Math.min(1, Number((best.score / CONFIDENCE_SCALE).toFixed(2))),
      matchedKeywords: best.matchedKeywords,
      answer: { type: 'knowledge', category, ...answer, followUps: answer.followUps },
    };
  }

  if (GREETING_PATTERN.test(normalized)) {
    return { intentId: 'salutation', confidence: 1, matchedKeywords: [], answer: { type: 'smalltalk', ...smallTalk.greeting() } };
  }

  if (THANKS_PATTERN.test(normalized)) {
    return { intentId: 'remerciement', confidence: 1, matchedKeywords: [], answer: { type: 'smalltalk', ...smallTalk.thanks() } };
  }

  if (lastIntent && tokens.length <= 6) {
    return {
      intentId: lastIntent.id,
      confidence: 0.4,
      matchedKeywords: [],
      answer: { type: 'followup', category: lastIntent.category, ...followUpAnswer(lastIntent) },
    };
  }

  return {
    intentId: 'fallback',
    confidence: 0,
    matchedKeywords: [],
    answer: { type: 'fallback', ...fallbackAnswer() },
  };
}
