import type http from 'node:http';
import crypto from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  AccessRole,
  BuilderBlock,
  BuilderProject,
  ProjectRecord,
  UiAppearanceSettingsConfig,
} from '../types/builder.ts';
import type { StoredUserRecord } from '../db/repository.ts';

export interface CollabCursorPosition {
  xRatio: number;
  yPx: number;
  subPageId: string | null;
  updatedAt: number;
}

export interface CollabPeerInfo {
  connectionId: string;
  userId: string;
  name: string;
  email: string;
  role: AccessRole;
  color: string;
  projectId: string | null;
  selectedBlockId: string | null;
  cursor: CollabCursorPosition | null;
}

export interface CollabActorSummary {
  id: string;
  name: string;
  email: string;
}

export type CollabServerMessage =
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
      peers: CollabPeerInfo[];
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
      type: 'collab:error';
      code: string;
      message: string;
    };

interface ConnectedCollabClient {
  connectionId: string;
  ws: WebSocket;
  user: StoredUserRecord;
  color: string;
  projectId: string | null;
  selectedBlockId: string | null;
  cursor: CollabCursorPosition | null;
  isAlive: boolean;
}

interface LiveRoomState {
  projectId: string;
  project: BuilderProject;
  liveVersion: number;
  revision?: number;
  updatedAt: number;
  updatedBy: CollabActorSummary;
  dirty: boolean;
  persistTimer: ReturnType<typeof setTimeout> | null;
  persistInFlight: boolean;
  pendingPersistAfterFlight: boolean;
}

export interface CollabHubDeps {
  authenticateUpgrade: (req: http.IncomingMessage) => Promise<StoredUserRecord | null>;
  canAccessProject: (user: StoredUserRecord, projectId: string) => Promise<boolean>;
  canEditProject?: (user: StoredUserRecord, projectId: string) => Promise<boolean>;
  sanitizeProject?: (project: BuilderProject) => BuilderProject;
  persistLiveProject?: (
    projectId: string,
    project: BuilderProject,
    actor: CollabActorSummary
  ) => Promise<ProjectRecord | null>;
}

const PEER_PALETTE = [
  '#2563EB',
  '#059669',
  '#EA580C',
  '#7C3AED',
  '#DB2777',
  '#0891B2',
  '#D97706',
];

const LIVE_PERSIST_DEBOUNCE_MS = 750;
const MAX_WS_PAYLOAD_BYTES = 16 * 1024 * 1024; // 16MB for rich collaborative canvas payloads

function pickPeerColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return PEER_PALETTE[hash % PEER_PALETTE.length];
}

function userCanSeeProjectId(user: StoredUserRecord, projectId: string): boolean {
  if (!user.isActive) return false;
  if (user.role === 'super_admin' || user.unitScope === 'all') return true;
  if (Array.isArray(user.unitScope)) return user.unitScope.includes(projectId);
  return false;
}

function userCanEditDefault(user: StoredUserRecord): boolean {
  if (!user.isActive) return false;
  return user.role === 'super_admin' || Boolean(user.permissions?.editor);
}

function sendJson(ws: WebSocket, payload: CollabServerMessage): void {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Abaikan socket yang sedang tertutup
  }
}

function findBlockDeep(blocks: BuilderBlock[] | undefined, blockId: string): BuilderBlock | null {
  if (!Array.isArray(blocks)) return null;
  for (const blk of blocks) {
    if (blk.id === blockId) return blk;
    if (blk.children?.length) {
      const found = findBlockDeep(blk.children, blockId);
      if (found) return found;
    }
    if (blk.content?.actionSheetBlocks?.length) {
      const found = findBlockDeep(blk.content.actionSheetBlocks, blockId);
      if (found) return found;
    }
    if (blk.content?.cardFooterBlocks?.length) {
      const found = findBlockDeep(blk.content.cardFooterBlocks, blockId);
      if (found) return found;
    }
  }
  return null;
}

function replaceBlockDeep(
  blocks: BuilderBlock[] | undefined,
  blockId: string,
  replacement: BuilderBlock
): { list: BuilderBlock[]; replaced: boolean } {
  if (!Array.isArray(blocks)) return { list: [], replaced: false };
  let replaced = false;
  const list = blocks.map((blk) => {
    if (blk.id === blockId) {
      replaced = true;
      return replacement;
    }
    let nextBlk = blk;
    if (blk.children?.length) {
      const childRes = replaceBlockDeep(blk.children, blockId, replacement);
      if (childRes.replaced) {
        replaced = true;
        nextBlk = { ...nextBlk, children: childRes.list };
      }
    }
    if (blk.content?.actionSheetBlocks?.length) {
      const sheetRes = replaceBlockDeep(blk.content.actionSheetBlocks, blockId, replacement);
      if (sheetRes.replaced) {
        replaced = true;
        nextBlk = {
          ...nextBlk,
          content: { ...nextBlk.content, actionSheetBlocks: sheetRes.list },
        };
      }
    }
    if (blk.content?.cardFooterBlocks?.length) {
      const footerRes = replaceBlockDeep(blk.content.cardFooterBlocks, blockId, replacement);
      if (footerRes.replaced) {
        replaced = true;
        nextBlk = {
          ...nextBlk,
          content: { ...nextBlk.content, cardFooterBlocks: footerRes.list },
        };
      }
    }
    return nextBlk;
  });
  return { list, replaced };
}

function findBlockInProject(project: BuilderProject, blockId: string): BuilderBlock | null {
  const inMain = findBlockDeep(project.blocks, blockId);
  if (inMain) return inMain;
  for (const pg of project.pages ?? []) {
    const inPage = findBlockDeep(pg.blocks, blockId);
    if (inPage) return inPage;
  }
  for (const item of project.bottomNavbar?.items ?? []) {
    const inNav = findBlockDeep(item.children, blockId);
    if (inNav) return inNav;
  }
  return null;
}

function tryGraftTouchedBlock(
  baseProject: BuilderProject,
  incomingProject: BuilderProject,
  touchedBlockId: string
): BuilderProject | null {
  const incomingBlock = findBlockInProject(incomingProject, touchedBlockId);
  if (!incomingBlock) return null;

  const mainRes = replaceBlockDeep(baseProject.blocks, touchedBlockId, incomingBlock);
  if (mainRes.replaced) {
    return { ...baseProject, blocks: mainRes.list };
  }

  if (Array.isArray(baseProject.pages) && baseProject.pages.length > 0) {
    let pageReplaced = false;
    const nextPages = baseProject.pages.map((pg) => {
      const res = replaceBlockDeep(pg.blocks, touchedBlockId, incomingBlock);
      if (res.replaced) {
        pageReplaced = true;
        return { ...pg, blocks: res.list };
      }
      return pg;
    });
    if (pageReplaced) {
      return { ...baseProject, pages: nextPages };
    }
  }

  if (baseProject.bottomNavbar?.items?.length) {
    let navReplaced = false;
    const nextItems = baseProject.bottomNavbar.items.map((item) => {
      const res = replaceBlockDeep(item.children, touchedBlockId, incomingBlock);
      if (res.replaced) {
        navReplaced = true;
        return { ...item, children: res.list };
      }
      return item;
    });
    if (navReplaced) {
      return {
        ...baseProject,
        bottomNavbar: { ...baseProject.bottomNavbar, items: nextItems },
      };
    }
  }

  return null;
}

export class CollabHub {
  private readonly wss: WebSocketServer;
  private readonly clients = new Set<ConnectedCollabClient>();
  private readonly roomStates = new Map<string, LiveRoomState>();
  private deps: CollabHubDeps | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD_BYTES });
    this.wss.on('connection', (ws, _req, clientMeta?: unknown) => {
      const user = clientMeta as StoredUserRecord | undefined;
      if (!user || !user.isActive) {
        ws.close(4001, 'Unauthorized');
        return;
      }

      const client: ConnectedCollabClient = {
        connectionId: crypto.randomUUID(),
        ws,
        user,
        color: pickPeerColor(user.id),
        projectId: null,
        selectedBlockId: null,
        cursor: null,
        isAlive: true,
      };
      this.clients.add(client);

      sendJson(ws, {
        type: 'collab:connected',
        self: {
          connectionId: client.connectionId,
          userId: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          color: client.color,
        },
      });

      ws.on('pong', () => {
        client.isAlive = true;
      });

      ws.on('message', (raw) => {
        void this.handleClientMessage(client, raw);
      });

      const handleDisconnect = () => {
        const prevProjectId = client.projectId;
        const hadCursor = Boolean(client.cursor);
        client.cursor = null;
        this.clients.delete(client);
        if (prevProjectId) {
          if (hadCursor) {
            this.broadcastCursorUpdate(prevProjectId, client, null);
          }
          this.broadcastPresence(prevProjectId);
          this.flushRoomIfEmpty(prevProjectId);
        }
      };

      ws.on('close', handleDisconnect);
      ws.on('error', handleDisconnect);
    });

    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        if (!client.isAlive) {
          const prevProjectId = client.projectId;
          const hadCursor = Boolean(client.cursor);
          client.cursor = null;
          this.clients.delete(client);
          try {
            client.ws.terminate();
          } catch {
            // ignore
          }
          if (prevProjectId) {
            if (hadCursor) {
              this.broadcastCursorUpdate(prevProjectId, client, null);
            }
            this.broadcastPresence(prevProjectId);
            this.flushRoomIfEmpty(prevProjectId);
          }
          continue;
        }
        client.isAlive = false;
        try {
          client.ws.ping();
        } catch {
          // ignore
        }
      }
    }, 25_000);
    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  attach(httpServer: http.Server, deps: CollabHubDeps): void {
    this.deps = deps;
    httpServer.on('upgrade', (req, socket, head) => {
      let pathname = '';
      try {
        const parsed = new URL(req.url || '/', 'http://localhost');
        pathname = parsed.pathname;
      } catch {
        return;
      }
      if (pathname !== '/ws/collab') {
        return;
      }

      void (async () => {
        try {
          const user = await deps.authenticateUpgrade(req);
          if (!user || !user.isActive) {
            socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
            socket.destroy();
            return;
          }
          this.wss.handleUpgrade(req, socket, head, (ws) => {
            this.wss.emit('connection', ws, req, user);
          });
        } catch {
          try {
            socket.write('HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n');
          } catch {
            // ignore
          }
          socket.destroy();
        }
      })();
    });
  }

  private async handleClientMessage(client: ConnectedCollabClient, raw: unknown): Promise<void> {
    interface IncomingClientCollabMessage {
      type?: string;
      projectId?: unknown;
      selectedBlockId?: unknown;
      xRatio?: unknown;
      yPx?: unknown;
      subPageId?: unknown;
      project?: unknown;
      baseLiveVersion?: unknown;
      touchedBlockId?: unknown;
    }
    let parsed: IncomingClientCollabMessage | null = null;
    try {
      const text = typeof raw === 'string' ? raw : Buffer.isBuffer(raw) ? raw.toString('utf8') : '';
      if (!text || text.length > MAX_WS_PAYLOAD_BYTES) return;
      parsed = JSON.parse(text) as IncomingClientCollabMessage;
    } catch {
      return;
    }
    if (!parsed || typeof parsed.type !== 'string') return;

    if (parsed.type === 'room:join') {
      const projectId =
        typeof parsed.projectId === 'string' ? parsed.projectId.trim().slice(0, 120) : '';
      const selectedBlockId =
        typeof parsed.selectedBlockId === 'string'
          ? parsed.selectedBlockId.trim().slice(0, 120)
          : null;

      if (!projectId) {
        const prev = client.projectId;
        const hadCursor = Boolean(client.cursor);
        client.projectId = null;
        client.selectedBlockId = null;
        client.cursor = null;
        if (prev) {
          if (hadCursor) this.broadcastCursorUpdate(prev, client, null);
          this.broadcastPresence(prev);
          this.flushRoomIfEmpty(prev);
        }
        return;
      }

      const allowed = this.deps
        ? await this.deps.canAccessProject(client.user, projectId)
        : userCanSeeProjectId(client.user, projectId);
      if (!allowed) {
        sendJson(client.ws, {
          type: 'collab:error',
          code: 'FORBIDDEN',
          message: 'Tidak memiliki akses ke unit usaha ini.',
        });
        return;
      }

      const prevProjectId = client.projectId;
      const hadCursor = Boolean(client.cursor);
      client.projectId = projectId;
      client.selectedBlockId = selectedBlockId;
      if (prevProjectId && prevProjectId !== projectId) {
        client.cursor = null;
        if (hadCursor) this.broadcastCursorUpdate(prevProjectId, client, null);
        this.broadcastPresence(prevProjectId);
        this.flushRoomIfEmpty(prevProjectId);
      }
      this.broadcastPresence(projectId);

      // Immediately sync live in-memory canvas state to newly joined/reconnected client
      const existingRoom = this.roomStates.get(projectId);
      if (existingRoom) {
        sendJson(client.ws, {
          type: 'canvas:synced',
          projectId,
          project: existingRoom.project,
          liveVersion: existingRoom.liveVersion,
          revision: existingRoom.revision,
          updatedAt: existingRoom.updatedAt,
          updatedBy: existingRoom.updatedBy,
        });
      }
      return;
    }

    if (parsed.type === 'block:select') {
      const projectId =
        typeof parsed.projectId === 'string' ? parsed.projectId.trim().slice(0, 120) : '';
      if (!projectId || client.projectId !== projectId) return;
      client.selectedBlockId =
        typeof parsed.selectedBlockId === 'string'
          ? parsed.selectedBlockId.trim().slice(0, 120)
          : null;
      this.broadcastPresence(projectId);
      return;
    }

    if (parsed.type === 'cursor:move') {
      const projectId =
        typeof parsed.projectId === 'string' ? parsed.projectId.trim().slice(0, 120) : '';
      if (!projectId || client.projectId !== projectId) return;
      const rawX = Number(parsed.xRatio);
      const rawY = Number(parsed.yPx);
      if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;
      const xRatio = Math.max(0, Math.min(1, rawX));
      const yPx = Math.max(0, Math.min(100_000, Math.round(rawY)));
      const subPageId =
        typeof parsed.subPageId === 'string' && parsed.subPageId.trim()
          ? parsed.subPageId.trim().slice(0, 120)
          : null;
      const cursor: CollabCursorPosition = {
        xRatio,
        yPx,
        subPageId,
        updatedAt: Date.now(),
      };
      client.cursor = cursor;
      this.broadcastCursorUpdate(projectId, client, cursor);
      return;
    }

    if (parsed.type === 'cursor:leave') {
      const projectId =
        typeof parsed.projectId === 'string' ? parsed.projectId.trim().slice(0, 120) : '';
      if (!projectId || client.projectId !== projectId) return;
      if (client.cursor) {
        client.cursor = null;
        this.broadcastCursorUpdate(projectId, client, null);
      }
      return;
    }

    if (parsed.type === 'canvas:patch') {
      const projectId =
        typeof parsed.projectId === 'string' ? parsed.projectId.trim().slice(0, 120) : '';
      if (!projectId || client.projectId !== projectId) return;

      const canEdit = this.deps?.canEditProject
        ? await this.deps.canEditProject(client.user, projectId)
        : userCanEditDefault(client.user) && userCanSeeProjectId(client.user, projectId);
      if (!canEdit) {
        sendJson(client.ws, {
          type: 'collab:error',
          code: 'FORBIDDEN',
          message: 'Akun Anda tidak memiliki izin mengubah kanvas ini.',
        });
        return;
      }

      if (!parsed.project || typeof parsed.project !== 'object') return;
      const rawProject = parsed.project as BuilderProject;
      const sanitizedProject = this.deps?.sanitizeProject
        ? this.deps.sanitizeProject(rawProject)
        : rawProject;

      const actor: CollabActorSummary = {
        id: client.user.id,
        name: client.user.name,
        email: client.user.email,
      };
      const now = Date.now();
      const baseLiveVersion =
        typeof parsed.baseLiveVersion === 'number' && Number.isFinite(parsed.baseLiveVersion)
          ? parsed.baseLiveVersion
          : null;
      const touchedBlockId =
        typeof parsed.touchedBlockId === 'string' && parsed.touchedBlockId.trim()
          ? parsed.touchedBlockId.trim().slice(0, 120)
          : null;

      let room = this.roomStates.get(projectId);
      let finalProject = sanitizedProject;
      let mergedConcurrently = false;

      if (
        room &&
        baseLiveVersion !== null &&
        baseLiveVersion < room.liveVersion &&
        touchedBlockId
      ) {
        // Concurrent edit within RTT window on a specific block: graft the touched block onto latest room state
        const grafted = tryGraftTouchedBlock(room.project, sanitizedProject, touchedBlockId);
        if (grafted) {
          finalProject = grafted;
          mergedConcurrently = true;
        }
      }

      if (!room) {
        room = {
          projectId,
          project: finalProject,
          liveVersion: 1,
          updatedAt: now,
          updatedBy: actor,
          dirty: true,
          persistTimer: null,
          persistInFlight: false,
          pendingPersistAfterFlight: false,
        };
        this.roomStates.set(projectId, room);
      } else {
        room.project = finalProject;
        room.liveVersion += 1;
        room.updatedAt = now;
        room.updatedBy = actor;
        room.dirty = true;
      }

      const syncPayload: CollabServerMessage = {
        type: 'canvas:synced',
        projectId,
        project: room.project,
        liveVersion: room.liveVersion,
        revision: room.revision,
        updatedAt: room.updatedAt,
        updatedBy: actor,
        sourceConnectionId: mergedConcurrently ? undefined : client.connectionId,
      };

      for (const peer of this.clients) {
        if (peer.ws.readyState !== WebSocket.OPEN || peer.projectId !== projectId) continue;
        if (peer.connectionId === client.connectionId && !mergedConcurrently) {
          sendJson(peer.ws, {
            type: 'canvas:ack',
            projectId,
            liveVersion: room.liveVersion,
            updatedAt: room.updatedAt,
          });
        } else {
          sendJson(peer.ws, syncPayload);
        }
      }

      this.scheduleRoomPersist(room);
    }
  }

  private scheduleRoomPersist(room: LiveRoomState): void {
    if (!this.deps?.persistLiveProject) return;
    if (room.persistTimer) {
      clearTimeout(room.persistTimer);
      room.persistTimer = null;
    }
    room.persistTimer = setTimeout(() => {
      room.persistTimer = null;
      void this.flushRoomPersist(room.projectId);
    }, LIVE_PERSIST_DEBOUNCE_MS);
    if (typeof room.persistTimer.unref === 'function') {
      room.persistTimer.unref();
    }
  }

  private flushRoomIfEmpty(projectId: string): void {
    const hasPeers = this.getRoomPeers(projectId).length > 0;
    if (hasPeers) return;
    const room = this.roomStates.get(projectId);
    if (!room) return;
    if (room.persistTimer) {
      clearTimeout(room.persistTimer);
      room.persistTimer = null;
    }
    if (room.dirty) {
      void this.flushRoomPersist(projectId);
    }
  }

  async flushRoomPersist(projectId: string): Promise<ProjectRecord | null> {
    const room = this.roomStates.get(projectId);
    if (!room || !room.dirty || !this.deps?.persistLiveProject) return null;

    if (room.persistInFlight) {
      room.pendingPersistAfterFlight = true;
      return null;
    }

    room.persistInFlight = true;
    const snapshotVersion = room.liveVersion;
    const snapshotProject = room.project;
    const snapshotActor = room.updatedBy;

    try {
      const savedRecord = await this.deps.persistLiveProject(
        projectId,
        snapshotProject,
        snapshotActor
      );
      if (savedRecord) {
        room.revision = savedRecord.revision;
        if (room.liveVersion === snapshotVersion) {
          room.dirty = false;
        }
      }
      return savedRecord;
    } catch {
      return null;
    } finally {
      room.persistInFlight = false;
      if (room.pendingPersistAfterFlight || room.dirty) {
        room.pendingPersistAfterFlight = false;
        if (room.dirty) {
          this.scheduleRoomPersist(room);
        }
      } else if (this.getRoomPeers(projectId).length === 0) {
        this.roomStates.delete(projectId);
      }
    }
  }

  syncPersistedRoomRecord(record: ProjectRecord, actor: CollabActorSummary): number {
    let room = this.roomStates.get(record.id);
    if (!room) {
      room = {
        projectId: record.id,
        project: record.project,
        liveVersion: 1,
        revision: record.revision,
        updatedAt: record.updatedAt || Date.now(),
        updatedBy: actor,
        dirty: false,
        persistTimer: null,
        persistInFlight: false,
        pendingPersistAfterFlight: false,
      };
      if (this.getRoomPeers(record.id).length > 0) {
        this.roomStates.set(record.id, room);
      }
      return room.liveVersion;
    }

    if (room.persistTimer) {
      clearTimeout(room.persistTimer);
      room.persistTimer = null;
    }
    room.project = record.project;
    room.liveVersion += 1;
    room.revision = record.revision;
    room.updatedAt = record.updatedAt || Date.now();
    room.updatedBy = actor;
    room.dirty = false;
    return room.liveVersion;
  }

  getRoomLiveVersion(projectId: string): number | undefined {
    return this.roomStates.get(projectId)?.liveVersion;
  }

  private getRoomPeers(projectId: string): CollabPeerInfo[] {
    const peers: CollabPeerInfo[] = [];
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN && client.projectId === projectId) {
        peers.push({
          connectionId: client.connectionId,
          userId: client.user.id,
          name: client.user.name,
          email: client.user.email,
          role: client.user.role,
          color: client.color,
          projectId: client.projectId,
          selectedBlockId: client.selectedBlockId,
          cursor: client.cursor,
        });
      }
    }
    return peers;
  }

  private broadcastPresence(projectId: string): void {
    const peers = this.getRoomPeers(projectId);
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN && client.projectId === projectId) {
        sendJson(client.ws, {
          type: 'presence:update',
          projectId,
          peers,
        });
      }
    }
  }

  private broadcastCursorUpdate(
    projectId: string,
    sender: ConnectedCollabClient,
    cursor: CollabCursorPosition | null
  ): void {
    const payload: CollabServerMessage = {
      type: 'cursor:update',
      projectId,
      connectionId: sender.connectionId,
      userId: sender.user.id,
      name: sender.user.name,
      color: sender.color,
      cursor,
    };
    for (const peer of this.clients) {
      if (
        peer.ws.readyState === WebSocket.OPEN &&
        peer.projectId === projectId &&
        peer.connectionId !== sender.connectionId
      ) {
        sendJson(peer.ws, payload);
      }
    }
  }

  broadcastProjectUpdated(
    record: ProjectRecord,
    actor: CollabActorSummary,
    eventType: 'saved' | 'published',
    liveVersion?: number
  ): void {
    const payload: CollabServerMessage = {
      type: 'project:updated',
      projectId: record.id,
      record,
      eventType,
      updatedBy: actor,
      timestamp: Date.now(),
      liveVersion: liveVersion ?? this.roomStates.get(record.id)?.liveVersion,
    };
    for (const client of this.clients) {
      if (
        client.ws.readyState === WebSocket.OPEN &&
        userCanSeeProjectId(client.user, record.id)
      ) {
        sendJson(client.ws, payload);
      }
    }
  }

  broadcastProjectDeleted(projectId: string, actor: CollabActorSummary): void {
    const room = this.roomStates.get(projectId);
    if (room?.persistTimer) {
      clearTimeout(room.persistTimer);
    }
    this.roomStates.delete(projectId);

    const payload: CollabServerMessage = {
      type: 'project:deleted',
      projectId,
      deletedBy: actor,
      timestamp: Date.now(),
    };
    for (const client of this.clients) {
      if (
        client.ws.readyState === WebSocket.OPEN &&
        userCanSeeProjectId(client.user, projectId)
      ) {
        sendJson(client.ws, payload);
        if (client.projectId === projectId) {
          client.projectId = null;
          client.selectedBlockId = null;
          client.cursor = null;
        }
      }
    }
  }

  broadcastAccessUpdated(targetUserId?: string): void {
    const payload: CollabServerMessage = {
      type: 'access:updated',
      targetUserId,
      timestamp: Date.now(),
    };
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        if (!targetUserId || client.user.id === targetUserId) {
          sendJson(client.ws, payload);
        }
      }
    }
  }

  broadcastAppearanceUpdated(settings: UiAppearanceSettingsConfig): void {
    const payload: CollabServerMessage = {
      type: 'appearance:updated',
      settings,
      timestamp: Date.now(),
    };
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        sendJson(client.ws, payload);
      }
    }
  }

  updateConnectedUsers(users: StoredUserRecord[]): void {
    const byId = new Map(users.map((u) => [u.id, u]));
    const roomsToUpdate = new Set<string>();
    for (const client of this.clients) {
      const updated = byId.get(client.user.id);
      if (!updated || !updated.isActive) {
        const prev = client.projectId;
        client.cursor = null;
        this.clients.delete(client);
        if (prev) roomsToUpdate.add(prev);
        try {
          client.ws.close(4003, 'Account updated or disabled');
        } catch {
          // ignore
        }
        continue;
      }
      client.user = updated;
      if (client.projectId && !userCanSeeProjectId(updated, client.projectId)) {
        const prev = client.projectId;
        client.projectId = null;
        client.selectedBlockId = null;
        client.cursor = null;
        roomsToUpdate.add(prev);
        sendJson(client.ws, {
          type: 'collab:error',
          code: 'FORBIDDEN',
          message: 'Akses unit usaha ini telah dicabut oleh administrator.',
        });
      }
    }
    for (const pid of roomsToUpdate) {
      this.broadcastPresence(pid);
    }
  }

  getConnectedCount(): number {
    return this.clients.size;
  }

  close(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    for (const room of this.roomStates.values()) {
      if (room.persistTimer) {
        clearTimeout(room.persistTimer);
        room.persistTimer = null;
      }
    }
    this.roomStates.clear();
    for (const client of this.clients) {
      try {
        client.ws.close();
      } catch {
        // ignore
      }
    }
    this.clients.clear();
    try {
      this.wss.close();
    } catch {
      // ignore
    }
  }
}
