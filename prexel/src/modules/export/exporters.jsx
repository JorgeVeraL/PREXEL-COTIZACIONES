import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { toPng } from 'html-to-image';
import QuoteDocument from '../quotes/QuoteDocument.jsx';
import { buildPDFBlob } from './pdf.js';
import { downloadBlob, dataUrlToBlob } from '../../utils/download.js';
import { quoteFileName } from '../../utils/format.js';

const DOC_WIDTH = 794; // A4 a 96 dpi

async function waitForAssets(host) {
  await document.fonts?.ready;
  await Promise.all([...host.querySelectorAll('img')].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
}

// Dibuja el documento fuera de pantalla, a tamaño real, para capturarlo sin escalas ni recortes.
async function withOffscreenDoc(q, s, logo, fn) {
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${DOC_WIDTH}px;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(createElement(QuoteDocument, { quote: q, settings: s, logo })));
    await waitForAssets(host);
    return await fn(host.firstElementChild);
  } finally {
    root.unmount();
    host.remove();
  }
}

export async function buildPNGBlob(q, s, logo) {
  return withOffscreenDoc(q, s, logo, async (node) => {
    const dataUrl = await toPng(node, {
      pixelRatio: 3, backgroundColor: '#ffffff', width: DOC_WIDTH, height: node.scrollHeight,
      style: { margin: '0', transform: 'none' },
    });
    return dataUrlToBlob(dataUrl);
  });
}

export const downloadPDF = async (q, s, logo) => downloadBlob(await buildPDFBlob(q, s, logo), quoteFileName(q, 'pdf'));
export const downloadPNG = async (q, s, logo) => downloadBlob(await buildPNGBlob(q, s, logo), quoteFileName(q, 'png'));

export async function printQuote(q, s, logo) {
  const host = document.createElement('div');
  host.id = 'print-host';
  document.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => root.render(createElement(QuoteDocument, { quote: q, settings: s, logo })));
  await waitForAssets(host);
  document.body.classList.add('printing');
  const cleanup = () => {
    document.body.classList.remove('printing');
    root.unmount();
    host.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(() => document.body.classList.contains('printing') && !window.matchMedia('print').matches && cleanup(), 1500);
}

// Comparte el archivo con las opciones del dispositivo. Devuelve false si no es posible.
export async function shareQuote(q, s, logo, kind) {
  const blob = kind === 'pdf' ? await buildPDFBlob(q, s, logo) : await buildPNGBlob(q, s, logo);
  const file = new File([blob], quoteFileName(q, kind), { type: blob.type });
  if (!navigator.canShare || !navigator.canShare({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file], title: `Cotización ${q.folio}`, text: `Cotización ${q.folio} – ${s.companyName}` });
  } catch (e) {
    if (e.name !== 'AbortError') throw e;
  }
  return true;
}
