// Fechas manejadas como texto ISO local (AAAA-MM-DD) para evitar desfases por zona horaria.
const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDaysISO = (s, days) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + Number(days));
  return toISO(d);
};
export const formatLong = (s) => {
  if (!s) return '';
  const [y, m, d] = s.split('-').map(Number);
  return `${pad(d)} de ${MONTHS[m - 1]} de ${y}`;
};
export const formatShort = (s) => {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
};
export const formatDateTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${formatShort(toISO(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
