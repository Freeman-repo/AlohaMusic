'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('aloha', {
  call: (name, ...args) => ipcRenderer.invoke('api', name, args),
});
