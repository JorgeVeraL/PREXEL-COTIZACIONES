import { formatLong } from '../../utils/dates.js';
import { formatMXN } from '../../utils/format.js';
import { amountToWords } from '../../utils/numberToWords.js';
import { conditionRows } from './quoteModel.js';

// Documento de la cotización: se usa en la vista previa, en el PNG y en la impresión.
export default function QuoteDocument({ quote: q, settings: s, logo }) {
  const rows = conditionRows(q);
  const clientRows = [['Nombre', q.clientName], ['Teléfono', q.clientPhone], ['Correo electrónico', q.clientEmail], ['Dirección', q.clientAddress]].filter(([, v]) => v);
  const contact = [s.phone, s.email, s.address].filter(Boolean);
  const fiscal = [s.rfc && `RFC: ${s.rfc}`, s.fiscal].filter(Boolean);

  return (
    <article className="qdoc" style={{ '--brand': s.brandColor }}>
      <header className="qd-head">
        <div className="qd-id">
          {logo && <img className="qd-logo" src={logo.dataUrl} alt={s.companyName} />}
          <div className="qd-company">{s.companyName}</div>
        </div>
        <div className="qd-meta">
          <h1>COTIZACIÓN</h1>
          <dl>
            <dt>Folio</dt><dd className="qd-folio">{q.folio}</dd>
            <dt>Fecha de emisión</dt><dd>{formatLong(q.issueDate)}</dd>
            <dt>Vigente hasta</dt><dd>{formatLong(q.dueDate)}</dd>
          </dl>
        </div>
      </header>

      <section className="qd-sec">
        <h2>Cliente</h2>
        <dl className="qd-rows">
          {clientRows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
      </section>

      <section className="qd-sec">
        <h2>Descripción del servicio</h2>
        <p className="qd-project">{q.serviceName}</p>
        <p className="qd-text">{q.description}</p>
        {q.scope && (<><h3>Alcance del servicio</h3><p className="qd-text">{q.scope}</p></>)}
      </section>

      <section className="qd-total" aria-label="Importe total">
        <span className="qd-total-label">INVERSIÓN TOTAL</span>
        <strong>{formatMXN(q.amount)}</strong>
        <span className="qd-total-words">{amountToWords(q.amount)}</span>
      </section>

      {rows.length > 0 && (
        <section className="qd-sec">
          <h2>Condiciones comerciales</h2>
          <dl className="qd-rows">
            {rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
          </dl>
        </section>
      )}

      <footer className="qd-foot">
        {s.thanks && <p className="qd-thanks">{s.thanks}</p>}
        <div className="qd-sign">
          <strong>{s.companyName}</strong>
          {s.owner && <span>{s.owner}</span>}
          {s.role && <span>{s.role}.</span>}
        </div>
        {(contact.length > 0 || fiscal.length > 0) && (
          <p className="qd-contact">{[...contact, ...fiscal].join('   |   ')}</p>
        )}
      </footer>
    </article>
  );
}
