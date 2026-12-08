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
import { MULTI_ITEM_CONTENT_KEYS } from '../utils/treeHelpers.ts';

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
      type: 'collab:pong';
      ts: number;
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
  tabId: string | null;
  sessionKey: string | null;
  color: string;
  projectId: string | null;
  selectedBlockId: string | null;
  cursor: CollabCursorPosition | null;
  isAlive: boolean;
  lastSeenAt: number;
}

interface LiveRoomState {
  projectId: string;
  project: BuilderProject;
  liveVersion: number;
  revision?: number;
  updatedAt: number;
  updatedBy: CollabActorSummary;
  dirty: boolean;
}

export type CollabAuthUpgradeResult =
  | StoredUserRecord
  | { user: StoredUserRecord; sessionKey?: string | null }
  | null;

export interface CollabHubDeps {
  authenticateUpgrade: (req: http.IncomingMessage) => Promise<CollabAuthUpgradeResult>;
  canAccessProject: (user: StoredUserRecord, projectId: string) => Promise<boolean>;
  canEditProject?: (user: StoredUserRecord, projectId: string) => Promise<boolean>;
  sanitizeProject?: (project: BuilderProject) => BuilderProject;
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
    if (blk.content?.topSlotBlocks?.length) {
      const found = findBlockDeep(blk.content.topSlotBlocks, blockId);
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
    const contentRec = blk.content as Record<string, unknown> | undefined;
    if (contentRec) {
      for (const key of MULTI_ITEM_CONTENT_KEYS) {
        const arr = contentRec[key];
        if (!Array.isArray(arr)) continue;
        for (const item of arr as Array<{ extraBlocks?: BuilderBlock[] }>) {
          if (Array.isArray(item?.extraBlocks) && item.extraBlocks.length > 0) {
            const found = findBlockDeep(item.extraBlocks, blockId);
            if (found) return found;
          }
        }
      }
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
    if (blk.content?.topSlotBlocks?.length) {
      const topRes = replaceBlockDeep(blk.content.topSlotBlocks, blockId, replacement);
      if (topRes.replaced) {
        replaced = true;
        nextBlk = {
          ...nextBlk,
          content: { ...nextBlk.content, topSlotBlocks: topRes.list },
        };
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
    const contentRec = nextBlk.content as Record<string, unknown> | undefined;
    if (contentRec) {
      let itemExtraChanged = false;
      const nextContentRec: Record<string, unknown> = { ...contentRec };
      for (const key of MULTI_ITEM_CONTENT_KEYS) {
        const arr = nextContentRec[key];
        if (!Array.isArray(arr)) continue;
        let arrChanged = false;
        const nextArr = (
          arr as Array<{ extraBlocks?: BuilderBlock[]; [k: string]: unknown }>
        ).map((item) => {
          if (!Array.isArray(item?.extraBlocks) || item.extraBlocks.length === 0) return item;
          const extraRes = replaceBlockDeep(item.extraBlocks, blockId, replacement);
          if (extraRes.replaced) {
            replaced = true;
            arrChanged = true;
            return { ...item, extraBlocks: extraRes.list };
          }
          return item;
        });
        if (arrChanged) {
          itemExtraChanged = true;
          nextContentRec[key] = nextArr;
        }
      }
      if (itemExtraChanged) {
        nextBlk = {
          ...nextBlk,
          content: nextContentRec as BuilderBlock['content'],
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
      const metaObj = clientMeta as
        | { user?: StoredUserRecord; sessionKey?: string | null; tabId?: string | null }
        | StoredUserRecord
        | undefined;
      const user =
        metaObj && 'user' in metaObj && metaObj.user
          ? metaObj.user
          : (metaObj as StoredUserRecord | undefined);
      const sessionKey =
        metaObj && 'sessionKey' in metaObj && typeof metaObj.sessionKey === 'string'
          ? metaObj.sessionKey
          : null;
      const tabId =
        metaObj && 'tabId' in metaObj && typeof metaObj.tabId === 'string' && metaObj.tabId.trim()
          ? metaObj.tabId.trim().slice(0, 80)
          : null;

      if (!user || !user.isActive) {
        ws.close(4001, 'Unauthorized');
        return;
      }

      // Evict any ghost/previous socket from the exact same user + browser tab immediately
      if (tabId) {
        const affectedRooms = new Set<string>();
        for (const existing of Array.from(this.clients)) {
          if (existing.user.id === user.id && existing.tabId === tabId) {
            const prevRoom = existing.projectId;
            const hadCursor = Boolean(existing.cursor);
            existing.cursor = null;
            existing.projectId = null;
            this.clients.delete(existing);
            try {
              existing.ws.terminate();
            } catch {
              // ignore
            }
            if (prevRoom) {
              if (hadCursor) {
                this.broadcastCursorUpdate(prevRoom, existing, null);
              }
              affectedRooms.add(prevRoom);
            }
          }
        }
        for (const roomId of affectedRooms) {
          this.broadcastPresence(roomId);
          this.cleanupRoomIfEmpty(roomId);
        }
      }

      const client: ConnectedCollabClient = {
        connectionId: crypto.randomUUID(),
        ws,
        user,
        tabId,
        sessionKey,
        color: pickPeerColor(user.id),
        projectId: null,
        selectedBlockId: null,
        cursor: null,
        isAlive: true,
        lastSeenAt: Date.now(),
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
        client.lastSeenAt = Date.now();
      });

      ws.on('message', (raw) => {
        client.isAlive = true;
        client.lastSeenAt = Date.now();
        void this.handleClientMessage(client, raw);
      });

      let disconnected = false;
      const handleDisconnect = () => {
        if (disconnected) return;
        disconnected = true;
        const prevProjectId = client.projectId;
        const hadCursor = Boolean(client.cursor);
        client.cursor = null;
        client.projectId = null;
        this.clients.delete(client);
        if (prevProjectId) {
          if (hadCursor) {
            this.broadcastCursorUpdate(prevProjectId, client, null);
          }
          this.broadcastPresence(prevProjectId);
          this.cleanupRoomIfEmpty(prevProjectId);
        }
      };

      ws.on('close', handleDisconnect);
      ws.on('error', handleDisconnect);
    });

    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();
      for (const client of Array.from(this.clients)) {
        const isStale =
          !client.isAlive ||
          client.ws.readyState !== WebSocket.OPEN ||
          now - client.lastSeenAt > 35_000;
        if (isStale) {
          const prevProjectId = client.projectId;
          const hadCursor = Boolean(client.cursor);
          client.cursor = null;
          client.projectId = null;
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
            this.cleanupRoomIfEmpty(prevProjectId);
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
    }, 10_000);
    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  attach(httpServer: http.Server, deps: CollabHubDeps): void {
    this.deps = deps;
    httpServer.on('upgrade', (req, socket, head) => {
      let pathname = '';
      let tabId: string | null = null;
      try {
        const parsed = new URL(req.url || '/', 'http://localhost');
        pathname = parsed.pathname;
        const rawTab = parsed.searchParams.get('tabId');
        tabId = rawTab && rawTab.trim() ? rawTab.trim().slice(0, 80) : null;
      } catch {
        return;
      }
      if (pathname !== '/ws/collab') {
        return;
      }

      void (async () => {
        try {
          const authRes = await deps.authenticateUpgrade(req);
          if (socket.destroyed) return;
          const user =
            authRes && 'user' in authRes ? authRes.user : (authRes as StoredUserRecord | null);
          const sessionKey =
            authRes && 'sessionKey' in authRes && typeof authRes.sessionKey === 'string'
              ? authRes.sessionKey
              : null;
          if (!user || !user.isActive) {
            socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
            socket.destroy();
            return;
          }
          this.wss.handleUpgrade(req, socket, head, (ws) => {
            this.wss.emit('connection', ws, req, { user, sessionKey, tabId });
          });
        } catch {
          try {
            if (!socket.destroyed) {
              socket.write('HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n');
            }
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

    if (parsed.type === 'collab:ping') {
      client.isAlive = true;
      client.lastSeenAt = Date.now();
      sendJson(client.ws, { type: 'collab:pong', ts: client.lastSeenAt });
      return;
    }

    if (parsed.type === 'room:leave') {
      const prev = client.projectId;
      const hadCursor = Boolean(client.cursor);
      client.projectId = null;
      client.selectedBlockId = null;
      client.cursor = null;
      if (prev) {
        if (hadCursor) this.broadcastCursorUpdate(prev, client, null);
        this.broadcastPresence(prev);
        this.cleanupRoomIfEmpty(prev);
      }
      return;
    }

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
          this.cleanupRoomIfEmpty(prev);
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
        this.cleanupRoomIfEmpty(prevProjectId);
      }
      this.broadcastPresence(projectId);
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
      // Manual Save mode: live edits sync in-memory between active peers only;
      // persistence to DB occurs strictly on explicit Save/Publish.
    }
  }

  private cleanupRoomIfEmpty(projectId: string): void {
    const hasPeers = this.getRoomPeers(projectId).length > 0;
    if (hasPeers) return;
    // Discard unsaved in-memory room draft when all peers leave without saving
    this.roomStates.delete(projectId);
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
      };
      if (this.getRoomPeers(record.id).length > 0) {
        this.roomStates.set(record.id, room);
      }
      return room.liveVersion;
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

  disconnectBySessionKey(sessionKey: string): void {
    if (!sessionKey) return;
    const roomsToUpdate = new Set<string>();
    for (const client of Array.from(this.clients)) {
      if (client.sessionKey !== sessionKey) continue;
      const prev = client.projectId;
      const hadCursor = Boolean(client.cursor);
      client.cursor = null;
      client.projectId = null;
      this.clients.delete(client);
      if (prev) {
        if (hadCursor) {
          this.broadcastCursorUpdate(prev, client, null);
        }
        roomsToUpdate.add(prev);
      }
      try {
        client.ws.close(4002, 'Logged out');
      } catch {
        // ignore
      }
    }
    for (const pid of roomsToUpdate) {
      this.broadcastPresence(pid);
      this.cleanupRoomIfEmpty(pid);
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
