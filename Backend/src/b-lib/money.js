'use strict';
// PROPRIÉTAIRE : Personne B — formatage des montants (centimes entiers -> texte), sans accès base.
// number_format (schéma de A) : SPACE_COMMA = 1 234,56 | DOT_COMMA = 1.234,56 | COMMA_DOT = 1,234.56
const SEPARATORS = {
  SPACE_COMMA: [' ', ','],
  DOT_COMMA: ['.', ','],
  COMMA_DOT: [',', '.'],
};

/** Étiquettes lisibles acceptées en entrée en plus des clés ci-dessus. */
const FORMAT_ALIASES = { '1 234,56': 'SPACE_COMMA', '1.234,56': 'DOT_COMMA', '1,234.56': 'COMMA_DOT' };

function formatCents(cents, settings = {}) {
  const value = Math.round(Number(cents) || 0);
  const negative = value < 0;
  const abs = Math.abs(value);
  const showCents = settings.show_cents !== 0;
  const [thousands, decimal] = SEPARATORS[settings.number_format] || SEPARATORS.SPACE_COMMA;
  const intPart = showCents ? Math.floor(abs / 100) : Math.round(abs / 100);
  let text = String(intPart).replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  if (showCents) text += decimal + String(abs % 100).padStart(2, '0');
  const symbol = settings.currency_symbol === undefined ? '€' : settings.currency_symbol;
  return `${negative ? '-' : ''}${text} ${symbol}`.trim();
}

module.exports = { formatCents, SEPARATORS, FORMAT_ALIASES };
