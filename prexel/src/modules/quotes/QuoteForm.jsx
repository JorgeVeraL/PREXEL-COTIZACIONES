import { useMemo, useState } from 'react';
import { ArrowRight, UserCheck } from 'lucide-react';
import { Button, Field } from '../../components/ui.jsx';
import { validateForm } from './quoteModel.js';
import { parseAmount, formatNumber } from '../../utils/format.js';
import { amountToWords } from '../../utils/numberToWords.js';
import { addDaysISO, formatLong, todayISO } from '../../utils/dates.js';

function ClientName({ form, set, clients, error }) {
  const [open, setOpen] = useState(false);
  const q = form.clientName.trim().toLowerCase();
  const matches = useMemo(
    () => (form.clientId ? [] : clients.filter((c) => !q || c.name.toLowerCase().includes(q)).slice(0, 6)),
    [clients, q, form.clientId]
  );
  const pick = (c) => { set({ clientId: c.id, clientName: c.name, clientPhone: c.phone, clientEmail: c.email, clientAddress: c.address, saveClient: false }); setOpen(false); };
  return (
    <Field label="Nombre del cliente o empresa" error={error} className="span-2">
      <div className="combo">
        <input
          className="input" autoComplete="off" value={form.clientName} placeholder="Escribe o elige un cliente registrado"
          onChange={(e) => { set({ clientName: e.target.value, clientId: null }); setOpen(true); }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {open && matches.length > 0 && (
          <ul className="combo-list" role="listbox">
            {matches.map((c) => (
              <li key={c.id} role="option" onMouseDown={() => pick(c)}>
                <strong>{c.name}</strong><span>{[c.phone, c.email].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {form.clientId && <p className="hint linked"><UserCheck size={14} aria-hidden="true" /> Cliente registrado: sus datos se completaron automáticamente.</p>}
    </Field>
  );
}

export default function QuoteForm({ form, setForm, clients, onSubmit, saving, editingFolio }) {
  const [errors, setErrors] = useState({});
  const set = (p) => setForm((f) => ({ ...f, ...p }));
  const on = (k) => (e) => set({ [k]: e.target.value });
  const amount = parseAmount(form.amountText);
  const words = Number.isFinite(amount) && amount > 0 ? amountToWords(amount) : '';
  const days = Number(form.validityDays);
  const due = Number.isInteger(days) && days > 0 ? formatLong(addDaysISO(todayISO(), days)) : '';

  const submit = (e) => {
    e.preventDefault();
    const err = validateForm(form);
    setErrors(err);
    if (Object.keys(err).length) {
      document.getElementById(Object.keys(err)[0] === 'amountText' ? 'amount-input' : '')?.focus();
      document.querySelector('.has-error input, .has-error textarea')?.focus();
      return;
    }
    onSubmit();
  };

  return (
    <form className="qform" onSubmit={submit} noValidate>
      <section className="form-section">
        <h2>Cliente</h2>
        <div className="grid2">
          <ClientName form={form} set={set} clients={clients} error={errors.clientName} />
          <Field label="Teléfono" optional><input className="input" inputMode="tel" value={form.clientPhone} onChange={on('clientPhone')} /></Field>
          <Field label="Correo electrónico" optional error={errors.clientEmail}><input className="input" type="email" value={form.clientEmail} onChange={on('clientEmail')} /></Field>
          <Field label="Dirección o ubicación" optional className="span-2"><input className="input" value={form.clientAddress} onChange={on('clientAddress')} /></Field>
        </div>
        {!form.clientId && form.clientName.trim() && (
          <label className="check"><input type="checkbox" checked={form.saveClient} onChange={(e) => set({ saveClient: e.target.checked })} /> Guardar en mi directorio de clientes</label>
        )}
      </section>

      <section className="form-section">
        <h2>Servicio</h2>
        <div className="grid2">
          <Field label="Nombre del servicio o proyecto" error={errors.serviceName} className="span-2"><input className="input" value={form.serviceName} onChange={on('serviceName')} /></Field>
          <Field label="Descripción detallada del trabajo" error={errors.description} className="span-2"><textarea className="input" rows={7} value={form.description} onChange={on('description')} /></Field>
        </div>
      </section>

      <section className="form-section">
        <h2>Importe</h2>
        <div className="grid2">
          <Field label="Importe total (MXN)" error={errors.amountText} hint="Importe global del servicio. El cliente solo verá este total.">
            <div className="money"><span aria-hidden="true">$</span>
              <input id="amount-input" className="input" inputMode="decimal" placeholder="0.00" value={form.amountText} onChange={on('amountText')}
                onBlur={() => Number.isFinite(amount) && amount > 0 && set({ amountText: formatNumber(amount).replace(/,/g, '') })} />
            </div>
          </Field>
          <div className="words" aria-live="polite">
            <span>Importe en letras</span>
            <p>{words || '—'}</p>
          </div>
          <Field label="Vigencia (días)" error={errors.validityDays} hint={due ? `Vence el ${due}.` : undefined}>
            <input className="input" inputMode="numeric" value={form.validityDays} onChange={on('validityDays')} />
          </Field>
          <Field label="Tiempo estimado de ejecución" optional><input className="input" value={form.execTime} onChange={on('execTime')} placeholder="Ej. 3 días hábiles" /></Field>
        </div>
      </section>

      <section className="form-section">
        <h2>Condiciones comerciales <span className="opt">(opcional)</span></h2>
        <p className="section-note">Solo se incluye en el documento lo que escribas. Puedes dejar valores predeterminados en Configuración.</p>
        <div className="grid2">
          <Field label="Alcance del trabajo" className="span-2"><textarea className="input" rows={3} value={form.scope} onChange={on('scope')} /></Field>
          <Field label="Condiciones del servicio" className="span-2"><textarea className="input" rows={3} value={form.conditions} onChange={on('conditions')} /></Field>
          <Field label="Forma de pago"><textarea className="input" rows={2} value={form.payment} onChange={on('payment')} /></Field>
          <Field label="Garantía"><textarea className="input" rows={2} value={form.warranty} onChange={on('warranty')} /></Field>
          <Field label="Observaciones adicionales" className="span-2"><textarea className="input" rows={2} value={form.notes} onChange={on('notes')} /></Field>
        </div>
      </section>

      <div className="form-bar">
        <p>{editingFolio ? `Editando ${editingFolio}. El folio se conserva.` : 'El folio se asigna automáticamente al revisar la cotización.'}</p>
        <Button variant="primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Revisar vista previa'}<ArrowRight size={17} aria-hidden="true" /></Button>
      </div>
    </form>
  );
}
