import { useRef, useState } from 'react';
import { AlertTriangle, Download, FileJson, Upload } from 'lucide-react';
import { useStore } from '../../state/AppStore.jsx';
import { useConfirm, useToast } from '../../components/Feedback.jsx';
import { Button, PageHeader } from '../../components/ui.jsx';
import { buildBackup, mergeWithBackup, replaceWithBackup, validateBackup } from './backup.js';
import { formatDateTime } from '../../utils/dates.js';
import { downloadBlob } from '../../utils/download.js';

export default function BackupPage() {
  const store = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const input = useRef(null);
  const [check, setCheck] = useState(null);
  const [mode, setMode] = useState('merge');
  const [busy, setBusy] = useState(false);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 200 * 1024 * 1024) return setCheck({ name: file.name, ok: false, errors: ['El archivo es demasiado grande.'] });
    setCheck({ name: file.name, ...validateBackup(await file.text()) });
  };

  const doImport = async () => {
    const local = { quotes: store.quotes, clients: store.clients, logo: store.logo, settings: store.settings, counters: store.counters };
    const replace = mode === 'replace';
    const ok = await confirm(replace
      ? { title: 'Reemplazar todos los datos', message: 'Se sustituirán TODAS las cotizaciones, clientes, configuración y logotipo actuales por los del respaldo. Antes se descargará un respaldo de seguridad de tus datos actuales.', confirmText: 'Reemplazar datos', danger: true }
      : { title: 'Combinar con el respaldo', message: 'Se agregarán las cotizaciones y clientes que no existan en este equipo. No se modificará ni se borrará nada de lo actual.', confirmText: 'Combinar datos' });
    if (!ok) return;
    setBusy(true);
    try {
      if (replace && (local.quotes.length || local.clients.length)) {
        const { backup, filename } = buildBackup({ ...store });
        downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), filename.replace('.json', '_antes-de-importar.json'));
      }
      const result = replace ? replaceWithBackup(local, check.backup) : mergeWithBackup(local, check.backup);
      await store.applyImport(result);
      const { addedQuotes, skippedQuotes, addedClients } = result.stats;
      toast(`Respaldo importado: ${addedQuotes} cotizaciones y ${addedClients} clientes agregados${skippedQuotes ? `; ${skippedQuotes} ya existían` : ''}.`);
      setCheck(null);
    } catch (err) {
      toast(`No se pudo importar: ${err.message}`, 'error');
    } finally { setBusy(false); }
  };

  const last = store.prefs?.lastBackupAt;
  return (
    <div className="page">
      <PageHeader title="Respaldos y recuperación" subtitle="Tu información vive solo en este equipo. El respaldo es tu protección." />
      <div className="callout warn"><AlertTriangle size={20} aria-hidden="true" /><p><strong>Haz respaldos periódicos.</strong> Si se borran los datos del navegador, se formatea el equipo o se pierde el dispositivo, solo podrás recuperar tu información con un respaldo. Guarda una copia fuera de este equipo (USB, correo o tu nube personal).</p></div>

      <section className="form-section">
        <h2>Exportar respaldo</h2>
        <p className="section-note">Incluye cotizaciones, clientes, configuración, logotipo, preferencias, contadores de folio y estados.</p>
        <div className="row">
          <Button variant="primary" icon={Download} onClick={() => { store.exportBackup(); toast('Respaldo descargado.'); }}>Descargar respaldo</Button>
          <span className="muted">{last ? `Último respaldo: ${formatDateTime(last)}` : 'Aún no has descargado ningún respaldo.'}</span>
        </div>
        <p className="muted small">{store.quotes.length} cotizaciones · {store.clients.length} clientes</p>
      </section>

      <section className="form-section">
        <h2>Importar respaldo</h2>
        <p className="section-note">Selecciona un archivo PREXEL_RESPALDO_*.json. Primero se valida y verás un resumen antes de confirmar.</p>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={onFile} />
        <Button icon={Upload} onClick={() => input.current.click()}>Seleccionar archivo…</Button>

        {check && !check.ok && (
          <div className="callout danger" role="alert"><AlertTriangle size={20} aria-hidden="true" />
            <div><strong>No se puede importar {check.name}</strong><ul>{check.errors.map((m) => <li key={m}>{m}</li>)}</ul></div></div>
        )}
        {check?.ok && (
          <div className="panel import-sum">
            <h3><FileJson size={18} aria-hidden="true" /> {check.name}</h3>
            <p>Respaldo creado el {formatDateTime(check.summary.exportedAt)}. Verificación de integridad correcta.</p>
            <ul className="sum-list">
              <li><strong>{check.summary.quotes}</strong> cotizaciones</li>
              <li><strong>{check.summary.clients}</strong> clientes</li>
              <li>Logotipo: <strong>{check.summary.hasLogo ? 'incluido' : 'no incluido'}</strong></li>
              <li>Configuración empresarial y contadores de folio</li>
            </ul>
            <fieldset className="radios">
              <legend>¿Cómo quieres importarlo?</legend>
              <label><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> <span><strong>Combinar</strong> (recomendado): agrega lo que falta y conserva todo lo actual.</span></label>
              <label><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> <span><strong>Reemplazar todo</strong>: deja este equipo idéntico al respaldo. Ideal para recuperar en otro equipo.</span></label>
            </fieldset>
            <div className="form-actions"><Button onClick={() => setCheck(null)}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={doImport}>Importar respaldo</Button></div>
          </div>
        )}
      </section>
    </div>
  );
}
