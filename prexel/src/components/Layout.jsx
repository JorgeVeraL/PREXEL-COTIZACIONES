import { useState } from 'react';
import { DatabaseBackup, FilePlus2, History, LayoutDashboard, Menu, Settings, Users, X } from 'lucide-react';
import { useStore } from '../state/AppStore.jsx';

export const NAV = [
  { id: 'dashboard', label: 'Panel principal', icon: LayoutDashboard },
  { id: 'quote', label: 'Nueva cotización', icon: FilePlus2 },
  { id: 'history', label: 'Historial de cotizaciones', icon: History },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'settings', label: 'Configuración empresarial', icon: Settings },
  { id: 'backup', label: 'Respaldos y recuperación', icon: DatabaseBackup },
];

export default function Layout({ route, go, children }) {
  const { settings, logo } = useStore();
  const [open, setOpen] = useState(false);
  const nav = (id) => { setOpen(false); go(id); };
  return (
    <div className="shell">
      <header className="topbar">
        <button className="btn btn-ghost btn-icon" onClick={() => setOpen(true)} aria-label="Abrir menú"><Menu size={22} /></button>
        <strong>PREXEL COTIZACIONES</strong>
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="brand">
          {logo ? <span className="brand-logo"><img src={logo.dataUrl} alt={settings.companyName} /></span> : null}
          <div><strong>{settings.companyName}</strong><span>Cotizaciones</span></div>
          <button className="btn btn-ghost btn-icon close-nav" onClick={() => setOpen(false)} aria-label="Cerrar menú"><X size={20} /></button>
        </div>
        <nav>
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={route.name === id ? 'active' : ''} aria-current={route.name === id ? 'page' : undefined} onClick={() => nav(id)}>
              <Icon size={19} aria-hidden="true" />{label}
            </button>
          ))}
        </nav>
        <p className="side-foot">Funciona sin conexión.<br />Datos guardados solo en este equipo.</p>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
