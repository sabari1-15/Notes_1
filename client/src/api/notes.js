const BASE = '/api/notes';

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const notesApi = {
  getAll: () => request(BASE),

  create: (title = 'Untitled') =>
    request(BASE, { method: 'POST', body: JSON.stringify({ title }) }),

  getOne: (id) => request(`${BASE}/${id}`),

  update: (id, title) =>
    request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify({ title }) }),

  delete: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),

  addElement: (noteId, type, content = '', completed = false) =>
    request(`${BASE}/${noteId}/elements`, {
      method: 'POST',
      body: JSON.stringify({ type, content, completed }),
    }),

  updateElement: (noteId, elementId, data) =>
    request(`${BASE}/${noteId}/elements/${elementId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteElement: (noteId, elementId) =>
    request(`${BASE}/${noteId}/elements/${elementId}`, { method: 'DELETE' }),

  reorderElements: (noteId, elementIds) =>
    request(`${BASE}/${noteId}/elements/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ elementIds }),
    }),
};
