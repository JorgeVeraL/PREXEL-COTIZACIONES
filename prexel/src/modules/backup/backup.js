import { checksum, parseFolio } from '../../utils/format.js';
import { SCHEMA_VERSION, migrateData, DEFAULT_SETTINGS } from '../../storage/local.js';
import { todayISO } from '../../utils/dates.js';
import { STATUSES } from '../quotes/quoteModel.js';

export const APP_ID = 'PREXEL_COTIZACIONES';

export function buildBackup({ settings, prefs, counters, clients, quotes, logo }) {
  const data = { settings, prefs, counters, clients, quotes, logo: logo || null };
  const backup = {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: checksum(JSON.stringify(data)),
    data,
  };
  return { backup, filename: `PREXEL_RESPALDO_${todayISO()}.json` };
}

const isStr = (v) => typeof v === 'string';

// Valida estructura e integridad. Devuelve { ok, errors, backup, summary }.
export function validateBackup(text) {
  const errors = [];
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['El archivo no es un JSON válido.'] };
  }
  if (!json || json.app !== APP_ID) return { ok: false, errors: ['Este archivo no es un respaldo de PREXEL COTIZACIONES.'] };
  if (!Number.isInteger(json.schemaVersion)) return { ok: false, errors: ['El respaldo no indica su versión de datos.'] };
  if (json.schemaVersion > SCHEMA_VERSION)
    return { ok: false, errors: ['El respaldo fue creado con una versión más reciente de la aplicación. Actualiza PREXEL COTIZACIONES para importarlo.'] };
  if (!json.data || typeof json.data !== 'object') return { ok: false, errors: ['El respaldo no contiene datos.'] };
  if (checksum(JSON.stringify(json.data)) !== json.checksum)
    return { ok: false, errors: ['El archivo está dañado o fue modificado: la verificación de integridad no coincide.'] };

  const d = migrateData(json.data, json.schemaVersion);
  if (!Array.isArray(d.quotes) || !Array.isArray(d.clients) || !Array.isArray(d.counters)) errors.push('Faltan listas de cotizaciones, clientes o contadores.');
  if (!d.settings || typeof d.settings !== 'object') errors.push('Falta la configuración empresarial.');
  if (errors.length) return { ok: false, errors };

  const ids = new Set();
  const folios = new Set();
  d.quotes.forEach((q, i) => {
    const n = `Cotización ${i + 1}`;
    if (!q || !isStr(q.id) || !q.id) return errors.push(`${n}: sin identificador.`);
    if (ids.has(q.id)) errors.push(`${n}: identificador repetido.`);
    ids.add(q.id);
    if (!parseFolio(q.folio)) errors.push(`${n}: folio inválido.`);
    else if (folios.has(q.folio)) errors.push(`${q.folio}: folio repetido en el archivo.`);
    folios.add(q.folio);
    if (!isStr(q.clientName) || !isStr(q.serviceName) || !isStr(q.description)) errors.push(`${q.folio}: faltan textos obligatorios.`);
    if (!Number.isFinite(q.amount) || q.amount <= 0) errors.push(`${q.folio}: importe inválido.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(q.issueDate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(q.dueDate || '')) errors.push(`${q.folio}: fechas inválidas.`);
    if (!STATUSES.includes(q.status)) errors.push(`${q.folio}: estado inválido.`);
  });
  const cids = new Set();
  d.clients.forEach((c, i) => {
    if (!c || !isStr(c.id) || !isStr(c.name) || !c.name) errors.push(`Cliente ${i + 1}: datos incompletos.`);
    else if (cids.has(c.id)) errors.push(`Cliente ${i + 1}: identificador repetido.`);
    else cids.add(c.id);
  });
  d.counters.forEach((c) => {
    if (!Number.isInteger(c?.year) || !Number.isInteger(c?.last) || c.last < 0) errors.push('Contador de folios inválido.');
  });
  if (d.logo && !(isStr(d.logo.dataUrl) && d.logo.dataUrl.startsWith('data:image/'))) errors.push('El logotipo del respaldo no es una imagen válida.');
  if (errors.length) return { ok: false, errors: errors.slice(0, 8).concat(errors.length > 8 ? [`… y ${errors.length - 8} problemas más.`] : []) };

  const backup = { ...json, data: d };
  return {
    ok: true,
    errors: [],
    backup,
    summary: { exportedAt: json.exportedAt, quotes: d.quotes.length, clients: d.clients.length, hasLogo: !!d.logo, schemaVersion: json.schemaVersion },
  };
}

function mergeCounters(a, b, quotes) {
  const map = new Map();
  [...a, ...b].forEach((c) => map.set(c.year, Math.max(map.get(c.year) || 0, c.last)));
  quotes.forEach((q) => {
    const p = parseFolio(q.folio);
    if (p) map.set(p.year, Math.max(map.get(p.year) || 0, p.seq));
  });
  return [...map].map(([year, last]) => ({ year, last })).sort((x, y) => x.year - y.year);
}

// Reemplazar: el contenido local se sustituye por el del respaldo.
export function replaceWithBackup(local, backup) {
  const d = backup.data;
  return {
    quotes: d.quotes, clients: d.clients, logo: d.logo, settings: { ...DEFAULT_SETTINGS, ...d.settings },
    counters: mergeCounters(local.counters, d.counters, d.quotes), // el contador nunca retrocede
    stats: { addedQuotes: d.quotes.length, skippedQuotes: 0, addedClients: d.clients.length },
  };
}

// Combinar: solo se agrega lo que no existe; nada local se sobrescribe.
export function mergeWithBackup(local, backup) {
  const d = backup.data;
  const qIds = new Set(local.quotes.map((q) => q.id));
  const folios = new Set(local.quotes.map((q) => q.folio));
  const addQ = d.quotes.filter((q) => !qIds.has(q.id) && !folios.has(q.folio));
  const cIds = new Set(local.clients.map((c) => c.id));
  const addC = d.clients.filter((c) => !cIds.has(c.id));
  const quotes = [...local.quotes, ...addQ];
  return {
    quotes, clients: [...local.clients, ...addC],
    logo: local.logo || d.logo,
    settings: local.settings,
    counters: mergeCounters(local.counters, d.counters, quotes),
    stats: { addedQuotes: addQ.length, skippedQuotes: d.quotes.length - addQ.length, addedClients: addC.length },
  };
}
