import { useState } from 'react';
import { useStore } from '../../state/AppStore.jsx';
import { useToast } from '../../components/Feedback.jsx';
import { downloadPDF, downloadPNG, printQuote, shareQuote } from './exporters.jsx';
import { copyText } from '../../utils/download.js';
import { formatMXN } from '../../utils/format.js';

// Acciones de exportación compartidas por la vista previa y el historial.
export function useExport() {
  const { settings, logo } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  const run = (name, okMsg, fn) => async (q) => {
    if (busy) return;
    setBusy(name);
    try {
      const res = await fn(q, settings, logo);
      if (res === false) toast('Este dispositivo no permite compartir archivos. Descárguelo y envíelo desde su aplicación.', 'info');
      else if (okMsg) toast(okMsg);
    } catch (err) {
      toast(`No se pudo completar la acción: ${err.message || 'error desconocido'}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    pdf: run('pdf', 'PDF generado.', downloadPDF),
    png: run('png', 'Imagen PNG generada.', downloadPNG),
    print: run('print', null, printQuote),
    share: (q, kind) => run('share', null, (a, b, c) => shareQuote(a, b, c, kind))(q),
    copyAmount: async (q) => {
      try { await copyText(formatMXN(q.amount)); toast('Importe copiado.'); } catch { toast('No se pudo copiar el importe.', 'error'); }
    },
  };
}
