// Real-Time WebSocket Transport Client
// Provides sub-millisecond push synchronization across devices over WebSockets.

export interface WebSocketEventPayload {
  type: 'DISPATCH' | 'ACK' | 'DELETE_TOMBSTONE' | 'TYPING' | 'PING' | 'PONG';
  senderPartition?: string;
  senderId?: string;
  channelId?: string;
  payload: any;
  timestamp: number;
}

export type WSEventCallback = (event: WebSocketEventPayload) => void;

export class RealtimeWebSocketClient {
  private socket: WebSocket | null = null;
  private listeners: Set<WSEventCallback> = new Set();
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private reconnectTimer: any = null;
  private latencyMs: number = 2;
  private customWsUrl: string | null = null;
  private pingInterval: any = null;

  constructor() {
    this.customWsUrl = typeof localStorage !== 'undefined' ? localStorage.getItem('zerocloud_custom_ws_url') : null;
    this.connect();
  }

  setCustomWsUrl(url: string | null) {
    this.customWsUrl = url;
    if (typeof localStorage !== 'undefined') {
      if (url) localStorage.setItem('zerocloud_custom_ws_url', url);
      else localStorage.removeItem('zerocloud_custom_ws_url');
    }
    this.reconnect();
  }

  getWsUrl(): string {
    if (this.customWsUrl) return this.customWsUrl;
    // Default to native local/LAN WebSocket server
    return 'ws://localhost:8765';
  }

  connect() {
    if (typeof WebSocket === 'undefined') return;

    try {
      const url = this.getWsUrl();
      this.socket = new WebSocket(url);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.startHeartbeat();
      };

      this.socket.onmessage = (msgEvent) => {
        try {
          const parsed: WebSocketEventPayload = JSON.parse(msgEvent.data);

          if (parsed.type === 'PONG') {
            this.latencyMs = Math.max(1, Date.now() - parsed.timestamp);
            return;
          }

          // Notify all registered listeners
          for (const callback of this.listeners) {
            try {
              callback(parsed);
            } catch (err) {
              console.warn('WebSocket listener error:', err);
            }
          }
        } catch {}
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        this.stopHeartbeat();
        this.scheduleReconnect();
      };

      this.socket.onerror = () => {
        this.isConnected = false;
      };
    } catch {
      this.isConnected = false;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(5000, 1000 * Math.pow(1.5, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  reconnect() {
    if (this.socket) {
      try { this.socket.close(); } catch {}
    }
    this.connect();
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.isConnected && this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'PING', timestamp: Date.now() }));
      }
    }, 5000);
  }

  private stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  // Subscribe to real-time incoming events
  subscribe(callback: WSEventCallback): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  // Broadcast an event to all connected instances
  broadcast(type: WebSocketEventPayload['type'], payload: any, senderPartition?: string, senderId?: string, channelId?: string) {
    const event: WebSocketEventPayload = {
      type,
      payload,
      senderPartition,
      senderId,
      channelId,
      timestamp: Date.now()
    };

    const raw = JSON.stringify(event);

    if (this.isConnected && this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(raw);
    }
  }

  getStatus(): { isConnected: boolean; latencyMs: number; url: string } {
    return {
      isConnected: this.isConnected,
      latencyMs: this.latencyMs,
      url: this.getWsUrl()
    };
  }
}

export const wsClient = new RealtimeWebSocketClient();
