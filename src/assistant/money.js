const euroFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

export function formatEuro(value) {
  return euroFormatter.format(value);
}

function toNumber(raw) {
  const cleaned = String(raw).replace(/\s/g, '').replace(',', '.');
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * Extrait un montant en euros d'une phrase française.
 * Gère "1 800 €", "1800 euros", "je gagne 2000" ...
 */
export function parseAmount(input) {
  const text = String(input ?? '')
    .replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1')
    .replace(/(\d)[.,](?=\d{3}\b)/g, '$1');

  const withCurrency = text.match(/(\d{2,7}(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|eur\b)/i);
  if (withCurrency) return toNumber(withCurrency[1]);

  const contextual = text.match(
    /(?:gagne|gagner|salaire|revenus?|touche|percois|retraite|allocation[s]?|budget de)\D{0,20}(\d{3,7}(?:[.,]\d{1,2})?)/i,
  );
  if (contextual) return toNumber(contextual[1]);

  return null;
}
