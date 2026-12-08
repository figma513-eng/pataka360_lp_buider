import type {
  AccessRole,
  BuilderProject,
  ProjectRecord,
  UiAppearanceSettingsConfig,
} from '../types/builder';

export interface CollabCursorPosition {
  xRatio: number;
  yPx: number;
  subPageId: string | null;
  updatedAt: number;
}

export interface CollabPeer {
  connectionId: string;
  userId: string;
  name: string;
  email: string;
  role: AccessRole;
  color: string;
  projectId: string | null;
  selectedBlockId: string | null;
  cursor?: CollabCursorPosition | null;
}

export interface CollabActorSummary {
  id: string;
  name: string;
  email: string;
}

export interface RemoteCursorEntry {
  connectionId: string;
  userId: string;
  name: string;
  color: string;
  cursor: CollabCursorPosition;
}

export type IncomingCollabEvent =
  | {
      type: 'collab:connected';
      self: {
        connectionId: string;
        userId: string;
        name: string;
        email: string;
        role: AccessRole;
        color: string;
      };
    }
  | {
      type: 'presence:update';
      projectId: string;
      peers: CollabPeer[];
    }
  | {
      type: 'cursor:update';
      projectId: string;
      connectionId: string;
      userId: string;
      name: string;
      color: string;
      cursor: CollabCursorPosition | null;
    }
  | {
      type: 'canvas:synced';
      projectId: string;
      project: BuilderProject;
      liveVersion: number;
      revision?: number;
      updatedAt: number;
      updatedBy: CollabActorSummary;
      sourceConnectionId?: string;
    }
  | {
      type: 'canvas:ack';
      projectId: string;
      liveVersion: number;
      updatedAt: number;
    }
  | {
      type: 'project:updated';
      projectId: string;
      record: ProjectRecord;
      eventType: 'saved' | 'published';
      updatedBy: CollabActorSummary;
      timestamp: number;
      liveVersion?: number;
    }
  | {
      type: 'project:deleted';
      projectId: string;
      deletedBy: CollabActorSummary;
      timestamp: number;
    }
  | {
      type: 'access:updated';
      targetUserId?: string;
      timestamp: number;
    }
  | {
      type: 'appearance:updated';
      settings: UiAppearanceSettingsConfig;
      timestamp: number;
    }
  | {
      type: 'collab:pong';
      ts: number;
    }
  | {
      type: 'collab:error';
      code: string;
      message: string;
    };

export interface CollabClientHandlers {
  onSelfConnected?: (connectionId: string) => void;
  onDisconnected?: () => void;
  onPresenceUpdate?: (projectId: string, peers: CollabPeer[]) => void;
  onCursorUpdate?: (event: Extract<IncomingCollabEvent, { type: 'cursor:update' }>) => void;
  onCanvasSynced?: (event: Extract<IncomingCollabEvent, { type: 'canvas:synced' }>) => void;
  onCanvasAck?: (event: Extract<IncomingCollabEvent, { type: 'canvas:ack' }>) => void;
  onProjectUpdated?: (event: Extract<IncomingCollabEvent, { type: 'project:updated' }>) => void;
  onProjectDeleted?: (event: Extract<IncomingCollabEvent, { type: 'project:deleted' }>) => void;
  onAccessUpdated?: () => void;
  onAppearanceUpdated?: (settings: UiAppearanceSettingsConfig) => void;
  onReconnected?: () => void;
}

interface QueuedCanvasPatch {
  projectId: string;
  project: BuilderProject;
  baseLiveVersion?: number;
  touchedBlockId?: string | null;
}

function getOrCreateCollabTabId(): string {
  if (typeof window === 'undefined') {
    return `tab-${Math.random().toString(36).slice(2, 10)}`;
  }
  const storageKey = 'lynk_collab_tab_id';
  try {
    const existing = window.sessionStorage.getItem(storageKey);
    if (existing && existing.trim()) return existing.trim().slice(0, 80);
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(storageKey, created);
    return created;
  } catch {
    return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export class CollabSocketClient {
  private ws: WebSocket | null = null;
  private disposed = false;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private reconnectDelayMs = 1000;
  private hasConnectedOnce = false;
  private activeProjectId: string | null = null;
  private activeBlockId: string | null = null;
  private pendingPatch: QueuedCanvasPatch | null = null;
  private handlers: CollabClientHandlers;
  private readonly tabId: string;
  private readonly handlePageHideBound: () => void;

  constructor(handlers: CollabClientHandlers) {
    this.handlers = handlers;
    this.tabId = getOrCreateCollabTabId();
    this.handlePageHideBound = () => {
      this.sendRaw({ type: 'room:leave' });
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        try {
          this.ws.close(1000, 'pagehide');
        } catch {
          // ignore
        }
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', this.handlePageHideBound);
      window.addEventListener('beforeunload', this.handlePageHideBound);
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    if (typeof window === 'undefined') return;
    this.pingTimer = window.setInterval(() => {
      if (this.disposed) {
        this.stopPingLoop();
        return;
      }
      this.sendRaw({ type: 'collab:ping' });
    }, 12_000);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  updateHandlers(handlers: CollabClientHandlers): void {
    this.handlers = handlers;
  }

  isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  connect(): void {
    if (this.disposed || typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/collab?tabId=${encodeURIComponent(this.tabId)}`;

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        if (this.disposed || this.ws !== socket) {
          socket.close();
          return;
        }
        const wasReconnect = this.hasConnectedOnce;
        this.hasConnectedOnce = true;
        this.reconnectDelayMs = 1000;
        this.startPingLoop();
        if (this.activeProjectId) {
          this.sendRaw({
            type: 'room:join',
            projectId: this.activeProjectId,
            selectedBlockId: this.activeBlockId,
          });
        }
        if (this.pendingPatch && this.pendingPatch.projectId === this.activeProjectId) {
          const queued = this.pendingPatch;
          this.pendingPatch = null;
          this.sendRaw({
            type: 'canvas:patch',
            projectId: queued.projectId,
            project: queued.project,
            baseLiveVersion: queued.baseLiveVersion,
            touchedBlockId: queued.touchedBlockId ?? null,
          });
        }
        if (wasReconnect) {
          this.handlers.onReconnected?.();
        }
      };

      socket.onmessage = (msg) => {
        if (this.disposed || this.ws !== socket || typeof msg.data !== 'string') return;
        let parsed: IncomingCollabEvent | null = null;
        try {
          parsed = JSON.parse(msg.data) as IncomingCollabEvent;
        } catch {
          return;
        }
        if (!parsed || typeof parsed.type !== 'string') return;

        switch (parsed.type) {
          case 'collab:connected':
            this.handlers.onSelfConnected?.(parsed.self.connectionId);
            break;
          case 'collab:pong':
            break;
          case 'presence:update':
            this.handlers.onPresenceUpdate?.(parsed.projectId, parsed.peers);
            break;
          case 'cursor:update':
            this.handlers.onCursorUpdate?.(parsed);
            break;
          case 'canvas:synced':
            this.handlers.onCanvasSynced?.(parsed);
            break;
          case 'canvas:ack':
            this.handlers.onCanvasAck?.(parsed);
            break;
          case 'project:updated':
            this.handlers.onProjectUpdated?.(parsed);
            break;
          case 'project:deleted':
            this.handlers.onProjectDeleted?.(parsed);
            break;
          case 'access:updated':
            this.handlers.onAccessUpdated?.();
            break;
          case 'appearance:updated':
            if (parsed.settings) {
              this.handlers.onAppearanceUpdated?.(parsed.settings);
            }
            break;
          default:
            break;
        }
      };

      socket.onclose = () => {
        if (this.ws === socket) {
          this.ws = null;
          this.stopPingLoop();
          if (!this.disposed) {
            this.handlers.onDisconnected?.();
            this.scheduleReconnect();
          }
        }
      };

      socket.onerror = () => {
        // onclose handles reconnect
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer !== null || typeof window === 'undefined') return;
    const delay = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(15_000, this.reconnectDelayMs * 2);
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private sendRaw(payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  joinProjectRoom(projectId: string | null, selectedBlockId: string | null): void {
    if (this.activeProjectId !== projectId) {
      this.pendingPatch = null;
    }
    this.activeProjectId = projectId;
    this.activeBlockId = selectedBlockId;
    this.sendRaw({
      type: 'room:join',
      projectId: projectId ?? '',
      selectedBlockId,
    });
  }

  selectBlock(projectId: string | null, selectedBlockId: string | null): void {
    this.activeProjectId = projectId;
    this.activeBlockId = selectedBlockId;
    if (!projectId) return;
    this.sendRaw({
      type: 'block:select',
      projectId,
      selectedBlockId,
    });
  }

  sendCursorMove(
    projectId: string | null,
    cursor: { xRatio: number; yPx: number; subPageId: string | null }
  ): void {
    if (!projectId || this.activeProjectId !== projectId) return;
    this.sendRaw({
      type: 'cursor:move',
      projectId,
      xRatio: cursor.xRatio,
      yPx: cursor.yPx,
      subPageId: cursor.subPageId,
    });
  }

  sendCursorLeave(projectId: string | null): void {
    if (!projectId || this.activeProjectId !== projectId) return;
    this.sendRaw({
      type: 'cursor:leave',
      projectId,
    });
  }

  sendCanvasPatch(
    projectId: string | null,
    project: BuilderProject,
    meta?: { baseLiveVersion?: number; touchedBlockId?: string | null }
  ): boolean {
    if (!projectId || this.activeProjectId !== projectId) return false;
    const sent = this.sendRaw({
      type: 'canvas:patch',
      projectId,
      project,
      baseLiveVersion: meta?.baseLiveVersion,
      touchedBlockId: meta?.touchedBlockId ?? null,
    });
    if (!sent) {
      this.pendingPatch = {
        projectId,
        project,
        baseLiveVersion: meta?.baseLiveVersion,
        touchedBlockId: meta?.touchedBlockId ?? null,
      };
    } else {
      this.pendingPatch = null;
    }
    return sent;
  }

  dispose(): void {
    this.disposed = true;
    this.pendingPatch = null;
    this.stopPingLoop();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.handlePageHideBound);
      window.removeEventListener('beforeunload', this.handlePageHideBound);
    }
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.sendRaw({ type: 'room:leave' });
      try {
        this.ws.close(1000, 'dispose');
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
