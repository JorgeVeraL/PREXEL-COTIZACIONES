// PREXEL COTIZACIONES – aplicación de escritorio (Windows). 100 % local, sin servidor ni red.
const { app, BrowserWindow, protocol, net, session, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const DIST = path.join(__dirname, '..', 'dist');
const DEV_URL = process.env.ELECTRON_DEV_URL; // solo para desarrollo

// Esquema propio "app://" para servir dist/ con almacenamiento persistente y contexto seguro.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 900, minHeight: 600,
    title: 'PREXEL COTIZACIONES',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#F3F5F8',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadURL(DEV_URL || 'app://prexel/index.html');
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://') && !(DEV_URL && url.startsWith(DEV_URL))) e.preventDefault(); });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.whenReady().then(() => {
    protocol.handle('app', (request) => {
      const { pathname } = new URL(request.url);
      const rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
      const file = path.normalize(path.join(DIST, rel));
      if (!file.startsWith(DIST)) return new Response('Prohibido', { status: 403 });
      return net.fetch(pathToFileURL(file).toString());
    });
    // Bloquea cualquier solicitud de red externa.
    session.defaultSession.webRequest.onBeforeRequest((details, cb) => {
      const ok = /^(app|blob|data|devtools|file|chrome-extension):/.test(details.url) || (DEV_URL && details.url.startsWith(DEV_URL));
      cb({ cancel: !ok });
    });
    createWindow();
    app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
  });
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
}
