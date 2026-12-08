// Pruebas de las utilidades críticas: node scripts/selftest.mjs
import assert from 'node:assert/strict';
import { amountToWords } from '../src/utils/numberToWords.js';
import { parseAmount, formatMXN, formatFolio, parseFolio, fileSafe, checksum } from '../src/utils/format.js';
import { addDaysISO, formatLong } from '../src/utils/dates.js';

const cases = [
  [2500, 'Dos mil quinientos pesos 00/100 M.N.'],
  [4600, 'Cuatro mil seiscientos pesos 00/100 M.N.'],
  [1, 'Un peso 00/100 M.N.'],
  [21, 'Veintiún pesos 00/100 M.N.'],
  [31, 'Treinta y un pesos 00/100 M.N.'],
  [100, 'Cien pesos 00/100 M.N.'],
  [101, 'Ciento un pesos 00/100 M.N.'],
  [1000, 'Mil pesos 00/100 M.N.'],
  [21000, 'Veintiún mil pesos 00/100 M.N.'],
  [1250.5, 'Mil doscientos cincuenta pesos 50/100 M.N.'],
  [999.99, 'Novecientos noventa y nueve pesos 99/100 M.N.'],
  [1000000, 'Un millón de pesos 00/100 M.N.'],
  [2000000, 'Dos millones de pesos 00/100 M.N.'],
  [1500000, 'Un millón quinientos mil pesos 00/100 M.N.'],
  [21000000, 'Veintiún millones de pesos 00/100 M.N.'],
  [16, 'Dieciséis pesos 00/100 M.N.'],
  [0.5, 'Cero pesos 50/100 M.N.'],
];
for (const [n, w] of cases) assert.equal(amountToWords(n), w, `amountToWords(${n})`);

assert.equal(formatMXN(2500), '$2,500.00 MXN');
assert.equal(parseAmount('$2,500.50 MXN'), 2500.5);
assert.ok(Number.isNaN(parseAmount('abc')));
assert.ok(Number.isNaN(parseAmount('12.345')));
assert.equal(formatFolio(2026, 1), 'PREX-2026-001');
assert.equal(formatFolio(2026, 1234), 'PREX-2026-1234');
assert.deepEqual(parseFolio('PREX-2026-012'), { year: 2026, seq: 12 });
assert.equal(parseFolio('X-1'), null);
assert.equal(fileSafe('José Pérez & Hijos, S.A.'), 'Jose_Perez_Hijos_S_A');
assert.equal(addDaysISO('2026-12-25', 15), '2027-01-09');
assert.equal(formatLong('2026-12-07'), '07 de diciembre de 2026');
assert.equal(checksum('abc'), checksum('abc'));
assert.notEqual(checksum('abc'), checksum('abd'));
console.log(`OK: ${cases.length} importes en letras y utilidades verificadas.`);
