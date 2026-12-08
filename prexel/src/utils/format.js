export const formatNumber = (n) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// $2,500.00 MXN
export const formatMXN = (n) => `$${formatNumber(n)} MXN`;

// Acepta "2500", "2,500.50", "$2,500.00 MXN". Devuelve NaN si no es válido.
export function parseAmount(text) {
  const clean = String(text ?? '').replace(/mxn|\$|\s/gi, '').replace(/,/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return NaN;
  return Math.round(parseFloat(clean) * 100) / 100;
}

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export const formatFolio = (year, seq) => `PREX-${year}-${String(seq).padStart(3, '0')}`;
export const parseFolio = (folio) => {
  const m = /^PREX-(\d{4})-(\d{3,})$/.exec(folio || '');
  return m ? { year: Number(m[1]), seq: Number(m[2]) } : null;
};

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export function fileSafe(text, fallback = 'Cliente') {
  const s = String(text || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return s || fallback;
}
export const quoteFileName = (q, ext) => `Cotizacion_${q.folio}_${fileSafe(q.clientName)}.${ext}`;

// Suma simple y estable para verificar integridad de respaldos (cyrb53).
export function checksum(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
