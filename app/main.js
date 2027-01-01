/* Rustcrown City als PC-Programm. Startet das Spiel in einem eigenen Fenster, ohne Internet. F11: Vollbild, Alt+F4: beenden. */
const { app, BrowserWindow, Menu, shell } = require('electron'), path = require('path');
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit(); else {
  let w; app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); w = new BrowserWindow({ width: 1440, height: 860, minWidth: 900, minHeight: 560, backgroundColor: '#14101f', title: 'Rustcrown City', icon: path.join(__dirname, 'icon.ico'), show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
    w.once('ready-to-show', () => { w.maximize(); w.show(); }); w.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
    w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); w.webContents.on('will-navigate', e => e.preventDefault());
    w.loadFile(path.join(__dirname, 'rustcrown-city.html'));
  });
  app.on('window-all-closed', () => app.quit());
}
