import { useMemo, useState } from 'react';
import { Copy, Download, Eye, FilePlus2, FileSearch, Image as ImageIcon, Pencil, Printer, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { useConfirm, useToast } from '../../components/Feedback.jsx';
import { Button, EmptyState, PageHeader } from '../../components/ui.jsx';
import { STATUSES, STATUS_LABEL, effectiveStatus } from './quoteModel.js';
import { formatShort } from '../../utils/dates.js';
import { formatMXN } from '../../utils/format.js';
import { useExport } from '../export/useExport.js';

export default function QuoteHistory({ go }) {
  const store = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const ex = useExport();
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [order, setOrder] = useState('desc');

  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return store.quotes
      .filter((q) => !t || q.folio.toLowerCase().includes(t) || q.clientName.toLowerCase().includes(t) || q.serviceName.toLowerCase().includes(t))
      .filter((q) => !status || effectiveStatus(q) === status)
      .filter((q) => (!from || q.issueDate >= from) && (!to || q.issueDate <= to))
      .sort((a, b) => (order === 'desc' ? 1 : -1) * (b.issueDate.localeCompare(a.issueDate) || b.seq - a.seq));
  }, [store.quotes, text, status, from, to, order]);

  const remove = async (q) => {
    const ok = await confirm({ title: 'Eliminar cotización', message: `Se eliminará ${q.folio} de ${q.clientName}. Esta acción no se puede deshacer y el folio no volverá a utilizarse.`, confirmText: 'Eliminar', danger: true });
    if (ok) { await store.deleteQuote(q.id); toast(`${q.folio} eliminada.`); }
  };
  const duplicate = async (q) => {
    const copy = await store.duplicateQuote(q.id);
    toast(`Duplicada como ${copy.folio}.`);
  };

  if (!store.quotes.length) {
    return (
      <div className="page">
        <PageHeader title="Historial de cotizaciones" />
        <EmptyState icon={FileSearch} title="Aún no hay cotizaciones" text="Las cotizaciones que generes aparecerán aquí para consultarlas, editarlas o volver a descargarlas." action={<Button variant="primary" icon={FilePlus2} onClick={() => go('quote')}>Crear cotización</Button>} />
      </div>
    );
  }

  const busy = !!ex.busy;
  return (
    <div className="page page-wide">
      <PageHeader title="Historial de cotizaciones" subtitle={`${list.length} de ${store.quotes.length} cotizaciones`} actions={<Button variant="primary" icon={FilePlus2} onClick={() => go('quote')}>Nueva cotización</Button>} />
      <div className="filters">
        <label className="search"><Search size={17} aria-hidden="true" /><input className="input" placeholder="Buscar por folio, cliente o servicio" value={text} onChange={(e) => setText(e.target.value)} aria-label="Buscar" /></label>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <label className="date-f">Desde<input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="date-f">Hasta<input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <select className="input" value={order} onChange={(e) => setOrder(e.target.value)} aria-label="Ordenar por fecha">
          <option value="desc">Más recientes primero</option>
          <option value="asc">Más antiguas primero</option>
        </select>
      </div>
      {list.length === 0 ? (
        <EmptyState icon={FileSearch} title="Sin resultados" text="Ninguna cotización coincide con los filtros." action={<Button onClick={() => { setText(''); setStatus(''); setFrom(''); setTo(''); }}>Limpiar filtros</Button>} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Folio</th><th>Cliente</th><th>Servicio</th><th>Fecha</th><th className="num">Importe</th><th>Estado</th><th><span className="sr">Acciones</span></th></tr></thead>
            <tbody>
              {list.map((q) => {
                const st = effectiveStatus(q);
                return (
                  <tr key={q.id}>
                    <td><button className="link strong" onClick={() => go('quote', { id: q.id, mode: 'view' })}>{q.folio}</button></td>
                    <td>{q.clientName}</td>
                    <td className="clip" title={q.serviceName}>{q.serviceName}</td>
                    <td>{formatShort(q.issueDate)}</td>
                    <td className="num">{formatMXN(q.amount)}</td>
                    <td>
                      <select className={`status-select st-${st}`} value={st} aria-label={`Estado de ${q.folio}`}
                        onChange={(e) => store.setQuoteStatus(q.id, e.target.value)}>
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Button variant="ghost" iconOnly icon={Eye} title="Consultar" aria-label={`Consultar ${q.folio}`} onClick={() => go('quote', { id: q.id, mode: 'view' })} />
                        <Button variant="ghost" iconOnly icon={Pencil} title="Editar" aria-label={`Editar ${q.folio}`} onClick={() => go('quote', { id: q.id, mode: 'edit' })} />
                        <Button variant="ghost" iconOnly icon={Copy} title="Duplicar" aria-label={`Duplicar ${q.folio}`} onClick={() => duplicate(q)} />
                        <Button variant="ghost" iconOnly icon={Download} title="Descargar PDF" aria-label={`Descargar PDF de ${q.folio}`} disabled={busy} onClick={() => ex.pdf(q)} />
                        <Button variant="ghost" iconOnly icon={ImageIcon} title="Descargar PNG" aria-label={`Descargar PNG de ${q.folio}`} disabled={busy} onClick={() => ex.png(q)} />
                        <Button variant="ghost" iconOnly icon={Printer} title="Imprimir" aria-label={`Imprimir ${q.folio}`} disabled={busy} onClick={() => ex.print(q)} />
                        <Button variant="ghost" iconOnly icon={Trash2} className="danger-text" title="Eliminar" aria-label={`Eliminar ${q.folio}`} onClick={() => remove(q)} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
