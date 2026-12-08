import { useCallback, useRef, useState } from 'react';
import { useStore } from './state/AppStore.jsx';
import { useConfirm } from './components/Feedback.jsx';
import Layout from './components/Layout.jsx';
import Dashboard from './modules/dashboard/Dashboard.jsx';
import QuoteWorkspace from './modules/quotes/QuoteWorkspace.jsx';
import QuoteHistory from './modules/quotes/QuoteHistory.jsx';
import Clients from './modules/clients/Clients.jsx';
import Settings from './modules/settings/Settings.jsx';
import BackupPage from './modules/backup/BackupPage.jsx';

export default function App() {
  const { ready, error } = useStore();
  const confirm = useConfirm();
  const [route, setRoute] = useState({ name: 'dashboard', params: {}, key: 0 });
  const dirty = useRef(false);
  const setDirty = useCallback((v) => { dirty.current = v; }, []);

  const go = useCallback(async (name, params = {}) => {
    if (dirty.current) {
      const ok = await confirm({ title: 'Cambios sin guardar', message: 'Tienes datos capturados que aún no se guardan. Si sales ahora se perderán.', confirmText: 'Salir sin guardar', cancelText: 'Seguir editando', danger: true });
      if (!ok) return;
      dirty.current = false;
    }
    setRoute((r) => ({ name, params, key: r.key + 1 }));
    window.scrollTo({ top: 0 });
  }, [confirm]);

  if (!ready) return <div className="boot">Abriendo PREXEL COTIZACIONES…</div>;
  if (error) return (
    <div className="boot"><div className="callout danger"><div><strong>No se pudo abrir el almacenamiento local</strong>
      <p>{error}</p><p>Cierra otras ventanas de la aplicación y vuelve a intentarlo. Si usas modo privado del navegador, ábrela en una ventana normal.</p></div></div></div>
  );

  const { name, params, key } = route;
  let view;
  if (name === 'dashboard') view = <Dashboard go={go} />;
  else if (name === 'quote') view = <QuoteWorkspace key={key} quoteId={params.id} mode={params.mode} clientId={params.clientId} go={go} setDirty={setDirty} />;
  else if (name === 'history') view = <QuoteHistory go={go} />;
  else if (name === 'clients') view = <Clients go={go} />;
  else if (name === 'settings') view = <Settings key={key} />;
  else view = <BackupPage />;
  return <Layout route={route} go={go}>{view}</Layout>;
}
