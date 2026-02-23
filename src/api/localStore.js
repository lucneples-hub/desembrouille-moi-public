const KEYS = {
  SHAPES: 'desembrouille_shapes',
  SCORES: 'desembrouille_scores',
  COMMENTS: 'desembrouille_comments',
  USER: 'desembrouille_user',
};

const generateId = () => `local_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const getAll = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
};

const saveAll = (key, data) => { localStorage.setItem(key, JSON.stringify(data)); };

export const CustomShape = {
  list: () => getAll(KEYS.SHAPES).filter(s => s.is_approved === true),
  filter: (criteria) => getAll(KEYS.SHAPES).filter(shape => Object.entries(criteria).every(([k, v]) => shape[k] === v)),
  create: (data) => { const s = getAll(KEYS.SHAPES); const n = { ...data, id: generateId(), created_date: new Date().toISOString(), plays_count: data.plays_count || 0, is_approved: data.is_approved !== undefined ? data.is_approved : false }; s.push(n); saveAll(KEYS.SHAPES, s); return n; },
  update: (id, updates) => { const s = getAll(KEYS.SHAPES); const i = s.findIndex(x => x.id === id); if (i === -1) throw new Error('Shape non trouvé'); s[i] = { ...s[i], ...updates }; saveAll(KEYS.SHAPES, s); return s[i]; },
  delete: (id) => { saveAll(KEYS.SHAPES, getAll(KEYS.SHAPES).filter(s => s.id !== id)); return true; },
};

export const GameScore = {
  list: (sortField = '-created_date', limit = 50) => { const s = getAll(KEYS.SCORES); s.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)); return s.slice(0, limit); },
  filter: (criteria) => getAll(KEYS.SCORES).filter(score => Object.entries(criteria).every(([k, v]) => score[k] === v)),
  create: (data) => { const s = getAll(KEYS.SCORES); const n = { ...data, id: generateId(), created_date: new Date().toISOString() }; s.push(n); saveAll(KEYS.SCORES, s); return n; },
};

export const ShapeComment = {
  filter: (criteria) => getAll(KEYS.COMMENTS).filter(x => Object.entries(criteria).every(([k, v]) => x[k] === v)),
  create: (data) => { const c = getAll(KEYS.COMMENTS); const n = { ...data, id: generateId(), created_date: new Date().toISOString() }; c.push(n); saveAll(KEYS.COMMENTS, c); return n; },
  delete: (id) => { saveAll(KEYS.COMMENTS, getAll(KEYS.COMMENTS).filter(c => c.id !== id)); return true; },
};

export const auth = {
  me: () => { const u = localStorage.getItem(KEYS.USER); if (!u) throw new Error('Non connecté'); return JSON.parse(u); },
  updateMe: (updates) => { const c = JSON.parse(localStorage.getItem(KEYS.USER) || '{}'); const u = { ...c, ...updates }; localStorage.setItem(KEYS.USER, JSON.stringify(u)); return u; },
  login: (pseudo) => { const u = { id: generateId(), pseudo, full_name: pseudo, role: 'user', created_date: new Date().toISOString() }; localStorage.setItem(KEYS.USER, JSON.stringify(u)); return u; },
  logout: () => { localStorage.removeItem(KEYS.USER); },
};

export const integrations = {
  Core: {
    SendEmail: ({ to, subject, body }) => { window.open(`mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank'); return Promise.resolve({ success: true }); },
    InvokeLLM: () => Promise.reject(new Error('Non disponible')),
    SendSMS: () => Promise.reject(new Error('Non disponible')),
    UploadFile: () => Promise.reject(new Error('Non disponible')),
    GenerateImage: () => Promise.reject(new Error('Non disponible')),
    ExtractDataFromUploadedFile: () => Promise.reject(new Error('Non disponible')),
  },
};

export const initLocalStore = (fallbackShapes) => {
  const existing = getAll(KEYS.SHAPES);
  if (existing.length === 0 && fallbackShapes && fallbackShapes.length > 0) {
    saveAll(KEYS.SHAPES, fallbackShapes.map(shape => ({ ...shape, id: shape.id || generateId(), is_approved: true, created_date: new Date().toISOString() })));
  }
};

export const localBase44 = { entities: { CustomShape, GameScore, ShapeComment }, auth, integrations };
export default localBase44;