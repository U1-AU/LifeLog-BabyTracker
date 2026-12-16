// Hardened preload bridge — keeps Node primitives isolated from the renderer.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('lifelogPlatform', {
  runtime: 'electron-desktop',
});
