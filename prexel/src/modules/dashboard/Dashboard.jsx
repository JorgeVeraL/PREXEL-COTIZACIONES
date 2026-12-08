import { AlertTriangle, DatabaseBackup, FilePlus2, FileText, History, Users } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { Button, StatusBadge } from '../../components/ui.jsx';
import { effectiveStatus } from '../quotes/quoteModel.js';
import { formatShort, daysBetween, todayISO } from '../../utils/dates.js';
import { formatMXN } from '../../utils/format.js';

export default function Dashboard({ go }) {
  const { quotes, settings, logo, prefs } = useStore();
  const st = quotes.map(effectiveStatus);
  const count = (...s) => st.filter((x) => s.includes(x)).length;
  const stats = [
    ['Cotizaciones', quotes.length], ['Aceptadas', count('aceptada')],
    ['Pendientes', count('borrador', 'enviada')], ['Vencidas', count('vencida')],
  ];
  const recent = [...quotes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const last = prefs?.lastBackupAt;
  const staleBackup = quotes.length > 0 && (!last || daysBetween(last.slice(0, 10), todayISO()) > 30);

  return (
    <div className="page page-wide">
      <section className="welcome">
        <div>
          <p className="welcome-kicker">{logo ? <img src={logo.dataUrl} alt="" /> : null}</p>
          <h1>Bienvenido a {settings.companyName}</h1>
          <p>Genera cotizaciones profesionales en minutos. Todo se guarda en este equipo.</p>
        </div>
        <Button variant="primary" icon={FilePlus2} className="btn-lg" onClick={() => go('quote')}>Nueva cotización</Button>
      </section>

      {staleBackup && (
        <div className="callout warn"><AlertTriangle size={20} aria-hidden="true" />
          <p>{last ? 'Hace más de 30 días que no respaldas tu información.' : 'Todavía no has respaldado tu información.'} <button className="link strong" onClick={() => go('backup')}>Descargar un respaldo</button></p></div>
      )}

      {quotes.length === 0 ? (
        <section className="first-run">
          <FileText size={36} strokeWidth={1.4} aria-hidden="true" />
          <h2>Crea tu primera cotización</h2>
          <p>Captura el cliente, describe el servicio e indica el importe total. PREXEL asigna el folio, calcula el importe en letras y deja listo el PDF y la imagen para enviar.</p>
          <div className="row"><Button variant="primary" icon={FilePlus2} onClick={() => go('quote')}>Comenzar</Button><Button icon={DatabaseBackup} onClick={() => go('settings')}>Cargar logotipo y datos de la empresa</Button></div>
        </section>
      ) : (
        <>
          <dl className="stat-strip">{stats.map(([k, v]) => (<div key={k}><dd>{v}</dd><dt>{k}</dt></div>))}</dl>
          <section className="block">
            <div className="block-head"><h2>Cotizaciones recientes</h2><Button variant="ghost" onClick={() => go('history')}>Ver historial</Button></div>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Folio</th><th>Cliente</th><th>Servicio</th><th>Fecha</th><th className="num">Importe</th><th>Estado</th></tr></thead>
              <tbody>{recent.map((q) => (
                <tr key={q.id}>
                  <td><button className="link strong" onClick={() => go('quote', { id: q.id, mode: 'view' })}>{q.folio}</button></td>
                  <td>{q.clientName}</td><td className="clip">{q.serviceName}</td><td>{formatShort(q.issueDate)}</td>
                  <td className="num">{formatMXN(q.amount)}</td><td><StatusBadge status={effectiveStatus(q)} /></td>
                </tr>))}</tbody>
            </table></div>
          </section>
        </>
      )}

      <section className="block">
        <h2>Accesos rápidos</h2>
        <div className="quick">
          <button onClick={() => go('quote')}><FilePlus2 size={20} /> Nueva cotización</button>
          <button onClick={() => go('history')}><History size={20} /> Historial</button>
          <button onClick={() => go('clients')}><Users size={20} /> Clientes</button>
          <button onClick={() => go('backup')}><DatabaseBackup size={20} /> Respaldar datos</button>
        </div>
      </section>
    </div>
  );
}
