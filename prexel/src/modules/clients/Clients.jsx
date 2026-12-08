import { useMemo, useState } from 'react';
import { FilePlus2, Pencil, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { useConfirm, useToast } from '../../components/Feedback.jsx';
import { Button, EmptyState, Field, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { effectiveStatus } from '../quotes/quoteModel.js';
import { formatMXN, isEmail } from '../../utils/format.js';
import { formatShort } from '../../utils/dates.js';

const EMPTY = { id: null, name: '', phone: '', email: '', address: '', notes: '' };

function ClientForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState({});
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (!f.name.trim()) x.name = 'Escribe el nombre del cliente.';
    if (f.email.trim() && !isEmail(f.email.trim())) x.email = 'El correo no parece válido.';
    setErr(x);
    if (!Object.keys(x).length) onSave(f);
  };
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>{f.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
      <div className="grid2">
        <Field label="Nombre" error={err.name} className="span-2"><input className="input" value={f.name} onChange={on('name')} autoFocus /></Field>
        <Field label="Teléfono" optional><input className="input" inputMode="tel" value={f.phone} onChange={on('phone')} /></Field>
        <Field label="Correo electrónico" optional error={err.email}><input className="input" type="email" value={f.email} onChange={on('email')} /></Field>
        <Field label="Dirección" optional className="span-2"><input className="input" value={f.address} onChange={on('address')} /></Field>
        <Field label="Notas internas" optional hint="Solo para ti: nunca aparecen en las cotizaciones." className="span-2"><textarea className="input" rows={3} value={f.notes} onChange={on('notes')} /></Field>
      </div>
      <div className="form-actions"><Button onClick={onCancel}>Cancelar</Button><Button variant="primary" type="submit">Guardar cliente</Button></div>
    </form>
  );
}

export default function Clients({ go }) {
  const store = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);

  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return store.clients.filter((c) => !t || [c.name, c.phone, c.email].some((v) => v.toLowerCase().includes(t))).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [store.clients, text]);
  const client = store.clients.find((c) => c.id === selected);
  const related = client ? store.quotes.filter((q) => q.clientId === client.id).sort((a, b) => b.issueDate.localeCompare(a.issueDate)) : [];

  const save = async (f) => {
    const c = await store.saveClient(f);
    setEditing(null); setSelected(c.id);
    toast('Cliente guardado.');
  };
  const remove = async () => {
    const ok = await confirm({ title: 'Eliminar cliente', message: `Se eliminará a ${client.name} del directorio. Sus cotizaciones se conservan en el historial.`, confirmText: 'Eliminar', danger: true });
    if (ok) { await store.deleteClient(client.id); setSelected(null); toast('Cliente eliminado.'); }
  };

  return (
    <div className="page page-wide">
      <PageHeader title="Clientes" subtitle="Directorio local de clientes." actions={<Button variant="primary" icon={UserPlus} onClick={() => { setEditing(EMPTY); setSelected(null); }}>Nuevo cliente</Button>} />
      {!store.clients.length && !editing ? (
        <EmptyState icon={Users} title="Todavía no hay clientes" text="Registra clientes para completar sus datos automáticamente al cotizar." action={<Button variant="primary" icon={UserPlus} onClick={() => setEditing(EMPTY)}>Registrar cliente</Button>} />
      ) : (
        <div className="split">
          <aside className="list-col">
            <label className="search"><Search size={17} aria-hidden="true" /><input className="input" placeholder="Buscar cliente" value={text} onChange={(e) => setText(e.target.value)} aria-label="Buscar cliente" /></label>
            <ul className="client-list">
              {list.map((c) => (
                <li key={c.id}><button className={c.id === selected ? 'active' : ''} onClick={() => { setSelected(c.id); setEditing(null); }}>
                  <strong>{c.name}</strong><span>{[c.phone, c.email].filter(Boolean).join(' · ') || 'Sin datos de contacto'}</span>
                </button></li>
              ))}
              {!list.length && <li className="muted pad">Sin resultados.</li>}
            </ul>
          </aside>
          <section className="detail-col">
            {editing ? (
              <ClientForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
            ) : client ? (
              <div className="panel">
                <div className="panel-head">
                  <h2>{client.name}</h2>
                  <div className="row-actions">
                    <Button icon={FilePlus2} onClick={() => go('quote', { clientId: client.id })}>Nueva cotización</Button>
                    <Button variant="ghost" iconOnly icon={Pencil} aria-label="Editar cliente" title="Editar" onClick={() => setEditing(client)} />
                    <Button variant="ghost" iconOnly icon={Trash2} className="danger-text" aria-label="Eliminar cliente" title="Eliminar" onClick={remove} />
                  </div>
                </div>
                <dl className="kv">
                  {[['Teléfono', client.phone], ['Correo electrónico', client.email], ['Dirección', client.address], ['Notas internas', client.notes]].filter(([, v]) => v).map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
                </dl>
                <h3>Cotizaciones relacionadas</h3>
                {related.length ? (
                  <table className="table compact"><tbody>
                    {related.map((q) => (
                      <tr key={q.id}>
                        <td><button className="link strong" onClick={() => go('quote', { id: q.id, mode: 'view' })}>{q.folio}</button></td>
                        <td className="clip">{q.serviceName}</td><td>{formatShort(q.issueDate)}</td>
                        <td className="num">{formatMXN(q.amount)}</td><td><StatusBadge status={effectiveStatus(q)} /></td>
                      </tr>
                    ))}
                  </tbody></table>
                ) : <p className="muted">Este cliente aún no tiene cotizaciones.</p>}
              </div>
            ) : <div className="panel muted center">Selecciona un cliente para ver sus datos y cotizaciones.</div>}
          </section>
        </div>
      )}
    </div>
  );
}
