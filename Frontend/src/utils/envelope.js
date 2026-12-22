export const formatEuro = (cents) => (
  (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
);

export function toCard(form, previous) {
  const pct = form.target > 0 && form.initial != null
    ? Math.max(0, Math.min(100, Math.round((form.initial / form.target) * 100)))
    : previous?.pct ?? 0;
  return {
    ...previous,
    id: previous?.id ?? Date.now(),
    name: form.name,
    description: form.description,
    icon: form.icon,
    color: form.color,
    target: formatEuro(form.target),
    alertBelow: form.alertBelow,
    ...(previous ? {} : {
      balance: formatEuro(form.initial),
      initial: form.initial,
      negative: false,
      pct,
      up: '0,00 €',
      down: '0,00 €',
    }),
  };
}
