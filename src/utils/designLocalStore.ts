import type { DesignProjectRecord } from '../types/ecosystem';

const DB_NAME = 'idea_design_local_v1';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_SNAPSHOTS = 'snapshots';

export interface LocalDesignSnapshot {
  id: string;
  projectId: string;
  savedAt: number;
  fabricJson: Record<string, unknown>;
  thumbnailDataUrl?: string;
}

function openDesignDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const snapStore = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
        snapStore.createIndex('projectId', 'projectId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB'));
  });
}

export async function saveLocalDesignProject(project: DesignProjectRecord): Promise<void> {
  try {
    const db = await openDesignDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(project);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op when browser restricts storage (e.g. private iframe)
  }
}

export async function listLocalDesignProjects(): Promise<DesignProjectRecord[]> {
  try {
    const db = await openDesignDb();
    const list = await new Promise<DesignProjectRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve((req.result as DesignProjectRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export async function deleteLocalDesignProject(projectId: string): Promise<void> {
  try {
    const db = await openDesignDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function saveLocalDesignSnapshot(
  projectId: string,
  fabricJson: Record<string, unknown>,
  thumbnailDataUrl?: string
): Promise<LocalDesignSnapshot | null> {
  try {
    const db = await openDesignDb();
    const snap: LocalDesignSnapshot = {
      id: `${projectId}_${Date.now()}`,
      projectId,
      savedAt: Date.now(),
      fabricJson,
      thumbnailDataUrl,
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put(snap);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Keep last 12 local snapshots per project
    const existing = await listLocalDesignSnapshots(projectId);
    if (existing.length > 12) {
      const toRemove = existing.slice(12);
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
        const store = tx.objectStore(STORE_SNAPSHOTS);
        for (const item of toRemove) {
          store.delete(item.id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    db.close();
    return snap;
  } catch {
    return null;
  }
}

export async function listLocalDesignSnapshots(projectId: string): Promise<LocalDesignSnapshot[]> {
  try {
    const db = await openDesignDb();
    const list = await new Promise<LocalDesignSnapshot[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const idx = tx.objectStore(STORE_SNAPSHOTS).index('projectId');
      const req = idx.getAll(IDBKeyRange.only(projectId));
      req.onsuccess = () => resolve((req.result as LocalDesignSnapshot[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}
