import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Download, FileImage, Image as ImageIcon, Pencil, Printer, Share2 } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { useToast } from '../../components/Feedback.jsx';
import { Button, PageHeader, StatusBadge } from '../../components/ui.jsx';
import QuoteForm from './QuoteForm.jsx';
import QuoteDocument from './QuoteDocument.jsx';
import { STATUSES, STATUS_LABEL, blankForm, formFromQuote, quoteFields, effectiveStatus } from './quoteModel.js';
import { useExport } from '../export/useExport.js';

const DOC_W = 794;

// Escala el documento A4 al ancho disponible sin alterar su composición.
function ScaledDoc({ children }) {
  const wrap = useRef(null);
  const inner = useRef(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(1123);
  useLayoutEffect(() => {
    const fit = () => {
      const k = Math.min(1, (wrap.current.clientWidth) / DOC_W);
      setScale(k);
      setH(inner.current.offsetHeight * k);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap.current); ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="doc-stage" ref={wrap}>
      <div style={{ height: h, width: DOC_W * scale, margin: '0 auto' }}>
        <div ref={inner} style={{ width: DOC_W, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
    </div>
  );
}

export default function QuoteWorkspace({ quoteId, mode, clientId, go, setDirty }) {
  const store = useStore();
  const toast = useToast();
  const ex = useExport();
  const { settings, logo, clients, quotes } = store;
  const [id, setId] = useState(quoteId || null);
  const [step, setStep] = useState(mode === 'view' ? 'preview' : 'form');
  const saved = id ? quotes.find((q) => q.id === id) : null;
  const [form, setForm] = useState(() => (saved ? formFromQuote(saved) : blankForm(settings, clients.find((c) => c.id === clientId))));
  const [saving, setSaving] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => { setDirty(step === 'form' && dirtyRef.current); return () => setDirty(false); }, [step, setDirty, form]);
  const updateForm = (fn) => { dirtyRef.current = true; setForm(fn); };

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let linkedId = form.clientId;
      if (!linkedId && form.saveClient) {
        const existing = clients.find((c) => c.name.trim().toLowerCase() === form.clientName.trim().toLowerCase());
        const c = existing || await store.saveClient({ name: form.clientName, phone: form.clientPhone, email: form.clientEmail, address: form.clientAddress });
        linkedId = c.id;
        if (!existing) toast('Cliente agregado al directorio.');
      }
      const q = await store.saveQuote({ ...quoteFields(form), clientId: linkedId || null }, id);
      setId(q.id);
      dirtyRef.current = false;
      setDirty(false);
      setStep('preview');
      window.scrollTo({ top: 0 });
    } catch (err) {
      toast(`No se pudo guardar la cotización: ${err.message || 'error'}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (step === 'form') {
    return (
      <div className="page">
        <PageHeader title={saved ? `Editar ${saved.folio}` : 'Nueva cotización'} subtitle="Completa los datos y revisa el documento antes de descargarlo." />
        <QuoteForm form={form} setForm={updateForm} clients={clients} onSubmit={submit} saving={saving} editingFolio={saved?.folio} />
      </div>
    );
  }

  const q = saved;
  if (!q) return null;
  const status = effectiveStatus(q);
  const busy = !!ex.busy;
  return (
    <div className="page page-wide">
      <PageHeader
        title={<>Cotización {q.folio} <StatusBadge status={status} /></>}
        subtitle="Guardada automáticamente en el historial."
        actions={<>
          <Button icon={ArrowLeft} onClick={() => go('history')}>Historial</Button>
          <Button icon={Pencil} onClick={() => { setForm(formFromQuote(q)); dirtyRef.current = false; setStep('form'); }}>Modificar datos</Button>
        </>}
      />
      <div className="preview-bar">
        <Button variant="primary" icon={Download} disabled={busy} onClick={() => ex.pdf(q)}>{ex.busy === 'pdf' ? 'Generando…' : 'Descargar PDF'}</Button>
        <Button variant="primary" icon={ImageIcon} disabled={busy} onClick={() => ex.png(q)}>{ex.busy === 'png' ? 'Generando…' : 'Descargar PNG'}</Button>
        <Button icon={Printer} disabled={busy} onClick={() => ex.print(q)}>Imprimir</Button>
        <Button icon={Copy} onClick={() => ex.copyAmount(q)}>Copiar importe</Button>
        <div className="menu-wrap">
          <Button icon={Share2} disabled={busy} onClick={() => setShareOpen((o) => !o)} aria-expanded={shareOpen}>Compartir</Button>
          {shareOpen && (
            <div className="menu" onMouseLeave={() => setShareOpen(false)}>
              <button onClick={() => { setShareOpen(false); ex.share(q, 'pdf'); }}><Download size={16} /> Compartir PDF</button>
              <button onClick={() => { setShareOpen(false); ex.share(q, 'png'); }}><FileImage size={16} /> Compartir imagen PNG</button>
            </div>
          )}
        </div>
        <label className="status-pick">Estado
          <select className="input" value={status}
            onChange={(e) => store.setQuoteStatus(q.id, e.target.value).then(() => toast(`Estado: ${STATUS_LABEL[e.target.value]}.`))}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
      </div>
      <ScaledDoc><QuoteDocument quote={q} settings={settings} logo={logo} /></ScaledDoc>
    </div>
  );
}
