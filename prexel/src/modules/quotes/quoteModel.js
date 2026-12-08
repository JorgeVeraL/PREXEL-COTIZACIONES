import { addDaysISO, todayISO } from '../../utils/dates.js';
import { parseAmount, isEmail } from '../../utils/format.js';
import { MAX_AMOUNT } from '../../utils/numberToWords.js';

export const STATUSES = ['borrador', 'enviada', 'aceptada', 'rechazada', 'vencida'];
export const STATUS_LABEL = { borrador: 'Borrador', enviada: 'Enviada', aceptada: 'Aceptada', rechazada: 'Rechazada', vencida: 'Vencida' };

// Una cotización sin respuesta (borrador o enviada) cuya vigencia terminó se considera vencida.
export function effectiveStatus(q, today = todayISO()) {
  if ((q.status === 'borrador' || q.status === 'enviada') && q.dueDate < today) return 'vencida';
  return q.status;
}

export function blankForm(settings, client) {
  return {
    id: null,
    clientId: client?.id || null,
    clientName: client?.name || '',
    clientPhone: client?.phone || '',
    clientEmail: client?.email || '',
    clientAddress: client?.address || '',
    saveClient: false,
    serviceName: '',
    description: '',
    amountText: '',
    execTime: '',
    notes: '',
    conditions: settings.defaultConditions || '',
    scope: settings.defaultScope || '',
    payment: settings.defaultPayment || '',
    warranty: settings.defaultWarranty || '',
    validityDays: String(settings.defaultValidity || 15),
  };
}

export function formFromQuote(q) {
  return {
    id: q.id, clientId: q.clientId || null, clientName: q.clientName, clientPhone: q.clientPhone || '',
    clientEmail: q.clientEmail || '', clientAddress: q.clientAddress || '', saveClient: false,
    serviceName: q.serviceName, description: q.description, amountText: q.amount.toFixed(2),
    execTime: q.execTime || '', notes: q.notes || '', conditions: q.conditions || '', scope: q.scope || '',
    payment: q.payment || '', warranty: q.warranty || '', validityDays: String(q.validityDays),
  };
}

export function validateForm(f) {
  const e = {};
  if (!f.clientName.trim()) e.clientName = 'Escribe el nombre del cliente o empresa.';
  if (f.clientEmail.trim() && !isEmail(f.clientEmail.trim())) e.clientEmail = 'El correo no parece válido.';
  if (!f.serviceName.trim()) e.serviceName = 'Escribe el nombre del servicio o proyecto.';
  if (!f.description.trim()) e.description = 'Describe el trabajo a realizar.';
  const amount = parseAmount(f.amountText);
  if (!f.amountText.trim()) e.amountText = 'Escribe el importe total.';
  else if (Number.isNaN(amount)) e.amountText = 'Usa solo números, con hasta 2 decimales.';
  else if (amount <= 0) e.amountText = 'El importe debe ser mayor a cero.';
  else if (amount > MAX_AMOUNT) e.amountText = 'El importe es demasiado grande.';
  const v = Number(f.validityDays);
  if (!Number.isInteger(v) || v < 1 || v > 365) e.validityDays = 'Indica de 1 a 365 días.';
  return e;
}

const t = (s) => (s || '').trim();

// Convierte el formulario a un registro de cotización (sin folio ni estado: los asigna el almacén).
export function quoteFields(f) {
  return {
    clientId: f.clientId || null,
    clientName: t(f.clientName), clientPhone: t(f.clientPhone), clientEmail: t(f.clientEmail), clientAddress: t(f.clientAddress),
    serviceName: t(f.serviceName), description: f.description.trim(), amount: parseAmount(f.amountText),
    execTime: t(f.execTime), notes: f.notes.trim(), conditions: f.conditions.trim(), scope: f.scope.trim(),
    payment: f.payment.trim(), warranty: f.warranty.trim(), validityDays: Number(f.validityDays),
  };
}

export const dueDateFor = (issueDate, days) => addDaysISO(issueDate, days);

export const hasConditions = (q) => !!(q.conditions || q.payment || q.warranty || q.execTime || q.notes);

// Líneas "etiqueta / valor" de condiciones comerciales: solo los campos con contenido.
export function conditionRows(q) {
  return [
    ['Condiciones del servicio', q.conditions],
    ['Forma de pago', q.payment],
    ['Garantía', q.warranty],
    ['Tiempo de ejecución', q.execTime],
    ['Observaciones', q.notes],
  ].filter(([, v]) => v && v.trim());
}
