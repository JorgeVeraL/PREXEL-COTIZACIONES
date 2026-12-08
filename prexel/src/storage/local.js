// LocalStorage: configuración, preferencias, contadores de folio y versión de datos.
export const SCHEMA_VERSION = 1;
const K = { settings: 'prexel.settings', prefs: 'prexel.prefs', counters: 'prexel.counters', meta: 'prexel.meta' };

export const DEFAULT_SETTINGS = {
  companyName: 'PREXEL TECNOLOGÍAS',
  owner: 'Jorge Vera',
  role: 'Responsable de Soluciones Tecnológicas',
  phone: '',
  email: '',
  address: '',
  rfc: '',
  fiscal: '',
  brandColor: '#0B2545',
  thanks:
    'Gracias por considerar a PREXEL TECNOLOGÍAS para sus necesidades tecnológicas. Estamos comprometidos con ofrecer soluciones profesionales y confiables.',
  defaultConditions: '',
  defaultScope: '',
  defaultPayment: '',
  defaultWarranty: '',
  defaultValidity: 15,
};
export const DEFAULT_PREFS = { lastBackupAt: null };

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Migraciones de datos ligeros. Cada entrada transforma de la versión N a N+1.
const MIGRATIONS = {
  // 1: (data) => ({ ...data, settings: { ...data.settings, nuevoCampo: '' } }),
};
export function migrateData(data, fromVersion) {
  let current = data;
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) if (MIGRATIONS[v]) current = MIGRATIONS[v](current);
  return current;
}

export function loadLocal() {
  const meta = read(K.meta, null);
  let settings = { ...DEFAULT_SETTINGS, ...read(K.settings, {}) };
  let prefs = { ...DEFAULT_PREFS, ...read(K.prefs, {}) };
  if (meta && meta.schemaVersion < SCHEMA_VERSION) {
    ({ settings, prefs } = migrateData({ settings, prefs }, meta.schemaVersion));
  }
  write(K.meta, { schemaVersion: SCHEMA_VERSION, createdAt: meta?.createdAt || new Date().toISOString() });
  return { settings, prefs, counters: read(K.counters, []) };
}

export const saveSettingsLocal = (s) => write(K.settings, s);
export const savePrefsLocal = (p) => write(K.prefs, p);
export const saveCountersLocal = (c) => write(K.counters, c);
export const resetLocal = () => Object.values(K).forEach((k) => localStorage.removeItem(k));
