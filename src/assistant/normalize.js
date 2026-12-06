/**
 * Normalisation du texte français pour la détection d'intention.
 * - minuscules
 * - accents supprimés (é -> e, à -> a, ç -> c ...)
 * - ponctuation et apostrophes remplacées par des espaces
 *
 * Résultat : une suite de mots séparés par un seul espace, sans accent.
 * Cela permet de comparer des mots-clés normalisés avec des bornes de mots
 * fiables (recherche de " mot " dans " texte ").
 */
export function normalize(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function tokenize(input) {
  const text = normalize(input);
  return text ? text.split(' ') : [];
}

/**
 * Vrai si `keyword` (déjà normalisé) apparaît comme mot ou groupe de mots
 * entier dans `normalizedText`.
 */
export function containsKeyword(normalizedText, keyword) {
  if (!normalizedText || !keyword) return false;
  return ` ${normalizedText} `.includes(` ${keyword} `);
}
