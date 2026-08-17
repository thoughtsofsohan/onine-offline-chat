const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

let mainWindow;
const wsClients = new Set();

// ----------------------------------------------------
// Native Lightweight Zero-Dependency WebSocket Server (RFC 6455)
// Runs on port 8765 for instant sub-millisecond local/LAN synchronization
// ----------------------------------------------------
function startNativeWebSocketServer(port = 8765) {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ZeroCloud Native WebSocket Bridge Online');
  });

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) {
      socket.destroy();
      return;
    }

    const digest = crypto
      .createHash('sha1')
      .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
      .digest('base64');

    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${digest}`,
      '\r\n'
    ];

    socket.write(headers.join('\r\n'));
    wsClients.add(socket);

    socket.on('data', (buffer) => {
      // Decode WebSocket Frame
      const firstByte = buffer[0];
      const opCode = firstByte & 0x0f;

      if (opCode === 0x08) {
        // Close frame
        wsClients.delete(socket);
        socket.destroy();
        return;
      }

      if (opCode === 0x01) {
        // Text frame
        const secondByte = buffer[1];
        const isMasked = Boolean(secondByte & 0x80);
        let length = secondByte & 0x7f;
        let offset = 2;

        if (length === 126) {
          length = buffer.readUInt16BE(2);
          offset += 2;
        } else if (length === 127) {
          length = Number(buffer.readBigUInt64BE(2));
          offset += 8;
        }

        let payload;
        if (isMasked) {
          const maskingKey = buffer.slice(offset, offset + 4);
          offset += 4;
          payload = Buffer.alloc(length);
          for (let i = 0; i < length; i++) {
            payload[i] = buffer[offset + i] ^ maskingKey[i % 4];
          }
        } else {
          payload = buffer.slice(offset, offset + length);
        }

        const rawText = payload.toString('utf8');

        // Broadcast to all other connected WebSocket clients
        for (const client of wsClients) {
          if (client !== socket && client.writable) {
            sendWebSocketText(client, rawText);
          }
        }
      }
    });

    socket.on('close', () => wsClients.delete(socket));
    socket.on('error', () => wsClients.delete(socket));
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`[ZeroCloud Native WebSocket] Server listening on ws://localhost:${port}`);
  });

  server.on('error', (err) => {
    console.warn(`[ZeroCloud Native WebSocket] Port ${port} in use or unavailable:`, err.message);
  });
}

function sendWebSocketText(socket, text) {
  const payload = Buffer.from(text, 'utf8');
  const length = payload.length;

  let header;
  if (length < 126) {
    header = Buffer.from([0x81, length]);
  } else if (length <= 65535) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(length), 2);
  }

  socket.write(Buffer.concat([header, payload]));
}

// ----------------------------------------------------
// Electron Window Creation
// ----------------------------------------------------
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0d1117',
    titleBarStyle: 'default',
    title: 'ZeroCloud Enterprise - Ephemeral Chat & Local AI',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startNativeWebSocketServer(8765);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for native bridge
ipcMain.handle('get-system-info', async () => {
  return {
    platform: process.platform,
    arch: process.arch,
    nodeVersion: process.versions.node,
    electronVersion: process.versions.electron,
    webSocketPort: 8765,
    isLocalFirst: true
  };
});
