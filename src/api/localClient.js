import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.');
  return supabase;
}

const currentUserId = async () => {
  const { data: { session }, error } = await requireSupabase().auth.getSession();
  if (error) throw error;
  const user = session?.user;
  if (!user) throw new Error('You must be signed in.');
  return user.id;
};
const table = 'app_records';
// Identical reads that are running at the same time share one request.
const inFlight = new Map();
const readRows = (userId, entityType, filters) => {
  const key = JSON.stringify([userId, entityType, filters]);
  if (inFlight.has(key)) return inFlight.get(key);
  const request = (async () => {
    // Supabase returns at most 1000 rows per request, so read page by page.
    const rows = [];
    for (;;) {
      let q = requireSupabase().from(table).select('id,data,created_at').eq('owner_id', userId).eq('entity_type', entityType);
      for (const [field, value] of filters) q = q.eq(`data->>${field}`, value);
      const { data, error } = await q.order('created_at').order('id').range(rows.length, rows.length + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  })().finally(() => { if (inFlight.get(key) === request) inFlight.delete(key); });
  inFlight.set(key, request);
  return request;
};
const matches = (actual, expected) => {
  // A record saved without a yes/no field (a new task has no `done`) counts as "no".
  if (typeof expected === 'boolean') return !!actual === expected;
  if (!expected || typeof expected !== 'object' || Array.isArray(expected)) return actual === expected;
  const present = actual !== undefined && actual !== null && actual !== '';
  return Object.entries(expected).every(([op, value]) => {
    if (op === '$exists') return present === value;
    if (op === '$regex') return String(actual ?? '').toLowerCase().includes(String(value).toLowerCase());
    if (op === '$ne') return actual !== value;
    if (!present) return false;
    if (op === '$gt') return actual > value;
    if (op === '$gte') return actual >= value;
    if (op === '$lt') return actual < value;
    if (op === '$lte') return actual <= value;
    return false;
  });
};
const entity = (entityType) => ({
  async filter(query = {}, options = {}) {
    const userId = await currentUserId();
    const filters = Object.entries(query).filter(([field, value]) => field !== 'id' && typeof value === 'string');
    const data = await readRows(userId, entityType, filters);
    let items = (data || []).map((row) => ({ ...row.data, id: row.id, created_date: row.data?.created_date || row.created_at }));
    items = items.filter((row) => Object.entries(query).every(([key, expected]) => matches(row[key], expected)));
    if (options.sort) {
      const desc = options.sort.startsWith('-');
      const key = desc ? options.sort.slice(1) : options.sort;
      items.sort((a, b) => {
        // Records without the field go last instead of scrambling the order.
        const x = a[key] ?? '';
        const y = b[key] ?? '';
        if (x === '' || y === '') return (x === '') - (y === '');
        return (x > y ? 1 : x < y ? -1 : 0) * (desc ? -1 : 1);
      });
    }
    const total = items.length;
    if (options.limit) items = items.slice(0, options.limit);
    return { items, total };
  },
  async get(id) {
    const userId = await currentUserId();
    const { data, error } = await requireSupabase().from(table).select('id,data,created_at').eq('owner_id', userId).eq('entity_type', entityType).eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? { ...data.data, id: data.id, created_date: data.data?.created_date || data.created_at } : null;
  },
  async create(values) {
    inFlight.clear();
    const userId = await currentUserId();
    const payload = { ...values, created_date: values.created_date || new Date().toISOString() };
    const { data, error } = await requireSupabase().from(table).insert({ owner_id: userId, entity_type: entityType, data: payload }).select('id,data,created_at').single();
    if (error) throw error;
    return { ...data.data, id: data.id, created_date: data.data?.created_date || data.created_at };
  },
  async update(id, patch) {
    inFlight.clear();
    const existing = await this.get(id);
    if (!existing) throw new Error(`${entityType} record not found`);
    const { id: _id, ...oldData } = existing;
    const { data, error } = await requireSupabase().from(table).update({ data: { ...oldData, ...patch } }).eq('id', id).eq('owner_id', await currentUserId()).eq('entity_type', entityType).select('id,data,created_at').single();
    if (error) throw error;
    return { ...data.data, id: data.id, created_date: data.data?.created_date || data.created_at };
  },
  async delete(id) {
    inFlight.clear();
    const { error } = await requireSupabase().from(table).delete().eq('id', id).eq('owner_id', await currentUserId()).eq('entity_type', entityType);
    if (error) throw error;
  },
  async deleteMany() {
    inFlight.clear();
    const { error } = await requireSupabase().from(table).delete().eq('owner_id', await currentUserId()).eq('entity_type', entityType);
    if (error) throw error;
  },
  async bulkCreate(items = []) {
    inFlight.clear();
    const userId = await currentUserId();
    if (!items.length) return { items: [] };
    const rows = items.map(({ id: _id, ...data }) => ({ owner_id: userId, entity_type: entityType, data: { ...data, created_date: data.created_date || new Date().toISOString() } }));
    const { data, error } = await requireSupabase().from(table).insert(rows).select('id,data,created_at');
    if (error) throw error;
    return { items: data.map((row) => ({ ...row.data, id: row.id, created_date: row.data?.created_date || row.created_at })) };
  },
  async aggregate({ query = {}, sum = [] } = {}) {
    const { items } = await this.filter(query);
    return { rows: [Object.fromEntries(sum.map((field) => [`sum_${field}`, items.reduce((total, row) => total + (Number(row[field]) || 0), 0)]))] };
  },
});

const auth = {
  hasToken: () => typeof window !== 'undefined' && !!supabase,
  me: async () => {
    const { data: { user }, error } = await requireSupabase().auth.getUser();
    if (error) throw error;
    if (!user) { const err = new Error('Not signed in'); err.status = 401; throw err; }
    return { id: user.id, email: user.email, full_name: user.user_metadata?.full_name || user.user_metadata?.name || '' };
  },
  setToken: async () => {},
  login: async (email, password) => {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw error;
    return { user: data.user, access_token: data.session?.access_token };
  },
  register: async ({ email, password }) => {
    const { data, error } = await requireSupabase().auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { full_name: email.split('@')[0] } } });
    if (error) throw error;
    return { user: data.user, access_token: data.session?.access_token, needs_verification: !data.session };
  },
  logout: async () => { await requireSupabase().auth.signOut(); window.location.assign('/login'); },
  redirectToLogin: () => window.location.assign('/login'),
  resetPasswordRequest: async (email) => {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
  },
  resetPassword: async ({ newPassword }) => {
    const { data, error } = await requireSupabase().auth.updateUser({ password: newPassword });
    if (error) throw error;
    return { user: data.user };
  },
  resendOtp: async (email) => {
    const { error } = await requireSupabase().auth.resend({ type: 'signup', email });
    if (error) throw error;
  },
  verifyOtp: async ({ email, otpCode }) => {
    const { data, error } = await requireSupabase().auth.verifyOtp({ email, token: otpCode, type: 'signup' });
    if (error) throw error;
    return { user: data.user, access_token: data.session?.access_token };
  },
  loginWithProvider: async (provider, returnTo = `${window.location.origin}/`) => {
    const { error } = await requireSupabase().auth.signInWithOAuth({ provider, options: { redirectTo: returnTo } });
    if (error) throw error;
  },
};

const entities = new Proxy({}, { get: (_target, name) => entity(String(name)) });
const upload = async ({ file, bucket = 'user-files', path }) => {
  const client = requireSupabase();
  const userId = await currentUserId();
  const safeName = String(file.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = path || `${userId}/${crypto.randomUUID()}-${safeName}`;
  const { data, error } = await client.storage.from(bucket).upload(objectPath, file, { upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  const { data: urlData } = client.storage.from(bucket).getPublicUrl(data.path);
  return { file_url: urlData.publicUrl, file_uri: data.path, signed_url: urlData.publicUrl };
};
const integrations = { Core: {
  UploadPublicFile: (args) => upload({ ...args, bucket: 'public-files' }),
  UploadPrivateFile: (args) => upload({ ...args, bucket: 'user-files' }),
  CreateFileSignedUrl: async ({ file_uri, expiresIn = 3600 }) => {
    const { data, error } = await requireSupabase().storage.from('user-files').createSignedUrl(file_uri, expiresIn);
    if (error) throw error;
    return { signed_url: data.signedUrl };
  },
} };
export const localBackend = { auth, entities, integrations, mcp: { getConsentInfo: async () => ({}), respondToConsent: async () => ({}) } };
