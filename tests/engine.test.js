import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, containsKeyword, tokenize } from '../src/assistant/normalize.js';
import { parseAmount, formatEuro } from '../src/assistant/money.js';
import { generateReply, scoreIntents, detectEmergency } from '../src/assistant/engine.js';

test('normalize retire accents, majuscules et ponctuation', () => {
  assert.equal(normalize('Économiser de l’argent, c’est POSSIBLE !'), 'economiser de l argent c est possible');
  assert.equal(normalize('  Démarches   administratives '), 'demarches administratives');
  assert.deepEqual(tokenize('Carte Vitale'), ['carte', 'vitale']);
});

test('containsKeyword respecte les limites de mots', () => {
  assert.equal(containsKeyword('mon budget du mois', 'budget'), true);
  assert.equal(containsKeyword('mon budget du mois', 'bud'), false);
  assert.equal(containsKeyword('ma carte vitale est perdue', 'carte vitale'), true);
});

test('parseAmount lit les formats français', () => {
  assert.equal(parseAmount('je gagne 1 800 € par mois'), 1800);
  assert.equal(parseAmount('salaire de 2000 euros'), 2000);
  assert.equal(parseAmount('revenus 2 300,50 €'), 2300.5);
  assert.equal(parseAmount('je gagne 1800'), 1800);
  assert.equal(parseAmount('aucun montant ici'), null);
});

test('formatEuro produit un montant en euros', () => {
  assert.match(formatEuro(1000), /1\s?000/);
});

test('une question budget renvoie une réponse structurée', () => {
  const { answer, intentId, confidence } = generateReply('Comment faire un budget quand on est serré ?');
  assert.equal(intentId, 'budget-epargne');
  assert.equal(answer.type, 'knowledge');
  assert.equal(answer.category, 'budget');
  assert.ok(answer.steps.length >= 3, 'des étapes concrètes sont attendues');
  assert.ok(answer.resources.some((resource) => resource.url.startsWith('https://')));
  assert.ok(confidence > 0 && confidence <= 1);
});

test('un montant cité déclenche un calcul 50/30/20', () => {
  const { answer } = generateReply('Je gagne 2 000 € par mois, comment budgéter ?');
  assert.equal(answer.figures.length, 3);
  const values = answer.figures.map((figure) => figure.value.replace(/\s|\u00a0|\u202f/g, ''));
  assert.deepEqual(values, ['1000€', '600€', '400€']);
  assert.match(answer.title, /2\s?000/);
});

test('chaque sujet courant est reconnu par ses mots-clés', () => {
  const cases = [
    ['Comment mieux dormir ?', 'sommeil-stress'],
    ['Je me sens stressé et épuisé', 'sommeil-stress'],
    ['Je veux refaire mon CV', 'travail-emploi'],
    ['Mon propriétaire garde le dépôt de garantie', 'logement'],
    ['J’ai reçu un SMS suspect', 'numerique-securite'],
    ['Je n’arrive pas à m’organiser', 'organisation-quotidien'],
    ['Comment trouver une place en crèche ?', 'famille-enfants'],
    ['À quelles aides ai-je droit ?', 'aides-sociales'],
    ['Je n’ai pas de médecin traitant', 'sante-consultation'],
    ['Comment organiser mes repas de la semaine ?', 'cuisine-repas'],
  ];
  for (const [message, expected] of cases) {
    assert.equal(generateReply(message).intentId, expected, `« ${message} » devrait viser ${expected}`);
  }
});

test('les messages de détresse sont traités en priorité avec les numéros utiles', () => {
  const messages = [
    'Je pense au suicide',
    'je veux mourir',
    'Mon conjoint me frappe',
    'Je suis en danger ce soir',
    'Je subis du harcèlement au collège',
  ];
  for (const message of messages) {
    const { answer, intentId } = generateReply(message);
    assert.equal(intentId, 'urgence', `« ${message} » doit être une urgence`);
    assert.equal(answer.type, 'emergency');
    assert.ok(answer.resources.some((resource) => resource.url === 'tel:112'));
    assert.ok(answer.resources.some((resource) => resource.url === 'tel:3114'));
  }
  assert.equal(detectEmergency(normalize('je veux mourir')), true);
  assert.equal(detectEmergency(normalize('je veux mourir de rire devant un film')), true);
});

test('une demande anodine ne déclenche pas l’urgence', () => {
  for (const message of ['Comment économiser sur mes courses ?', 'Je cherche un dentiste', 'Mon chat ne mange plus']) {
    assert.notEqual(generateReply(message).intentId, 'urgence', message);
  }
});

test('salutations, identité et capacités sont reconnues', () => {
  assert.equal(generateReply('Bonjour').intentId, 'salutation');
  assert.equal(generateReply('Bonsoir LEXI').intentId, 'salutation');
  assert.equal(generateReply('Qui es-tu ?').intentId, 'identite');
  assert.equal(generateReply('Que peux-tu faire ?').intentId, 'capacites');
  assert.equal(generateReply('Merci beaucoup').intentId, 'remerciement');
});

test('le contexte de session permet une relance', () => {
  const { answer, intentId } = generateReply('et pour les enfants ?', { context: { lastIntentId: 'famille-enfants' } });
  assert.equal(intentId, 'famille-enfants');
  assert.equal(answer.type, 'followup');
  assert.match(answer.title, /vie de famille/i);
});

test('une demande hors sujet renvoie une réponse de repli utile', () => {
  const { answer, intentId } = generateReply('qwerty zzzz');
  assert.equal(intentId, 'fallback');
  assert.equal(answer.type, 'fallback');
  assert.ok(answer.followUps.length > 0);
});

test('un message vide ne casse pas le moteur', () => {
  const { intentId, answer } = generateReply('');
  assert.equal(intentId, 'fallback');
  assert.ok(answer.title.length > 0);
});

test('le scoring privilégie les expressions composées', () => {
  const scored = scoreIntents(normalize('ma carte vitale et ma mutuelle'));
  assert.ok(scored.length > 0);
  assert.equal(scored[0].intent.id, 'aides-sociales');
  assert.ok(scored[0].matchedKeywords.includes('carte vitale'));
});

test('toutes les réponses de la base sont rendues correctement', async () => {
  const { intents } = await import('../src/assistant/intents.js');
  assert.ok(intents.length >= 15);
  for (const intent of intents) {
    const answer = intent.build({ message: intent.examples[0] ?? '', normalized: normalize(intent.examples[0] ?? '') });
    assert.ok(answer.title, `titre manquant pour ${intent.id}`);
    assert.ok(answer.intro, `intro manquante pour ${intent.id}`);
    assert.ok(answer.steps.length >= 3, `étapes manquantes pour ${intent.id}`);
    assert.ok(answer.followUps.length >= 1, `relances manquantes pour ${intent.id}`);
    for (const resource of answer.resources) {
      assert.match(resource.url, /^(https:\/\/|tel:)/, `URL invalide pour ${intent.id}`);
    }
  }
});
