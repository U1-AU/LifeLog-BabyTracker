const { app, BrowserWindow, shell } = require('electron');
const { join } = require('node:path');

let runtime = null;

async function createMainWindow() {
  const { createApp } = await import('../server/main.js');
  const dataDir = join(app.getPath('userData'), '.private');
  runtime = createApp(dataDir, undefined, {
    camera: process.env.LIFELOG_DEMO_CAMERA === '1',
  });

  await new Promise(resolve => runtime.server.listen(0, '127.0.0.1', resolve));
  const { port } = runtime.server.address();
  const baseUrl = `http://127.0.0.1:${port}/`;

  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 360,
    minHeight: 640,
    title: 'LifeLog · Private Family Care',
    icon: join(__dirname, '..', 'public', 'icons', 'icon-512.png'),
    backgroundColor: '#f8f8fc',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('tel:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(baseUrl)) {
      event.preventDefault();
      if (url.startsWith('https://')) shell.openExternal(url);
    }
  });

  await win.loadURL(baseUrl);
}

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  runtime?.server?.close();
  app.quit();
});
