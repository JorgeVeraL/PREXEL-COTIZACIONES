// Importe en letras en español (México): "Dos mil quinientos pesos 00/100 M.N."
const UN = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
const DEC = ['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
const CEN = ['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];

const apocope = (s) => s.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');

function below1000(n) {
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts = [];
  if (c) parts.push(CEN[c]);
  if (r) {
    if (r < 30) parts.push(UN[r]);
    else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      parts.push(u ? `${DEC[d]} y ${UN[u]}` : DEC[d]);
    }
  }
  return parts.join(' ');
}

function below1e6(n) {
  const th = Math.floor(n / 1000);
  const u = n % 1000;
  const parts = [];
  if (th) parts.push(th === 1 ? 'mil' : `${apocope(below1000(th))} mil`);
  if (u) parts.push(below1000(u));
  return parts.join(' ');
}

export function integerToWords(n) {
  if (n === 0) return 'cero';
  const millions = Math.floor(n / 1e6);
  const rest = n % 1e6;
  const parts = [];
  if (millions) parts.push(millions === 1 ? 'un millón' : `${apocope(below1e6(millions))} millones`);
  if (rest) parts.push(below1e6(rest));
  return parts.join(' ');
}

export const MAX_AMOUNT = 999999999999.99;

export function amountToWords(amount) {
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_AMOUNT) return '';
  const cents = Math.round(amount * 100);
  const pesos = Math.floor(cents / 100);
  const cc = String(cents % 100).padStart(2, '0');
  let words = integerToWords(pesos);
  let noun = 'pesos';
  if (pesos === 1) noun = 'peso';
  else if (pesos > 0 && pesos % 1e6 === 0) noun = 'de pesos';
  words = apocope(words);
  const text = `${words} ${noun} ${cc}/100 M.N.`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
