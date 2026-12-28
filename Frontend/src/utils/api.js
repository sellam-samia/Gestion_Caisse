const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const apiHref = (path) => `${API_BASE}${path}`;

export async function api(path, options = {}) {
  let response;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  try {
    response = await fetch(apiHref(path), {
      ...options,
      headers: {
        ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Impossible de joindre le backend. Vérifiez que le serveur fonctionne sur le port 3000.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`Réponse invalide du serveur (HTTP ${response.status}).`);
  }

  if (!response.ok || result?.ok === false) {
    throw new Error(result?.message || `La requête a échoué (HTTP ${response.status}).`);
  }

  return result?.data ?? result;
}

export const euro = (cents) => (
  (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
);
