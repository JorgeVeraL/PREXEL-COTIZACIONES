import { jsPDF } from 'jspdf';
import { formatLong } from '../../utils/dates.js';
import { formatMXN } from '../../utils/format.js';
import { amountToWords } from '../../utils/numberToWords.js';
import { conditionRows } from '../quotes/quoteModel.js';

const W = 210, H = 297, M = 18, CW = W - 2 * M;
const ACCENT = [29, 111, 232];
const INK = [15, 23, 42];
const MUTED = [100, 112, 130];
const LINE = [220, 226, 235];

const rgb = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '') || [0, '0B2545'];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Helvetica estándar de PDF usa codificación WinAnsi: se descartan símbolos fuera de ella (p. ej. emojis).
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfSafe = (s) => String(s ?? '').replace(/\r/g, '').replace(/[^\n\t\x20-\x7E\xA0-\xFF]/g, (c) => (WIN_EXTRA.includes(c) ? c : ''));

// Convierte el logotipo (PNG, JPG o SVG) a PNG para incrustarlo conservando proporción y transparencia.
export function rasterizeLogo(dataUrl, maxSide = 1400) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w0 = img.naturalWidth || 400, h0 = img.naturalHeight || 160;
      const k = Math.min(1, maxSide / Math.max(w0, h0));
      const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve({ dataUrl: canvas.toDataURL('image/png'), w, h });
    };
    img.onerror = () => reject(new Error('No se pudo leer el logotipo.'));
    img.src = dataUrl;
  });
}

export async function buildPDF(q, s, logo) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  doc.setProperties({ title: `Cotización ${q.folio}`, subject: q.serviceName, author: s.companyName, creator: 'PREXEL COTIZACIONES' });
  const brand = rgb(s.brandColor);
  let y = M;
  const color = (c) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (style = 'normal', size = 10) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const lineH = (size) => size * 0.3528 * 1.45;
  const wrap = (text, width) => pdfSafe(text).split('\n').flatMap((p) => (p.trim() ? doc.splitTextToSize(p, width) : ['']));

  const newPage = () => {
    doc.addPage();
    font('bold', 8); color(MUTED);
    doc.text(pdfSafe(s.companyName), M, 11);
    doc.text(q.folio, W - M, 11, { align: 'right' });
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, 14, W - M, 14);
    y = M + 6;
  };
  const ensure = (h) => { if (y + h > H - 18) newPage(); };

  const paragraph = (text, { size = 10, style = 'normal', c = INK, x = M, width = CW, gap = 0 } = {}) => {
    font(style, size); color(c);
    const lh = lineH(size);
    for (const line of wrap(text, width)) { ensure(lh); font(style, size); color(c); doc.text(line, x, y + lh * 0.75); y += lh; }
    y += gap;
  };
  const heading = (t) => {
    ensure(16);
    doc.setFillColor(...ACCENT); doc.rect(M, y, 1.2, 5, 'F');
    font('bold', 11); color(brand); doc.text(pdfSafe(t), M + 4, y + 4);
    y += 9;
  };
  const rows = (list) => {
    for (const [k, v] of list) {
      font('normal', 9.5);
      const lines = wrap(v, CW - 46);
      const lh = lineH(9.5);
      ensure(lh * Math.min(lines.length, 2) + 2);
      font('normal', 9); color(MUTED); doc.text(pdfSafe(k), M, y + lh * 0.75);
      lines.forEach((line, i) => { if (i && y + lh > H - 18) newPage(); font('normal', 9.5); color(INK); doc.text(line, M + 46, y + lh * 0.75); y += lh; });
      y += 1.6;
    }
    y += 3;
  };

  // Encabezado
  let leftBottom = y;
  if (logo) {
    try {
      const r = await rasterizeLogo(logo.dataUrl);
      const maxW = 56, maxH = 22;
      const k = Math.min(maxW / r.w, maxH / r.h);
      doc.addImage(r.dataUrl, 'PNG', M, y, r.w * k, r.h * k, undefined, 'FAST');
      leftBottom = y + r.h * k + 4;
    } catch { /* se continúa sin logotipo */ }
  }
  font('bold', logo ? 12 : 17); color(brand);
  const nameLines = doc.splitTextToSize(pdfSafe(s.companyName), 92);
  nameLines.forEach((l, i) => doc.text(l, M, leftBottom + 5 + i * 6));
  leftBottom += 5 + nameLines.length * 6;

  const rx = W - M;
  font('bold', 22); color(brand); doc.text('COTIZACIÓN', rx, y + 7, { align: 'right' });
  let my = y + 15;
  [['Folio', q.folio, true], ['Fecha de emisión', formatLong(q.issueDate)], ['Vigente hasta', formatLong(q.dueDate)]].forEach(([k, v, strong]) => {
    font('normal', 8.5); color(MUTED); doc.text(k, rx - 70, my);
    font(strong ? 'bold' : 'normal', 9.5); color(INK); doc.text(pdfSafe(v), rx, my, { align: 'right' });
    my += 5.2;
  });
  y = Math.max(leftBottom, my) + 3;
  doc.setDrawColor(...ACCENT); doc.setLineWidth(0.7); doc.line(M, y, W - M, y);
  y += 9;

  // Cliente
  heading('Cliente');
  rows([['Nombre', q.clientName], ['Teléfono', q.clientPhone], ['Correo electrónico', q.clientEmail], ['Dirección', q.clientAddress]].filter(([, v]) => v));

  // Servicio
  heading('Descripción del servicio');
  paragraph(q.serviceName, { size: 12, style: 'bold', gap: 1.5 });
  paragraph(q.description, { size: 10, gap: 3 });
  if (q.scope) {
    paragraph('Alcance del servicio', { size: 9.5, style: 'bold', c: brand, gap: 0.5 });
    paragraph(q.scope, { size: 10, gap: 3 });
  }
  y += 3;

  // Importe total
  const words = wrap(amountToWords(q.amount), CW - 20);
  const boxH = 38 + words.length * 4.6;
  ensure(boxH + 6);
  doc.setFillColor(...brand); doc.roundedRect(M, y, CW, boxH, 2.5, 2.5, 'F');
  doc.setFillColor(...ACCENT); doc.rect(M, y + 6, 1.6, boxH - 12, 'F');
  font('bold', 8.5); color([190, 205, 230]); doc.text('INVERSIÓN TOTAL', M + 10, y + 11, { charSpace: 0.6 });
  font('bold', 25); color([255, 255, 255]); doc.text(pdfSafe(formatMXN(q.amount)), M + 10, y + 24);
  font('normal', 9.5); color([210, 222, 242]);
  words.forEach((l, i) => doc.text(l, M + 10, y + 32 + i * 4.6));
  y += boxH + 9;

  // Condiciones
  const cond = conditionRows(q);
  if (cond.length) { heading('Condiciones comerciales'); rows(cond); }

  // Cierre
  const contact = [s.phone, s.email, s.address].filter(Boolean);
  const fiscal = [s.rfc && `RFC: ${s.rfc}`, s.fiscal].filter(Boolean);
  const thanks = s.thanks ? wrap(s.thanks, CW) : [];
  const contactLines = [...contact, ...fiscal].length ? wrap([...contact, ...fiscal].join('   |   '), CW) : [];
  const footH = 8 + thanks.length * 4.6 + 22 + contactLines.length * 4;
  ensure(footH);
  y = Math.max(y + 6, H - 18 - footH);
  doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, y, W - M, y);
  y += 5;
  if (thanks.length) { font('italic', 9.5); color(MUTED); thanks.forEach((l) => { doc.text(l, M, y + 3); y += 4.6; }); y += 4; }
  font('bold', 11); color(brand); doc.text(pdfSafe(s.companyName), M, y + 3); y += 5.5;
  font('normal', 10); color(INK);
  if (s.owner) { doc.text(pdfSafe(s.owner), M, y + 3); y += 5; }
  if (s.role) { font('normal', 9.5); color(MUTED); doc.text(pdfSafe(`${s.role}.`), M, y + 3); y += 6; }
  font('normal', 8); color(MUTED);
  contactLines.forEach((l) => { doc.text(l, M, y + 3); y += 4; });

  // Numeración de páginas
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); font('normal', 7.5); color(MUTED);
    doc.text(`${q.folio}  ·  Página ${i} de ${n}`, W / 2, H - 9, { align: 'center' });
  }
  return doc;
}

export async function buildPDFBlob(q, s, logo) {
  return (await buildPDF(q, s, logo)).output('blob');
}
