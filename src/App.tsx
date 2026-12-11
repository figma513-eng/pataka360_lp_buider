import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar, WorkspacePageId } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { MobileCanvas } from './components/MobileCanvas';
import { RightInspector } from './components/RightInspector';
import { DomainAndAdsModal } from './components/DomainAndAdsModal';
import { WaTrafficDashboardModal } from './components/WaTrafficDashboardModal';
import { BusinessSettingsPage } from './components/BusinessSettingsPage';
import { SystemSettingsPage, SystemTabId } from './components/SystemSettingsPage';
import { WaAndCheckoutPage, WaCheckoutHubTab } from './components/WaAndCheckoutPage';
import { LoginPage } from './components/LoginPage';
import { ImportedPayload, PreviewModal } from './components/Modals';
import { DevicePreviewStudio } from './components/DevicePreviewStudio';
import { DEFAULT_PREVIEW_DEVICE_ID } from './utils/phoneDeviceCatalog';
import { SaveItemTemplateModal } from './components/modals/SaveItemTemplateModal';
import { SaveWebTemplateModal } from './components/modals/SaveWebTemplateModal';
import { SaasOnboardingModal } from './components/modals/SaasOnboardingModal';
import {
  getBlockThemeStatus,
  getDefaultBlockBgForTheme,
  resetBlockThemeToGlobal,
} from './utils/blockThemeHelpers';
import { resolveGlobalCartCheckout } from './utils/cartCheckoutCenter';
import { resolveProjectFlowConfig } from './utils/flowConfig';
import { syncMobileBrowserChrome } from './utils/mobileBrowserChrome';
import {
  AccessRole,
  AccessSettingsConfig,
  AdvanceOptions,
  AuthUser,
  BlockType,
  BottomNavbarConfig,
  BuilderBlock,
  BuilderProject,
  BuilderSubPage,
  PageTheme,
  ProjectAdsConfig,
  ProjectPublishingConfig,
  ProjectRecord,
  SavedItemTemplate,
  SavedItemTemplateTarget,
  SavedWebTemplate,
  ServerSyncState,
  UiAppearanceSettingsConfig,
  ViewportBreakpoint,
  WebTemplateCategory,
  WebTemplateVisibility,
  WhatsappCenterConfig,
  WorkspaceBundle,
} from './types/builder';
import {
  INITIAL_PROJECT,
  PREBUILT_SECTIONS,
  PrebuiltSection,
  createBlock,
  createId,
  createOrderButtonBlock,
  createPlainPngImageBlock,
  createPngImageBlock,
  createSubPage,
  makeSectionHeaderRow,
  resolveBottomNavbar,
} from './data/presets';
import type { ToolBlockPreset } from './utils/dragHelpers';
import {
  cloneBlockDeep,
  copyItemExtraBlocksToAllItems,
  deleteBlockById,
  duplicateBlockById,
  findBlockById,
  insertBlockIntoActionSheet,
  insertBlockIntoCardFooter,
  insertBlocksAtTarget,
  insertBlocksIntoItemSlot,
  insertBlocksIntoTopSlot,
  insertChildIntoContainer,
  moveBlockIntoCardFooter,
  moveBlockInTree,
  moveBlockToBlockZone,
  moveBlockToRootEnd,
  reorderBlockInTree,
  updateBlockById,
} from './utils/treeHelpers';
import {
  deleteSubLayerIndependently,
  findExtractedSubLayer,
  toggleSubLayerLock,
  toggleSubLayerVisibility,
} from './utils/layerStructure';
import { insertFnbBlockKeyNear } from './utils/fnbHelpers';
import { generateProjectHtml } from './utils/htmlExporter';
import { sanitizeBuilderProject } from './utils/htmlSanitizer';
import {
  cloneProjectForNewBusiness,
  createBlankProject,
  createStarterWorkspaceSync,
  downloadTextFile,
  getInitialWorkspaceSync,
  loadWorkspaceScoped,
  normalizeProject,
  saveWorkspaceScoped,
  slugifyFilename,
} from './utils/projectStorage';
import {
  createSavedItemTemplate,
  loadItemTemplates,
  loadItemTemplatesSync,
  saveItemTemplates,
} from './utils/itemTemplateStorage';
import {
  buildWebTemplateSnapshot,
  computeWebTemplateStats,
  instantiateWebTemplateSnapshot,
  parseImportedWebTemplateJson,
} from './utils/webTemplateHelpers';
import {
  createWebTemplateOnServer,
  deleteWebTemplateOnServer,
  fetchWebTemplatesFromServer,
  recordWebTemplateUseOnServer,
  updateWebTemplateOnServer,
} from './utils/webTemplateClient';
import {
  deleteProjectOnServer,
  saveProjectToServer,
} from './utils/analyticsClient';
import {
  resolveProjectPublishing,
  sanitizeSlug,
} from './utils/publishingHelpers';
import {
  createDefaultAccessSettings,
  fetchAccessSettings,
  resolveEffectivePermissions,
  saveAccessSettings,
} from './utils/accessControl';
import {
  clearStoredAuthToken,
  fetchAuthMe,
  fetchProjectsFromServer,
  fetchUiAppearanceSettingsFromServer,
  logoutUser,
} from './utils/authClient';
import { copyTextToClipboard } from './utils/clipboardHelpers';
import {
  CollabPeer,
  CollabSocketClient,
  RemoteCursorEntry,
} from './utils/collabClient';
import { UiLabelsProvider } from './contexts/UiLabelsContext';
import { ProductSelectorPage } from './components/ecosystem/ProductSelectorPage';
import { fetchEcosystemMe } from './utils/ecosystemClient';
import type { EcosystemMeResponse } from './types/ecosystem';

function shouldStartOnProductSelector(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (pathname !== '/') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('project')) return false;
  } catch {
    // ignore URL parse error
  }
  return true;
}

function mergeServerAndLocalWorkspace(
  localWs: WorkspaceBundle,
  serverProjects: ProjectRecord[] | null,
  scopedUser?: AuthUser | null
): WorkspaceBundle {
  const isScopedAccount =
    Boolean(scopedUser) &&
    scopedUser!.role !== 'super_admin' &&
    scopedUser!.unitScope !== 'all';

  const isLocalDirty = (rec?: ProjectRecord) =>
    Boolean(rec && (rec.updatedAt ?? 0) > (rec.lastSavedAt ?? 0));

  if (isScopedAccount) {
    const allowedIds = new Set(
      Array.isArray(scopedUser!.unitScope) ? scopedUser!.unitScope : []
    );
    const filteredLocal = localWs.projects.filter((p) => allowedIds.has(p.id));
    let list: ProjectRecord[];
    if (serverProjects === null) {
      list = filteredLocal;
    } else {
      const serverIds = new Set(serverProjects.map((s) => s.id));
      const mergedFromServer = serverProjects.map((srvRec) => {
        const localRec = filteredLocal.find((l) => l.id === srvRec.id);
        const normalizedSrv: ProjectRecord = {
          id: srvRec.id,
          revision: typeof srvRec.revision === 'number' ? srvRec.revision : 1,
          project: normalizeProject(srvRec.project),
          updatedAt: typeof srvRec.updatedAt === 'number' ? srvRec.updatedAt : Date.now(),
          lastSavedAt:
            typeof srvRec.lastSavedAt === 'number'
              ? srvRec.lastSavedAt
              : srvRec.updatedAt || Date.now(),
        };
        if (isLocalDirty(localRec)) {
          return {
            ...localRec!,
            revision: localRec!.revision ?? normalizedSrv.revision ?? 1,
          };
        }
        return normalizedSrv;
      });
      // Preserve unsaved local drafts created before first server save
      const unsavedLocalDrafts = filteredLocal.filter(
        (l) => !serverIds.has(l.id) && (l.lastSavedAt ?? 0) === 0
      );
      list = [...mergedFromServer, ...unsavedLocalDrafts];
    }
    const activeExists = list.some((p) => p.id === localWs.activeProjectId);
    return {
      version: 1,
      activeProjectId: activeExists ? localWs.activeProjectId : list[0]?.id || '',
      projects: list,
    };
  }

  if (serverProjects === null) return localWs;

  const byId = new Map<string, ProjectRecord>();
  const serverIds = new Set<string>();
  for (const srvRec of serverProjects) {
    if (!srvRec?.id || !srvRec?.project) continue;
    serverIds.add(srvRec.id);
    const normalizedSrv: ProjectRecord = {
      id: srvRec.id,
      revision: typeof srvRec.revision === 'number' ? srvRec.revision : 1,
      project: normalizeProject(srvRec.project),
      updatedAt: typeof srvRec.updatedAt === 'number' ? srvRec.updatedAt : Date.now(),
      lastSavedAt:
        typeof srvRec.lastSavedAt === 'number' ? srvRec.lastSavedAt : srvRec.updatedAt || Date.now(),
    };
    const existingLocal = localWs.projects.find((l) => l.id === srvRec.id);
    if (!existingLocal) {
      byId.set(srvRec.id, normalizedSrv);
    } else if (isLocalDirty(existingLocal)) {
      // Keep local unsaved edits; retain local base revision so OCC detects remote changes if needed
      byId.set(srvRec.id, {
        ...existingLocal,
        revision: existingLocal.revision ?? normalizedSrv.revision ?? 1,
      });
    } else if (
      (normalizedSrv.revision ?? 1) !== (existingLocal.revision ?? 0) ||
      (normalizedSrv.lastSavedAt ?? 0) >= (existingLocal.lastSavedAt ?? 0)
    ) {
      byId.set(srvRec.id, normalizedSrv);
    } else {
      byId.set(srvRec.id, existingLocal);
    }
  }

  // Only retain local-only entries that have never been saved to server yet;
  // previously synced projects absent from server were deleted remotely.
  for (const localRec of localWs.projects) {
    if (!serverIds.has(localRec.id) && (localRec.lastSavedAt ?? 0) === 0) {
      byId.set(localRec.id, localRec);
    }
  }

  // Drop pristine untouched starter project if server already holds real saved projects
  let mergedList = Array.from(byId.values());
  if (
    serverProjects.length > 0 &&
    mergedList.length > serverProjects.length &&
    localWs.projects.length === 1 &&
    (localWs.projects[0].lastSavedAt ?? 0) === 0 &&
    !isLocalDirty(localWs.projects[0])
  ) {
    const starterId = localWs.projects[0].id;
    if (!serverIds.has(starterId)) {
      mergedList = mergedList.filter((p) => p.id !== starterId);
    }
  }

  const activeExists = mergedList.some((p) => p.id === localWs.activeProjectId);
  return {
    version: 1,
    activeProjectId: activeExists ? localWs.activeProjectId : mergedList[0]?.id || '',
    projects: mergedList,
  };
}

const LAST_ACTIVE_PROJECT_KEY_PREFIX = 'lynk_last_active_project_v1:';

function getLastActiveProjectStorageKey(userId?: string | null): string {
  return `${LAST_ACTIVE_PROJECT_KEY_PREFIX}${userId || 'anon'}`;
}

function readUrlPreferredProjectRef(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('usaha') || params.get('project') || '').trim();
  } catch {
    return '';
  }
}

function readStoredActiveProjectId(userId?: string | null): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(getLastActiveProjectStorageKey(userId)) || '').trim();
  } catch {
    return '';
  }
}

function resolvePreferredActiveProjectId(
  projects: ProjectRecord[],
  fallbackActiveId: string,
  userId?: string | null
): string {
  if (projects.length === 0) return '';
  const urlRef = readUrlPreferredProjectRef();
  if (urlRef) {
    const lower = urlRef.toLowerCase();
    const byUrl = projects.find((p) => {
      const slug = sanitizeSlug(p.project.publishing?.slug || p.project.title, '');
      return p.id === urlRef || (slug && slug.toLowerCase() === lower);
    });
    if (byUrl) return byUrl.id;
  }
  const storedId = readStoredActiveProjectId(userId);
  if (storedId && projects.some((p) => p.id === storedId)) {
    return storedId;
  }
  if (fallbackActiveId && projects.some((p) => p.id === fallbackActiveId)) {
    return fallbackActiveId;
  }
  return projects[0].id;
}

function writeActiveProjectSelectionToBrowser(
  record: ProjectRecord | null | undefined,
  userId?: string | null
) {
  if (typeof window === 'undefined' || !record) return;
  try {
    window.localStorage.setItem(getLastActiveProjectStorageKey(userId), record.id);
  } catch {
    // Ignore quota or restricted storage errors
  }
  try {
    if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
      const slug = sanitizeSlug(record.project.publishing?.slug || record.project.title, '');
      const nextParam = slug || record.id;
      const url = new URL(window.location.href);
      if (url.searchParams.get('usaha') !== nextParam) {
        url.searchParams.set('usaha', nextParam);
        window.history.replaceState(
          window.history.state,
          '',
          `${url.pathname}${url.search}${url.hash}`
        );
      }
    }
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
}

function clearActiveProjectUrlParam() {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('usaha') || url.searchParams.has('project')) {
        url.searchParams.delete('usaha');
        url.searchParams.delete('project');
        window.history.replaceState(
          window.history.state,
          '',
          `${url.pathname}${url.search}${url.hash}`
        );
      }
    }
  } catch {
    // Ignore history API errors
  }
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requireAuthForBuilder, setRequireAuthForBuilder] = useState(true);
  const [forceLoginView, setForceLoginView] = useState(false);
  const [showProductSelector, setShowProductSelector] = useState<boolean>(() =>
    shouldStartOnProductSelector()
  );
  const [ecosystemMe, setEcosystemMe] = useState<EcosystemMeResponse | null>(null);
  const [authMeta, setAuthMeta] = useState<{
    demoModeAvailable: boolean;
    demoAccountsSeeded: boolean;
    roleSummary?: Record<AccessRole, number>;
  }>({
    demoModeAvailable: false,
    demoAccountsSeeded: false,
  });

  const [workspace, setWorkspace] = useState<WorkspaceBundle>(() => getInitialWorkspaceSync());
  const isHydratedRef = useRef(false);
  const hasUserMutatedBeforeHydrationRef = useRef(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => workspace.projects[0]?.project.blocks[0]?.id ?? null
  );
  const [selectedSubLayerId, setSelectedSubLayerId] = useState<string | null>(null);
  const [copyWarning, setCopyWarning] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [itemTemplates, setItemTemplates] = useState<SavedItemTemplate[]>(() =>
    loadItemTemplatesSync(null)
  );
  const [saveTemplateModalState, setSaveTemplateModalState] = useState<{
    block: BuilderBlock;
    defaultTarget: SavedItemTemplateTarget;
  } | null>(null);
  const [webTemplates, setWebTemplates] = useState<SavedWebTemplate[]>([]);
  const [webTemplatesLoading, setWebTemplatesLoading] = useState(false);
  const [webTemplateModalState, setWebTemplateModalState] = useState<{
    mode: 'create' | 'edit';
    template?: SavedWebTemplate | null;
  } | null>(null);
  const [webTemplateSubmitting, setWebTemplateSubmitting] = useState(false);
  const [showSaasOnboarding, setShowSaasOnboarding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [syncState, setSyncState] = useState<ServerSyncState>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);
  const [conflictState, setConflictState] = useState<{
    localRecord: ProjectRecord;
    serverRecord?: ProjectRecord;
    currentRevision?: number;
  } | null>(null);
  const [pendingSwitchProjectId, setPendingSwitchProjectId] = useState<string | null>(null);
  const [isSwitchingWithSave, setIsSwitchingWithSave] = useState(false);
  const retryBackoffRef = useRef(5000);
  const retryTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const lastKeepaliveFlushRef = useRef('');
  const latestProjectUpdatedAtRef = useRef<Record<string, number>>({});
  const lastBackgroundSyncAtRef = useRef(0);
  const backgroundSyncInFlightRef = useRef(false);
  const collabClientRef = useRef<CollabSocketClient | null>(null);
  const collabSelfConnIdRef = useRef<string | null>(null);
  const liveVersionByProjectRef = useRef<Record<string, number>>({});
  const lastLocalPatchSentAtRef = useRef<Record<string, number>>({});
  const livePatchTimerRef = useRef<number | null>(null);
  const pendingLivePatchRef = useRef<{
    projectId: string;
    project: BuilderProject;
    touchedBlockId?: string | null;
  } | null>(null);
  const activeRecordIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const authUserRef = useRef<AuthUser | null>(null);
  const workspaceRef = useRef<WorkspaceBundle>(workspace);
  const localDraftSaveTimerRef = useRef<number | null>(null);
  const [collabSelfConnId, setCollabSelfConnId] = useState<string | null>(null);
  const [roomPeers, setRoomPeers] = useState<CollabPeer[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursorEntry>>({});
  const [remoteUpdatePrompt, setRemoteUpdatePrompt] = useState<{
    record: ProjectRecord;
    updatedByName: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [editorViewMode, setEditorViewMode] = useState<'edit' | 'preview'>('edit');
  const [previewDeviceId, setPreviewDeviceId] = useState<string>(DEFAULT_PREVIEW_DEVICE_ID);
  const [activePage, setActivePage] = useState<WorkspacePageId>('editor');
  const [waCheckoutTab, setWaCheckoutTab] = useState<WaCheckoutHubTab>('dashboard');
  const [systemSubTab, setSystemSubTab] = useState<SystemTabId>('daftar_usaha');
  const [navbarFocusNonce, setNavbarFocusNonce] = useState<number>(0);
  const [contentFocusNonce] = useState<number>(0);
  const [layerFocusNonce, setLayerFocusNonce] = useState<number>(0);
  const [canvasScrollNonce, setCanvasScrollNonce] = useState<number>(0);
  const [viewportBreakpoint, setViewportBreakpoint] = useState<ViewportBreakpoint>('mobile');
  const [canvasInteractionMode, setCanvasInteractionMode] = useState<'pointer' | 'drag'>('pointer');
  const [accessSettings, setAccessSettings] = useState<AccessSettingsConfig>(() =>
    createDefaultAccessSettings()
  );
  const [uiAppearanceSettings, setUiAppearanceSettings] = useState<UiAppearanceSettingsConfig>({
    labels: {},
    updatedAt: 0,
  });
  const [inspectorMode, setInspectorMode] = useState<'element' | 'navbar'>('element');
  const [activeNavItemId, setActiveNavItemId] = useState<string>('nav_galeri');
  const [activeSubPageId, setActiveSubPageId] = useState<string | null>(null);
  const [pendingCreatedIds, setPendingCreatedIds] = useState<string[]>([]);
  const [undoStackByProject, setUndoStackByProject] = useState<
    Record<string, BuilderProject[]>
  >({});
  const [redoStackByProject, setRedoStackByProject] = useState<
    Record<string, BuilderProject[]>
  >({});
  const [copiedBlock, setCopiedBlock] = useState<BuilderBlock | null>(null);

  const effectivePermissions = useMemo(
    () => resolveEffectivePermissions(accessSettings, authUser),
    [accessSettings, authUser]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (activePage === 'analitik' && !effectivePermissions.analytics) {
      setActivePage('editor');
    } else if (
      activePage === 'ads' &&
      !effectivePermissions.ads_wa &&
      !effectivePermissions.publishing
    ) {
      setActivePage('editor');
    } else if (
      activePage === 'setting_sistem' &&
      !effectivePermissions.publishing &&
      !effectivePermissions.access_control &&
      !effectivePermissions.export_backup &&
      !effectivePermissions.projects
    ) {
      setActivePage('editor');
    }
  }, [activePage, effectivePermissions]);

  useEffect(() => {
    syncMobileBrowserChrome({
      fallbackTop: '#FFFFFF',
      fallbackBottom: '#F0F5FA',
      sampleTopPhoto: false,
    });
  }, [activePage, editorViewMode, showPreview, authUser?.id, workspace.activeProjectId]);

  const visibleProjects = useMemo(() => {
    if (!authUser) {
      return workspace.projects;
    }
    if (authUser.role === 'super_admin' || authUser.unitScope === 'all') {
      return workspace.projects;
    }
    const allowedIds = Array.isArray(authUser.unitScope) ? authUser.unitScope : [];
    return workspace.projects.filter(
      (p) => allowedIds.includes(p.id) || pendingCreatedIds.includes(p.id)
    );
  }, [workspace.projects, authUser, pendingCreatedIds]);

  const activeRecord: ProjectRecord | null =
    visibleProjects.find((p) => p.id === workspace.activeProjectId) ?? visibleProjects[0] ?? null;
  activeRecordIdRef.current = activeRecord?.id ?? null;
  selectedIdRef.current = selectedId;
  authUserRef.current = authUser;
  workspaceRef.current = workspace;
  const project = activeRecord?.project ?? null;
  const subPages = project?.pages ?? [];
  const activeSubPage =
    activeSubPageId && project?.pages
      ? project.pages.find((pg) => pg.id === activeSubPageId) ?? null
      : null;
  const currentCanvasBlocks = activeSubPage ? activeSubPage.blocks : project?.blocks ?? [];
  const bottomNavbar = project ? resolveBottomNavbar(project) : null;
  const activePublishing = project ? resolveProjectPublishing(project) : null;
  const hasUnsavedChanges = activeRecord
    ? activeRecord.updatedAt > (activeRecord.lastSavedAt ?? 0)
    : false;
  const canUndo = Boolean(
    activeRecord && (undoStackByProject[activeRecord.id]?.length ?? 0) > 0
  );
  const canRedo = Boolean(
    activeRecord && (redoStackByProject[activeRecord.id]?.length ?? 0) > 0
  );

  const remotePeers = useMemo(() => {
    const selfUserId = authUser?.id ?? null;
    return roomPeers.filter((peer) => {
      if (collabSelfConnId && peer.connectionId === collabSelfConnId) return false;
      if (selfUserId && peer.userId === selfUserId) return false;
      return true;
    });
  }, [roomPeers, collabSelfConnId, authUser?.id]);

  const remotePeersByBlock = useMemo(() => {
    const map: Record<string, CollabPeer[]> = {};
    for (const peer of remotePeers) {
      if (!peer.selectedBlockId) continue;
      if (!map[peer.selectedBlockId]) {
        map[peer.selectedBlockId] = [];
      }
      map[peer.selectedBlockId].push(peer);
    }
    return map;
  }, [remotePeers]);

  const remoteCursorList = useMemo(() => {
    const selfUserId = authUser?.id ?? null;
    return Object.values(remoteCursors).filter((entry) => {
      if (collabSelfConnId && entry.connectionId === collabSelfConnId) return false;
      if (selfUserId && entry.userId === selfUserId) return false;
      return true;
    });
  }, [remoteCursors, collabSelfConnId, authUser?.id]);

  const flushPendingLiveCanvasPatch = useCallback(() => {
    if (livePatchTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(livePatchTimerRef.current);
      livePatchTimerRef.current = null;
    }
    pendingLivePatchRef.current = null;
  }, []);

  // Pure Manual Save mode (Last-Write-Wins): never auto-sync unsaved canvas edits in background.
  const scheduleLiveCanvasPatch = useCallback(
    (_projectId: string, _nextProj: BuilderProject, _touchedBlockId?: string | null) => {
      // Intentionally disabled: persistence and cross-user sync happen only on explicit Save.
    },
    []
  );

  const handleCanvasCursorMove = useCallback(
    (pos: { xRatio: number; yPx: number; subPageId: string | null }) => {
      const pid = activeRecordIdRef.current;
      if (!pid || !collabClientRef.current) return;
      collabClientRef.current.sendCursorMove(pid, pos);
    },
    []
  );

  const handleCanvasCursorLeave = useCallback(() => {
    const pid = activeRecordIdRef.current;
    if (!pid || !collabClientRef.current) return;
    collabClientRef.current.sendCursorLeave(pid);
  }, []);

  const showSaveToast = useCallback((type: 'ok' | 'warn', text: string) => {
    setSaveToast({ type, text });
    setTimeout(() => {
      setSaveToast((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  }, []);

  const hydrateWorkspaceAndSettings = useCallback(async (user: AuthUser | null) => {
    const idbRes = await loadWorkspaceScoped(user?.id);
    if (idbRes.error) {
      setStorageError(idbRes.error);
    } else {
      setStorageError(null);
    }

    let serverProjects: ProjectRecord[] | null = null;
    let loadedAccess: AccessSettingsConfig = createDefaultAccessSettings();
    let loadedAppearance: UiAppearanceSettingsConfig | null = null;

    if (user) {
      const canAccessControl =
        user.role === 'super_admin' || Boolean(user.permissions?.access_control);
      const [fetchedProjects, fetchedAccess, fetchedAppearance] = await Promise.all([
        fetchProjectsFromServer(),
        canAccessControl ? fetchAccessSettings() : Promise.resolve(createDefaultAccessSettings()),
        fetchUiAppearanceSettingsFromServer(),
      ]);
      serverProjects = fetchedProjects;
      loadedAccess = fetchedAccess;
      loadedAppearance = fetchedAppearance;
    } else {
      loadedAppearance = await fetchUiAppearanceSettingsFromServer();
    }

    const merged = mergeServerAndLocalWorkspace(idbRes.workspace, serverProjects, user);
    const preferredActiveId = resolvePreferredActiveProjectId(
      merged.projects,
      merged.activeProjectId,
      user?.id
    );
    const hydratedWorkspace: WorkspaceBundle = {
      ...merged,
      activeProjectId: preferredActiveId,
    };
    isHydratedRef.current = true;
    setAccessSettings(loadedAccess);
    if (loadedAppearance) {
      setUiAppearanceSettings(loadedAppearance);
    }

    if (!hasUserMutatedBeforeHydrationRef.current) {
      setWorkspace(hydratedWorkspace);
      const loadedActive =
        hydratedWorkspace.projects.find((p) => p.id === hydratedWorkspace.activeProjectId) ??
        hydratedWorkspace.projects[0];
      writeActiveProjectSelectionToBrowser(loadedActive, user?.id);
      if (hydratedWorkspace.activeProjectId !== idbRes.workspace.activeProjectId) {
        void saveWorkspaceScoped(hydratedWorkspace, user?.id);
      }
      setSelectedId(loadedActive?.project.blocks[0]?.id ?? null);
      if (user && loadedActive && (loadedActive.lastSavedAt ?? 0) >= loadedActive.updatedAt) {
        setSyncState('server_saved');
      } else {
        setSyncState(loadedActive ? 'idle' : 'idle');
      }
      // Auto-open Wizard SaaS untuk pembeli baru yang belum memiliki unit usaha
      const isBuyerWithNoSites =
        Boolean(user) &&
        user!.role !== 'super_admin' &&
        user!.unitScope !== 'all' &&
        Array.isArray(user!.unitScope) &&
        user!.unitScope.length === 0 &&
        hydratedWorkspace.projects.length === 0;
      if (isBuyerWithNoSites) {
        setShowSaasOnboarding(true);
      }
    }
  }, []);

  const refreshAuthMeta = useCallback(async () => {
    const me = await fetchAuthMe();
    setNeedsSetup(me.needsSetup);
    setRequireAuthForBuilder(me.requireAuthForBuilder);
    setAuthMeta({
      demoModeAvailable: Boolean(me.demoModeAvailable),
      demoAccountsSeeded: Boolean(me.demoAccountsSeeded),
      roleSummary: me.roleSummary,
    });
    return me;
  }, []);

  useEffect(() => {
    clearStoredAuthToken();
    let cancelled = false;
    (async () => {
      try {
        const me = await fetchAuthMe();
        if (cancelled) return;
        setAuthUser(me.user);
        setNeedsSetup(me.needsSetup);
        setRequireAuthForBuilder(me.requireAuthForBuilder);
        setAuthMeta({
          demoModeAvailable: Boolean(me.demoModeAvailable),
          demoAccountsSeeded: Boolean(me.demoAccountsSeeded),
          roleSummary: me.roleSummary,
        });

        if (me.authenticated || !me.requireAuthForBuilder) {
          await hydrateWorkspaceAndSettings(me.user);
        }
        if (me.authenticated && me.user) {
          fetchEcosystemMe()
            .then((eco) => {
              if (cancelled) return;
              setEcosystemMe(eco);
              if (!eco.showProductSelector && shouldStartOnProductSelector()) {
                setShowProductSelector(false);
              }
            })
            .catch(() => {
              // Keep selector usable with authUser fallback
            });
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateWorkspaceAndSettings]);

  useEffect(() => {
    const onPopState = () => {
      setShowProductSelector(shouldStartOnProductSelector());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Manual Save mode: do not auto-save workspace mutations to localStorage or server.
  // Persistence only occurs when the user explicitly clicks Save (or publishes/manages projects).

  const handleAuthSuccess = async (user: AuthUser) => {
    hasUserMutatedBeforeHydrationRef.current = false;
    isHydratedRef.current = false;
    const openSelector = shouldStartOnProductSelector();
    setAuthUser(user);
    setNeedsSetup(false);
    setForceLoginView(false);
    setShowProductSelector(openSelector);
    setPendingCreatedIds([]);
    setConflictState(null);
    await Promise.all([
      hydrateWorkspaceAndSettings(user),
      refreshAuthMeta(),
      fetchEcosystemMe()
        .then((eco) => {
          setEcosystemMe(eco);
          if (!eco.showProductSelector && openSelector) {
            setShowProductSelector(false);
          }
        })
        .catch(() => {
          // Keep selector available even if metadata fetch fails
        }),
    ]);
    showSaveToast('ok', `Selamat datang, ${user.name}.`);
  };

  const handleEnterStudioFromSelector = () => {
    setShowProductSelector(false);
    if (typeof window !== 'undefined') {
      const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (pathname === '/') {
        try {
          window.history.pushState({}, '', '/studio');
        } catch {
          // ignore history errors in restricted frames
        }
      }
    }
  };

  const handleOpenProductSelector = () => {
    setShowProductSelector(true);
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState({}, '', '/');
      } catch {
        // ignore history errors
      }
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    hasUserMutatedBeforeHydrationRef.current = false;
    isHydratedRef.current = false;
    setAuthUser(null);
    setEcosystemMe(null);
    setPendingCreatedIds([]);
    setConflictState(null);
    setPendingSwitchProjectId(null);
    setSyncState('idle');
    setSyncError(null);
    clearActiveProjectUrlParam();
    if (typeof window !== 'undefined') {
      const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (pathname === '/studio') {
        try {
          window.history.replaceState({}, '', '/');
        } catch {
          // ignore history errors
        }
      }
    }
    setShowProductSelector(shouldStartOnProductSelector());
    // Reset in-memory workspace immediately so multi-user data never lingers after logout
    const cleanAnon = createStarterWorkspaceSync(false);
    setWorkspace(cleanAnon);
    setSelectedId(cleanAnon.projects[0]?.project.blocks[0]?.id ?? null);
    setAccessSettings(createDefaultAccessSettings());
    setActivePage('editor');
    setSystemSubTab('daftar_usaha');
    const me = await refreshAuthMeta();
    if (me.requireAuthForBuilder) {
      setUiAppearanceSettings({ labels: {}, updatedAt: 0 });
    } else {
      setForceLoginView(true);
    }
  };

  const syncSelectionForProject = (targetProj: BuilderProject) => {
    setActiveSubPageId(null);
    setSelectedId(targetProj.blocks[0]?.id ?? null);
    setInspectorMode('element');
    const nav = resolveBottomNavbar(targetProj);
    const hasCurrentNav = nav.items.some((it) => it.id === activeNavItemId);
    if (!hasCurrentNav && nav.items[0]) {
      setActiveNavItemId(nav.items[0].id);
    }
  };

  const commitProject = (
    updater: (prev: BuilderProject) => BuilderProject,
    touchedBlockId?: string | null
  ) => {
    if (!activeRecord) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Mode baca saja: akun Anda tidak memiliki izin edit kanvas.');
      return;
    }
    if (!isHydratedRef.current) {
      hasUserMutatedBeforeHydrationRef.current = true;
    }
    const pid = activeRecord.id;
    const currentSnapshot = workspaceRef.current.projects.find(
      (p) => p.id === pid
    )?.project;
    if (currentSnapshot) {
      setUndoStackByProject((prev) => {
        const stack = prev[pid] ?? [];
        const nextStack = [...stack.slice(-59), currentSnapshot];
        return { ...prev, [pid]: nextStack };
      });
      setRedoStackByProject((prev) => (prev[pid]?.length ? { ...prev, [pid]: [] } : prev));
    }
    const editedAt = Date.now();
    latestProjectUpdatedAtRef.current[pid] = editedAt;
    retryBackoffRef.current = 5000;
    if (syncState !== 'conflict' && syncState !== 'syncing') {
      setSyncState('pending');
      setSyncError(null);
    }
    const idxNow = workspaceRef.current.projects.findIndex((p) => p.id === pid);
    if (idxNow < 0) return;
    const nextProj = updater(workspaceRef.current.projects[idxNow].project);
    const nextProjectsSync = [...workspaceRef.current.projects];
    nextProjectsSync[idxNow] = {
      ...nextProjectsSync[idxNow],
      project: nextProj,
      updatedAt: editedAt,
    };
    const nextWsSync: WorkspaceBundle = {
      ...workspaceRef.current,
      projects: nextProjectsSync,
    };
    workspaceRef.current = nextWsSync;
    setWorkspace(nextWsSync);
    if (typeof window !== 'undefined') {
      if (localDraftSaveTimerRef.current !== null) {
        window.clearTimeout(localDraftSaveTimerRef.current);
      }
      localDraftSaveTimerRef.current = window.setTimeout(() => {
        localDraftSaveTimerRef.current = null;
        void saveWorkspaceScoped(workspaceRef.current, authUserRef.current?.id);
      }, 350);
    }
    scheduleLiveCanvasPatch(pid, nextProj, touchedBlockId ?? null);
  };

  const handleUndo = useCallback(() => {
    if (!activeRecord) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Mode baca saja: akun Anda tidak memiliki izin mengubah kanvas.');
      return;
    }
    const pid = activeRecord.id;
    const stack = undoStackByProject[pid] ?? [];
    if (stack.length === 0) return;

    const previousProject = stack[stack.length - 1];
    const currentSnapshot = activeRecord.project;
    setUndoStackByProject((prev) => ({
      ...prev,
      [pid]: (prev[pid] ?? []).slice(0, -1),
    }));
    setRedoStackByProject((prev) => ({
      ...prev,
      [pid]: [...(prev[pid] ?? []).slice(-59), currentSnapshot],
    }));

    const editedAt = Date.now();
    latestProjectUpdatedAtRef.current[pid] = editedAt;
    if (syncState !== 'conflict' && syncState !== 'syncing') {
      setSyncState('pending');
      setSyncError(null);
    }

    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === pid
          ? {
              ...p,
              project: previousProject,
              updatedAt: editedAt,
            }
          : p
      ),
    }));
    scheduleLiveCanvasPatch(pid, previousProject, null);

    if (selectedIdRef.current) {
      const targetSel = selectedIdRef.current;
      const prevNav = resolveBottomNavbar(previousProject);
      const stillExists =
        Boolean(findBlockById(previousProject.blocks, targetSel)) ||
        (previousProject.pages ?? []).some((pg) => Boolean(findBlockById(pg.blocks, targetSel))) ||
        prevNav.items.some((it) => Boolean(findBlockById(it.children, targetSel)));
      if (!stillExists) {
        setSelectedId(previousProject.blocks[0]?.id ?? null);
      }
    }
  }, [
    activeRecord,
    effectivePermissions.editor,
    scheduleLiveCanvasPatch,
    showSaveToast,
    syncState,
    undoStackByProject,
  ]);

  const handleRedo = useCallback(() => {
    if (!activeRecord) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Mode baca saja: akun Anda tidak memiliki izin mengubah kanvas.');
      return;
    }
    const pid = activeRecord.id;
    const stack = redoStackByProject[pid] ?? [];
    if (stack.length === 0) return;

    const nextProject = stack[stack.length - 1];
    const currentSnapshot = activeRecord.project;
    setRedoStackByProject((prev) => ({
      ...prev,
      [pid]: (prev[pid] ?? []).slice(0, -1),
    }));
    setUndoStackByProject((prev) => ({
      ...prev,
      [pid]: [...(prev[pid] ?? []).slice(-59), currentSnapshot],
    }));

    const editedAt = Date.now();
    latestProjectUpdatedAtRef.current[pid] = editedAt;
    if (syncState !== 'conflict' && syncState !== 'syncing') {
      setSyncState('pending');
      setSyncError(null);
    }

    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === pid
          ? {
              ...p,
              project: nextProject,
              updatedAt: editedAt,
            }
          : p
      ),
    }));
    scheduleLiveCanvasPatch(pid, nextProject, null);
  }, [
    activeRecord,
    effectivePermissions.editor,
    redoStackByProject,
    scheduleLiveCanvasPatch,
    showSaveToast,
    syncState,
  ]);

  const handleCopyBlock = useCallback(
    (id?: string | null) => {
      const targetId = id || selectedIdRef.current;
      if (!targetId || !project) return;
      const found =
        findBlockById(currentCanvasBlocks, targetId) ||
        resolveBottomNavbar(project).items.reduce<BuilderBlock | null>(
          (acc, it) => acc || findBlockById(it.children, targetId),
          null
        );
      if (!found) return;
      setCopiedBlock(cloneBlockDeep(found));
      showSaveToast('ok', `Komponen "${found.label}" berhasil disalin.`);
    },
    [currentCanvasBlocks, project, showSaveToast]
  );

  const handlePasteBlock = useCallback(() => {
    if (!copiedBlock || !activeRecord) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Mode baca saja: akun Anda tidak memiliki izin menempel komponen.');
      return;
    }
    const pasted = cloneBlockDeep(copiedBlock);
    pasted.label = `${copiedBlock.label} (Tempel)`;
    commitProject((prev) => {
      if (activeSubPageId && Array.isArray(prev.pages)) {
        return {
          ...prev,
          pages: prev.pages.map((pg) => {
            if (pg.id !== activeSubPageId) return pg;
            const targetId = selectedIdRef.current;
            const nextBlocks = targetId
              ? insertBlocksAtTarget(pg.blocks, [pasted], targetId, 'after')
              : [...pg.blocks, pasted];
            return { ...pg, blocks: nextBlocks };
          }),
        };
      }
      const targetId = selectedIdRef.current;
      const nextBlocks = targetId
        ? insertBlocksAtTarget(prev.blocks, [pasted], targetId, 'after')
        : [...prev.blocks, pasted];
      return {
        ...prev,
        blocks: nextBlocks,
      };
    });
    setSelectedId(pasted.id);
    showSaveToast('ok', `Komponen "${pasted.label}" ditempel ke kanvas.`);
  }, [activeRecord, activeSubPageId, copiedBlock, effectivePermissions.editor, showSaveToast]);

  const performSwitchProject = (id: string) => {
    const target = visibleProjects.find((p) => p.id === id);
    if (!target) return;
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    const nextWorkspace: WorkspaceBundle = {
      ...workspaceRef.current,
      activeProjectId: id,
    };
    workspaceRef.current = nextWorkspace;
    setWorkspace(nextWorkspace);
    writeActiveProjectSelectionToBrowser(target, authUserRef.current?.id);
    void saveWorkspaceScoped(nextWorkspace, authUserRef.current?.id);
    syncSelectionForProject(target.project);
    const targetUnsaved = target.updatedAt > (target.lastSavedAt ?? 0);
    if (targetUnsaved) {
      setSyncState('pending');
    } else if (authUserRef.current) {
      setSyncState('server_saved');
    } else {
      setSyncState('idle');
    }
    setSyncError(null);
  };

  const handleSelectProject = (id: string) => {
    if (activeRecord && id === activeRecord.id) return;
    const target = visibleProjects.find((p) => p.id === id);
    if (!target) return;
    if (activeRecord && hasUnsavedChanges && effectivePermissions.editor) {
      setPendingSwitchProjectId(id);
      return;
    }
    performSwitchProject(id);
  };

  const makeUniqueSlug = (baseSlug: string, excludeId?: string) => {
    const used = new Set(
      workspace.projects
        .filter((p) => p.id !== excludeId)
        .map((p) => sanitizeSlug(p.project.publishing?.slug || p.project.title, ''))
    );
    const clean = sanitizeSlug(baseSlug, 'unit-usaha');
    if (!used.has(clean)) return clean;
    let i = 2;
    while (used.has(`${clean}-${i}`)) i += 1;
    return `${clean}-${i}`;
  };

  const handleCreateProject = (mode: 'template' | 'blank') => {
    if (!effectivePermissions.projects) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin membuat unit usaha baru.');
      return;
    }
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    const nextNum = workspace.projects.length + 1;
    const title = `Usaha #${nextNum}`;
    const rawProj =
      mode === 'template'
        ? cloneProjectForNewBusiness(INITIAL_PROJECT, title)
        : createBlankProject(title);
    const uniqueSlug = makeUniqueSlug(rawProj.publishing?.slug || title);
    const newProj: BuilderProject = {
      ...rawProj,
      publishing: {
        ...resolveProjectPublishing(rawProj),
        slug: uniqueSlug,
      },
    };
    const newId = createId('proj');
    const now = Date.now();
    const nextRecord: ProjectRecord = {
      id: newId,
      project: newProj,
      updatedAt: now,
      lastSavedAt: 0,
    };
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: newId,
      projects: [...prev.projects, nextRecord],
    }));
    setPendingCreatedIds((prev) => [...prev, newId]);
    syncSelectionForProject(newProj);
  };

  const handleDuplicateProject = (id: string) => {
    if (!effectivePermissions.projects) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menduplikat unit usaha.');
      return;
    }
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    const source = visibleProjects.find((p) => p.id === id);
    if (!source) return;
    const rawCloned = cloneProjectForNewBusiness(
      source.project,
      `${source.project.title || 'Usaha'} (Salinan)`
    );
    const uniqueSlug = makeUniqueSlug(rawCloned.publishing?.slug || rawCloned.title);
    const cloned: BuilderProject = {
      ...rawCloned,
      publishing: {
        ...resolveProjectPublishing(rawCloned),
        slug: uniqueSlug,
      },
    };
    const newId = createId('proj');
    const now = Date.now();
    const nextRecord: ProjectRecord = {
      id: newId,
      project: cloned,
      updatedAt: now,
      lastSavedAt: 0,
    };
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: newId,
      projects: [...prev.projects, nextRecord],
    }));
    setPendingCreatedIds((prev) => [...prev, newId]);
    syncSelectionForProject(cloned);
  };

  const handleDeleteProject = async (id: string) => {
    if (!effectivePermissions.projects) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menghapus unit usaha.');
      return;
    }
    if (visibleProjects.length <= 1) return;
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    const deletedRecord = workspace.projects.find((p) => p.id === id);
    const remainingVisible = visibleProjects.filter((p) => p.id !== id);
    const isDeletingActive = activeRecord ? id === activeRecord.id : false;
    const nextActiveId = isDeletingActive
      ? remainingVisible[0]?.id || ''
      : workspace.activeProjectId;
    delete latestProjectUpdatedAtRef.current[id];
    setConflictState((prev) => (prev?.localRecord.id === id ? null : prev));
    setRemoteUpdatePrompt((prev) => (prev?.record.id === id ? null : prev));
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: nextActiveId,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    setPendingCreatedIds((prev) => prev.filter((item) => item !== id));
    if (isDeletingActive && remainingVisible[0]) {
      syncSelectionForProject(remainingVisible[0].project);
    }
    if (authUser && (deletedRecord?.lastSavedAt ?? 0) > 0) {
      const res = await deleteProjectOnServer(id);
      if (!res.ok) {
        showSaveToast(
          'warn',
          res.error || 'Gagal menghapus unit usaha di server; menyinkronkan ulang.'
        );
        if (deletedRecord) {
          setWorkspace((prev) => {
            if (prev.projects.some((p) => p.id === deletedRecord.id)) return prev;
            return {
              ...prev,
              projects: [...prev.projects, deletedRecord],
            };
          });
        }
      }
    } else if (authUser && !deletedRecord) {
      void deleteProjectOnServer(id);
    }
  };

  const handleSelectBlock = (id: string | null) => {
    setSelectedId(id);
    setSelectedSubLayerId(null);
    if (id) {
      setInspectorMode('element');
      setCanvasScrollNonce((n) => n + 1);
    }
  };

  const handleSelectSubLayer = (blockId: string, subLayerId: string | null) => {
    setSelectedId(blockId);
    setSelectedSubLayerId(subLayerId);
    setInspectorMode('element');
    setCanvasScrollNonce((n) => n + 1);
  };

  const handleCanvasSelectBlock = (id: string | null) => {
    setSelectedId(id);
    setSelectedSubLayerId(null);
    if (id) {
      setInspectorMode('element');
      setLayerFocusNonce((n) => n + 1);
    }
  };

  const handleCanvasSelectSubLayer = (blockId: string, subLayerId: string | null) => {
    setSelectedId(blockId);
    setSelectedSubLayerId(subLayerId);
    setInspectorMode('element');
    setLayerFocusNonce((n) => n + 1);
  };

  const handleOpenNavbarSettings = (itemId?: string) => {
    setSelectedId(null);
    setSelectedSubLayerId(null);
    setInspectorMode('navbar');
    setNavbarFocusNonce((n) => n + 1);
    if (itemId) setActiveNavItemId(itemId);
  };

  const handleUpdateBottomNavbar = (updater: (prev: BottomNavbarConfig) => BottomNavbarConfig) => {
    commitProject((prev) => ({
      ...prev,
      bottomNavbar: updater(resolveBottomNavbar(prev)),
    }));
  };

  const handleSelectSubPage = (pageId: string | null) => {
    if (!project) return;
    setActiveSubPageId(pageId);
    setSelectedSubLayerId(null);
    if (!pageId) {
      setSelectedId(project.blocks[0]?.id ?? null);
    } else {
      const targetPg = (project.pages ?? []).find((pg) => pg.id === pageId);
      setSelectedId(targetPg?.blocks[0]?.id ?? null);
    }
    setInspectorMode('element');
  };

  const handleAddSubPage = (): string | null => {
    if (!project) return null;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah halaman.');
      return null;
    }
    const nextIndex = (project.pages?.length ?? 0) + 2;
    const created = createSubPage(nextIndex, project.theme);
    commitProject((prev) => ({
      ...prev,
      pages: [...(prev.pages ?? []), created],
    }));
    setActiveSubPageId(created.id);
    setSelectedId(created.blocks[0]?.id ?? null);
    setInspectorMode('element');
    return created.id;
  };

  const handleUpdateSubPage = (pageId: string, patch: Partial<BuilderSubPage>) => {
    commitProject((prev) => ({
      ...prev,
      pages: (prev.pages ?? []).map((pg) => (pg.id === pageId ? { ...pg, ...patch } : pg)),
    }));
  };

  const handleDuplicateSubPage = (pageId: string) => {
    if (!project) return;
    const source = (project.pages ?? []).find((pg) => pg.id === pageId);
    if (!source) return;
    const clone: BuilderSubPage = {
      ...source,
      id: createId('pg'),
      title: `${source.title} (Salinan)`,
      blocks: source.blocks.map(cloneBlockDeep),
    };
    commitProject((prev) => ({
      ...prev,
      pages: [...(prev.pages ?? []), clone],
    }));
    setActiveSubPageId(clone.id);
    setSelectedId(clone.blocks[0]?.id ?? null);
  };

  const handleDeleteSubPage = (pageId: string) => {
    commitProject((prev) => ({
      ...prev,
      pages: (prev.pages ?? []).filter((pg) => pg.id !== pageId),
    }));
    if (activeSubPageId === pageId) {
      setActiveSubPageId(null);
      setSelectedId(project?.blocks[0]?.id ?? null);
    }
  };

  const handleAddChildToActionSheet = (ownerId: string, type: BlockType) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah elemen.');
      return;
    }
    const newChild = createBlock(type, project.theme);
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: insertBlockIntoActionSheet(prev.blocks, ownerId, newChild),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: insertBlockIntoActionSheet(pg.blocks, ownerId, newChild),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: insertBlockIntoActionSheet(it.children, ownerId, newChild),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(newChild.id);
    setInspectorMode('element');
  };

  const handleAddChildToCardFooter = (
    cardId: string,
    type: BlockType,
    toolPreset?: ToolBlockPreset
  ) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah elemen.');
      return;
    }
    const rawChild =
      type === 'image' && toolPreset === 'png'
        ? createPngImageBlock(project.theme)
        : type === 'image' && toolPreset === 'png_plain'
        ? createPlainPngImageBlock(project.theme)
        : toolPreset === 'section_header'
        ? makeSectionHeaderRow('Judul Bagian', 'Lihat Semua', project.theme)
        : toolPreset === 'order_button'
        ? createOrderButtonBlock(project.theme)
        : createBlock(type, project.theme);
    const newChild: BuilderBlock = {
      ...rawChild,
      style: {
        ...rawChild.style,
        marginBottom: 0,
      },
    };
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: insertBlockIntoCardFooter(prev.blocks, cardId, newChild),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: insertBlockIntoCardFooter(pg.blocks, cardId, newChild),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: insertBlockIntoCardFooter(it.children, cardId, newChild),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(newChild.id);
    setInspectorMode('element');
  };

  const handleDropSectionToCardFooter = (sectionId: string, cardId: string) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah seksi.');
      return;
    }
    const section = PREBUILT_SECTIONS.find((s) => s.id === sectionId);
    if (!section) return;
    const created = section.createBlocks(project.theme).map((blk) => ({
      ...blk,
      style: { ...blk.style, marginBottom: 0 },
    }));
    if (created.length === 0) return;
    const appendAll = (list: BuilderBlock[]): BuilderBlock[] =>
      updateBlockById(list, cardId, (blk) => ({
        ...blk,
        content: {
          ...blk.content,
          cardFooterBlocks: [...(blk.content.cardFooterBlocks ?? []), ...created],
        },
      }));
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: appendAll(prev.blocks),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: appendAll(pg.blocks),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: appendAll(it.children),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(created[0].id);
    setInspectorMode('element');
  };

  const handleMoveBlockToCardFooter = (draggedId: string, cardId: string) => {
    if (!project || draggedId === cardId) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin memindahkan elemen.');
      return;
    }
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: moveBlockIntoCardFooter(prev.blocks, draggedId, cardId),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: moveBlockIntoCardFooter(pg.blocks, draggedId, cardId),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: moveBlockIntoCardFooter(it.children, draggedId, cardId),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(draggedId);
  };

  const applyZoneInsertAcrossTrees = (
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null,
    toInsert: BuilderBlock[]
  ) => {
    const mutate = (list: BuilderBlock[]) =>
      zone === 'top'
        ? insertBlocksIntoTopSlot(list, targetBlockId, toInsert)
        : insertBlocksIntoItemSlot(list, targetBlockId, itemId, toInsert);

    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: mutate(prev.blocks),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: mutate(pg.blocks),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: mutate(it.children),
              })),
            }
          : curNav,
      };
    });
  };

  const handleAddBlockToZone = (
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null,
    type: BlockType,
    toolPreset?: ToolBlockPreset
  ) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah blok.');
      return;
    }
    const rawBlock =
      toolPreset === 'png'
        ? createPngImageBlock(project.theme)
        : toolPreset === 'png_plain'
        ? createPlainPngImageBlock(project.theme)
        : toolPreset === 'section_header'
        ? makeSectionHeaderRow('Judul Bagian', 'Lihat Semua', project.theme)
        : toolPreset === 'order_button'
        ? createOrderButtonBlock(project.theme)
        : createBlock(type, project.theme);
    const compactBlock: BuilderBlock = {
      ...rawBlock,
      style: {
        ...rawBlock.style,
        marginBottom: 4,
      },
    };
    applyZoneInsertAcrossTrees(targetBlockId, zone, itemId, [compactBlock]);
    setSelectedId(compactBlock.id);
    setSelectedSubLayerId(null);
    setInspectorMode('element');
    showSaveToast(
      'ok',
      zone === 'top'
        ? 'Elemen ditambahkan di Atas Visual.'
        : 'Elemen ditambahkan di Bawah Foto item.'
    );
  };

  const handleMoveBlockToZone = (
    draggedId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => {
    if (!project || draggedId === targetBlockId) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin memindahkan elemen.');
      return;
    }
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: moveBlockToBlockZone(prev.blocks, draggedId, targetBlockId, zone, itemId),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: moveBlockToBlockZone(pg.blocks, draggedId, targetBlockId, zone, itemId),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: moveBlockToBlockZone(it.children, draggedId, targetBlockId, zone, itemId),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(draggedId);
    setSelectedSubLayerId(null);
    setInspectorMode('element');
  };

  const handleDropSectionToZone = (
    sectionId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => {
    if (!project) return;
    const section = PREBUILT_SECTIONS.find((s) => s.id === sectionId);
    if (!section) return;
    const created = section.createBlocks(project.theme);
    if (!created.length) return;
    applyZoneInsertAcrossTrees(targetBlockId, zone, itemId, created);
    setSelectedId(created[0].id);
    setSelectedSubLayerId(null);
    setInspectorMode('element');
  };

  const handleDropItemTemplateToZone = (
    templateId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => {
    if (!project) return;
    const tpl = itemTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const cloned = cloneBlockDeep(tpl.block);
    applyZoneInsertAcrossTrees(targetBlockId, zone, itemId, [cloned]);
    setSelectedId(cloned.id);
    setSelectedSubLayerId(null);
    setInspectorMode('element');
  };

  const handleCopyItemExtrasToAll = (blockId: string, sourceItemId: string) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menyalin elemen ke semua item.');
      return;
    }
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: copyItemExtraBlocksToAllItems(prev.blocks, blockId, sourceItemId),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: copyItemExtraBlocksToAllItems(pg.blocks, blockId, sourceItemId),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: copyItemExtraBlocksToAllItems(it.children, blockId, sourceItemId),
              })),
            }
          : curNav,
      };
    });
    showSaveToast('ok', 'Elemen bawah foto berhasil diterapkan ke semua item!');
  };

  const handleAddBlock = (
    type: BlockType,
    targetId?: string,
    position: 'before' | 'after' | 'inside' = 'inside',
    toolPreset?: ToolBlockPreset
  ) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah blok.');
      return;
    }
    const newBlock =
      type === 'image' && toolPreset === 'png'
        ? createPngImageBlock(project.theme)
        : type === 'image' && toolPreset === 'png_plain'
        ? createPlainPngImageBlock(project.theme)
        : toolPreset === 'section_header'
        ? makeSectionHeaderRow('Judul Bagian', 'Lihat Semua', project.theme)
        : toolPreset === 'order_button'
        ? createOrderButtonBlock(project.theme)
        : createBlock(type, project.theme);
    const activePageTargetId = activeSubPage?.id ?? null;
    commitProject((prev) => {
      const curNav = resolveBottomNavbar(prev);
      const isNavTarget = targetId && curNav.items.some((it) => it.id === targetId);
      if (isNavTarget && position === 'inside') {
        return {
          ...prev,
          bottomNavbar: {
            ...curNav,
            items: curNav.items.map((it) =>
              it.id === targetId ? { ...it, children: [...it.children, newBlock] } : it
            ),
          },
        };
      }
      if (activePageTargetId && prev.pages?.some((pg) => pg.id === activePageTargetId)) {
        const nextPages = prev.pages.map((pg) => {
          if (pg.id !== activePageTargetId) return pg;
          const nextPgBlocks = targetId
            ? position === 'inside'
              ? insertChildIntoContainer(pg.blocks, targetId, newBlock)
              : insertBlocksAtTarget(pg.blocks, [newBlock], targetId, position)
            : [...pg.blocks, newBlock];
          return { ...pg, blocks: nextPgBlocks };
        });
        return { ...prev, pages: nextPages };
      }
      const nextBlocks = targetId
        ? position === 'inside'
          ? insertChildIntoContainer(prev.blocks, targetId, newBlock)
          : insertBlocksAtTarget(prev.blocks, [newBlock], targetId, position)
        : [...prev.blocks, newBlock];
      const nextNavItems = targetId
        ? curNav.items.map((it) => ({
            ...it,
            children:
              position === 'inside'
                ? insertChildIntoContainer(it.children, targetId, newBlock)
                : insertBlocksAtTarget(it.children, [newBlock], targetId, position),
          }))
        : curNav.items;
      return {
        ...prev,
        blocks: nextBlocks,
        bottomNavbar: prev.bottomNavbar ? { ...curNav, items: nextNavItems } : prev.bottomNavbar,
      };
    });
    setSelectedId(newBlock.id);
    setInspectorMode('element');
  };

  const handleAddHeaderToContainer = (containerId: string) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah blok.');
      return;
    }
    const headerRow = makeSectionHeaderRow('Judul Bagian', 'Lihat Semua', project.theme);
    const activePageTargetId = activeSubPage?.id ?? null;
    commitProject((prev) => {
      const curNav = resolveBottomNavbar(prev);
      const isNavTarget = curNav.items.some((it) => it.id === containerId);
      if (isNavTarget) {
        return {
          ...prev,
          bottomNavbar: {
            ...curNav,
            items: curNav.items.map((it) =>
              it.id === containerId ? { ...it, children: [headerRow, ...it.children] } : it
            ),
          },
        };
      }
      if (activePageTargetId && prev.pages?.some((pg) => pg.id === activePageTargetId)) {
        return {
          ...prev,
          pages: prev.pages.map((pg) =>
            pg.id === activePageTargetId
              ? { ...pg, blocks: insertChildIntoContainer(pg.blocks, containerId, headerRow, true) }
              : pg
          ),
        };
      }
      return {
        ...prev,
        blocks: insertChildIntoContainer(prev.blocks, containerId, headerRow, true),
        bottomNavbar: prev.bottomNavbar
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: insertChildIntoContainer(it.children, containerId, headerRow, true),
              })),
            }
          : prev.bottomNavbar,
      };
    });
    setSelectedId(headerRow.id);
    setInspectorMode('element');
  };

  const handleAddSection = (
    section: PrebuiltSection,
    targetId?: string,
    position: 'before' | 'after' | 'inside' = 'after'
  ) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah seksi.');
      return;
    }
    const created = section.createBlocks(project.theme);
    const activePageTargetId = activeSubPage?.id ?? null;
    commitProject((prev) => {
      const curNav = resolveBottomNavbar(prev);
      if (activePageTargetId && prev.pages?.some((pg) => pg.id === activePageTargetId)) {
        return {
          ...prev,
          pages: prev.pages.map((pg) =>
            pg.id === activePageTargetId
              ? {
                  ...pg,
                  blocks: targetId
                    ? insertBlocksAtTarget(pg.blocks, created, targetId, position)
                    : [...pg.blocks, ...created],
                }
              : pg
          ),
        };
      }
      const nextNavItems = targetId
        ? curNav.items.map((it) => ({
            ...it,
            children: insertBlocksAtTarget(it.children, created, targetId, position),
          }))
        : curNav.items;
      return {
        ...prev,
        blocks: targetId
          ? insertBlocksAtTarget(prev.blocks, created, targetId, position)
          : [...prev.blocks, ...created],
        bottomNavbar: prev.bottomNavbar ? { ...curNav, items: nextNavItems } : prev.bottomNavbar,
      };
    });
    if (created[0]) {
      setSelectedId(created[0].id);
      setInspectorMode('element');
    }
  };

  const handleDropSectionById = (
    sectionId: string,
    targetId?: string,
    position: 'before' | 'after' | 'inside' = 'after'
  ) => {
    const section = PREBUILT_SECTIONS.find((s) => s.id === sectionId);
    if (section) {
      handleAddSection(section, targetId, position);
    }
  };

  useEffect(() => {
    let active = true;
    void loadItemTemplates(authUser?.id).then((loaded) => {
      if (active) setItemTemplates(loaded);
    });
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const inferDefaultTemplateTarget = (block: BuilderBlock): SavedItemTemplateTarget => {
    const hasNested =
      (block.children?.length ?? 0) > 0 ||
      (block.content?.cardFooterBlocks?.length ?? 0) > 0 ||
      (block.content?.actionSheetBlocks?.length ?? 0) > 0;
    if (hasNested) return 'blok';
    const blokTypes: BlockType[] = [
      'container',
      'row',
      'catalog',
      'training_catalog',
      'fnb_catalog',
      'fnb_hero_slider',
      'culinary_spin_slider',
      'floating_product_studio',
      'interactive_box_showcase',
      'product_box_reveal',
      'orbit_menu_showcase',
      'mix_rasa',
      'slide_mix_rasa',
      'carousel',
      'social_feed',
      'social_follower',
      'hero_profile',
      'showcase_card',
    ];
    return blokTypes.includes(block.type) ? 'blok' : 'alat';
  };

  const handleOpenSaveItemTemplate = (
    blockId?: string | null,
    explicitTarget?: SavedItemTemplateTarget
  ) => {
    if (!project) return;
    const targetBlockId = blockId || selectedIdRef.current;
    if (!targetBlockId) {
      showSaveToast('warn', 'Pilih satu elemen di Canvas terlebih dahulu untuk disimpan.');
      return;
    }
    const found =
      findBlockById(currentCanvasBlocks, targetBlockId) ||
      resolveBottomNavbar(project).items.reduce<BuilderBlock | null>(
        (acc, it) => acc || findBlockById(it.children, targetBlockId),
        null
      );
    if (!found) {
      showSaveToast('warn', 'Elemen yang dipilih tidak ditemukan di Canvas.');
      return;
    }
    setSaveTemplateModalState({
      block: cloneBlockDeep(found),
      defaultTarget: explicitTarget ?? inferDefaultTemplateTarget(found),
    });
  };

  const handleConfirmSaveItemTemplate = (payload: {
    name: string;
    description: string;
    target: SavedItemTemplateTarget;
  }) => {
    if (!saveTemplateModalState) return;
    const created = createSavedItemTemplate(saveTemplateModalState.block, payload);
    setItemTemplates((prev) => {
      const next = [created, ...prev];
      void saveItemTemplates(next, authUser?.id);
      return next;
    });
    setSaveTemplateModalState(null);
    showSaveToast(
      'ok',
      `Item Template "${created.name}" disimpan ke ${created.target === 'alat' ? 'Alat' : 'Blok'}.`
    );
  };

  const handleDeleteItemTemplate = (templateId: string) => {
    setItemTemplates((prev) => {
      const targetTpl = prev.find((t) => t.id === templateId);
      const next = prev.filter((t) => t.id !== templateId);
      void saveItemTemplates(next, authUser?.id);
      if (targetTpl) {
        showSaveToast('ok', `Item Template "${targetTpl.name}" dihapus.`);
      }
      return next;
    });
  };

  const handleUpdateItemTemplate = (
    templateId: string,
    patch: Partial<Pick<SavedItemTemplate, 'name' | 'description' | 'target'>>
  ) => {
    setItemTemplates((prev) => {
      const next = prev.map((tpl) => {
        if (tpl.id !== templateId) return tpl;
        const nextName = patch.name !== undefined ? patch.name.trim() || tpl.name : tpl.name;
        return {
          ...tpl,
          ...patch,
          name: nextName,
          block: { ...tpl.block, label: nextName },
          updatedAt: Date.now(),
        };
      });
      void saveItemTemplates(next, authUser?.id);
      return next;
    });
    if (patch.target) {
      showSaveToast(
        'ok',
        `Item Template dipindahkan ke tab ${patch.target === 'alat' ? 'Alat' : 'Blok'}.`
      );
    }
  };

  // --- TEMPLATE WEB (1 Halaman Penuh + Semua Sub Halaman, Multi-User Shared) ---
  const loadWebTemplates = useCallback(async () => {
    setWebTemplatesLoading(true);
    try {
      const res = await fetchWebTemplatesFromServer();
      if (mountedRef.current) {
        setWebTemplates(res.templates);
      }
    } finally {
      if (mountedRef.current) {
        setWebTemplatesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadWebTemplates();
  }, [authUser?.id, loadWebTemplates]);

  const handleSubmitWebTemplateModal = async (payload: {
    name: string;
    description: string;
    category: WebTemplateCategory;
    visibility: WebTemplateVisibility;
    allowCollaborativeEdit: boolean;
    includeCanvasSnapshot?: boolean;
  }) => {
    if (!project || !webTemplateModalState) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menyimpan Template Web.');
      return;
    }
    setWebTemplateSubmitting(true);
    try {
      if (webTemplateModalState.mode === 'create') {
        const snapshot = buildWebTemplateSnapshot(project);
        const res = await createWebTemplateOnServer(
          {
            name: payload.name,
            description: payload.description,
            category: payload.category,
            visibility: payload.visibility,
            allowCollaborativeEdit: payload.allowCollaborativeEdit,
            snapshot,
          },
          { id: authUser?.id, name: authUser?.name }
        );
        if (!res.ok || !res.template) {
          showSaveToast('warn', res.error || 'Gagal menyimpan Template Web.');
          return;
        }
        setWebTemplates((prev) => [
          res.template!,
          ...prev.filter((t) => t.id !== res.template!.id),
        ]);
        setWebTemplateModalState(null);
        showSaveToast(
          'ok',
          `Template Web "${res.template.name}" (${res.template.subPageCount} sub-halaman) berhasil disimpan${res.template.visibility === 'shared' ? ' & dibagikan ke tim' : ''}.`
        );
      } else if (webTemplateModalState.template) {
        const target = webTemplateModalState.template;
        const res = await updateWebTemplateOnServer(target.id, {
          name: payload.name,
          description: payload.description,
          category: payload.category,
          visibility: payload.visibility,
          allowCollaborativeEdit: payload.allowCollaborativeEdit,
          snapshot: payload.includeCanvasSnapshot ? buildWebTemplateSnapshot(project) : undefined,
        });
        if (!res.ok || !res.template) {
          showSaveToast('warn', res.error || 'Gagal memperbarui Template Web.');
          return;
        }
        setWebTemplates((prev) =>
          prev.map((t) => (t.id === res.template!.id ? res.template! : t))
        );
        setWebTemplateModalState(null);
        showSaveToast('ok', `Template Web "${res.template.name}" berhasil diperbarui.`);
      }
    } finally {
      setWebTemplateSubmitting(false);
    }
  };

  const handleApplyWebTemplate = (tpl: SavedWebTemplate) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menerapkan Template Web.');
      return;
    }
    const nextProj = instantiateWebTemplateSnapshot(tpl.snapshot, {
      mode: 'replace_current',
      baseProject: project,
    });
    commitProject(() => nextProj);
    syncSelectionForProject(nextProj);
    showSaveToast(
      'ok',
      `Template Web "${tpl.name}" diterapkan (${tpl.subPageCount} sub-halaman ikut dimuat).`
    );
    void recordWebTemplateUseOnServer(tpl.id).then((res) => {
      if (res.ok && res.template && mountedRef.current) {
        setWebTemplates((prev) =>
          prev.map((item) => (item.id === res.template!.id ? res.template! : item))
        );
      }
    });
  };

  const handleCreateProjectFromWebTemplate = (tpl: SavedWebTemplate) => {
    if (!effectivePermissions.projects) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin membuat proyek usaha baru.');
      return;
    }
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    const nextTitle = `${tpl.name}`;
    const rawNew = instantiateWebTemplateSnapshot(tpl.snapshot, {
      mode: 'new_project',
      nextTitle,
    });
    const uniqueSlug = makeUniqueSlug(rawNew.publishing?.slug || nextTitle);
    const newProj: BuilderProject = {
      ...rawNew,
      publishing: {
        ...resolveProjectPublishing(rawNew),
        slug: uniqueSlug,
      },
    };
    const newId = createId('proj');
    const now = Date.now();
    const nextRecord: ProjectRecord = {
      id: newId,
      project: newProj,
      updatedAt: now,
      lastSavedAt: 0,
    };
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: newId,
      projects: [...prev.projects, nextRecord],
    }));
    setPendingCreatedIds((prev) => [...prev, newId]);
    syncSelectionForProject(newProj);
    showSaveToast(
      'ok',
      `Proyek baru "${nextTitle}" dibuat dari Template Web (${tpl.subPageCount} sub-halaman).`
    );
    void recordWebTemplateUseOnServer(tpl.id).then((res) => {
      if (res.ok && res.template && mountedRef.current) {
        setWebTemplates((prev) =>
          prev.map((item) => (item.id === res.template!.id ? res.template! : item))
        );
      }
    });
  };

  const handleOverwriteWebTemplateFromCanvas = async (tpl: SavedWebTemplate) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin memperbarui Template Web.');
      return;
    }
    const snapshot = buildWebTemplateSnapshot(project);
    const res = await updateWebTemplateOnServer(tpl.id, { snapshot });
    if (!res.ok || !res.template) {
      showSaveToast('warn', res.error || 'Gagal memperbarui isi Template Web.');
      return;
    }
    setWebTemplates((prev) =>
      prev.map((item) => (item.id === res.template!.id ? res.template! : item))
    );
    showSaveToast(
      'ok',
      `Template Web "${res.template.name}" diperbarui dengan isi Kanvas saat ini.`
    );
  };

  const handleDeleteWebTemplate = async (tpl: SavedWebTemplate) => {
    const res = await deleteWebTemplateOnServer(tpl.id);
    if (!res.ok) {
      showSaveToast('warn', res.error || 'Gagal menghapus Template Web.');
      return;
    }
    setWebTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
    showSaveToast('ok', `Template Web "${tpl.name}" dihapus.`);
  };

  const handleImportWebTemplateJson = async (rawText: string) => {
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin mengimpor Template Web.');
      return;
    }
    const parsed = parseImportedWebTemplateJson(rawText);
    if (!parsed) {
      showSaveToast('warn', 'File JSON tidak valid untuk Template Web.');
      return;
    }
    const res = await createWebTemplateOnServer(parsed, {
      id: authUser?.id,
      name: authUser?.name,
    });
    if (!res.ok || !res.template) {
      showSaveToast('warn', res.error || 'Gagal mengimpor Template Web.');
      return;
    }
    setWebTemplates((prev) => [
      res.template!,
      ...prev.filter((t) => t.id !== res.template!.id),
    ]);
    showSaveToast(
      'ok',
      `Template Web "${res.template.name}" (${res.template.subPageCount} sub-halaman) berhasil diimpor.`
    );
  };

  const handleAddItemTemplate = (
    template: SavedItemTemplate,
    targetId?: string,
    position: 'before' | 'after' | 'inside' = 'after'
  ) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah elemen.');
      return;
    }
    const freshBlock = cloneBlockDeep(template.block);
    const activePageTargetId = activeSubPage?.id ?? null;
    commitProject((prev) => {
      const curNav = resolveBottomNavbar(prev);
      const isNavTarget = targetId && curNav.items.some((it) => it.id === targetId);
      if (isNavTarget && position === 'inside') {
        return {
          ...prev,
          bottomNavbar: {
            ...curNav,
            items: curNav.items.map((it) =>
              it.id === targetId ? { ...it, children: [...it.children, freshBlock] } : it
            ),
          },
        };
      }
      if (activePageTargetId && prev.pages?.some((pg) => pg.id === activePageTargetId)) {
        return {
          ...prev,
          pages: prev.pages.map((pg) => {
            if (pg.id !== activePageTargetId) return pg;
            const nextPgBlocks = targetId
              ? position === 'inside'
                ? insertChildIntoContainer(pg.blocks, targetId, freshBlock)
                : insertBlocksAtTarget(pg.blocks, [freshBlock], targetId, position)
              : [...pg.blocks, freshBlock];
            return { ...pg, blocks: nextPgBlocks };
          }),
        };
      }
      const nextBlocks = targetId
        ? position === 'inside'
          ? insertChildIntoContainer(prev.blocks, targetId, freshBlock)
          : insertBlocksAtTarget(prev.blocks, [freshBlock], targetId, position)
        : [...prev.blocks, freshBlock];
      const nextNavItems = targetId
        ? curNav.items.map((it) => ({
            ...it,
            children:
              position === 'inside'
                ? insertChildIntoContainer(it.children, targetId, freshBlock)
                : insertBlocksAtTarget(it.children, [freshBlock], targetId, position),
          }))
        : curNav.items;
      return {
        ...prev,
        blocks: nextBlocks,
        bottomNavbar: prev.bottomNavbar ? { ...curNav, items: nextNavItems } : prev.bottomNavbar,
      };
    });
    setSelectedId(freshBlock.id);
    setInspectorMode('element');
    showSaveToast('ok', `Item Template "${template.name}" ditambahkan ke Canvas.`);
  };

  const handleDropItemTemplateById = (
    templateId: string,
    targetId?: string,
    position: 'before' | 'after' | 'inside' = 'after'
  ) => {
    const tpl = itemTemplates.find((t) => t.id === templateId);
    if (tpl) {
      handleAddItemTemplate(tpl, targetId, position);
    }
  };

  const handleDropItemTemplateToCardFooter = (templateId: string, cardId: string) => {
    if (!project) return;
    if (!effectivePermissions.editor) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menambah elemen.');
      return;
    }
    const tpl = itemTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const freshBlock = cloneBlockDeep(tpl.block);
    freshBlock.style = { ...freshBlock.style, marginBottom: 0 };
    const appendOne = (list: BuilderBlock[]): BuilderBlock[] =>
      updateBlockById(list, cardId, (blk) => ({
        ...blk,
        content: {
          ...blk.content,
          cardFooterBlocks: [...(blk.content.cardFooterBlocks ?? []), freshBlock],
        },
      }));
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: appendOne(prev.blocks),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: appendOne(pg.blocks),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: appendOne(it.children),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(freshBlock.id);
    setInspectorMode('element');
    showSaveToast('ok', `Item Template "${tpl.name}" ditambahkan ke footer kartu.`);
  };

  const handleReorderBlock = (
    draggedId: string,
    targetId: string,
    position: 'before' | 'after' | 'inside'
  ) => {
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: reorderBlockInTree(prev.blocks, draggedId, targetId, position),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: reorderBlockInTree(pg.blocks, draggedId, targetId, position),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: reorderBlockInTree(it.children, draggedId, targetId, position),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(draggedId);
  };

  const handleMoveBlockToRoot = (draggedId: string) => {
    commitProject((prev) => {
      if (activeSubPageId && prev.pages) {
        return {
          ...prev,
          pages: prev.pages.map((pg) =>
            pg.id === activeSubPageId
              ? { ...pg, blocks: moveBlockToRootEnd(pg.blocks, draggedId) }
              : pg
          ),
        };
      }
      return {
        ...prev,
        blocks: moveBlockToRootEnd(prev.blocks, draggedId),
      };
    });
    setSelectedId(draggedId);
  };

  const handleMoveBlockIntoFnbAt = (
    draggedBlockId: string,
    fnbCatalogId: string,
    targetEntryKey: string,
    position: 'before' | 'after'
  ) => {
    if (!draggedBlockId || draggedBlockId === fnbCatalogId) return;
    commitProject((prev) => {
      const moveAndPosition = (list: BuilderBlock[]): BuilderBlock[] => {
        const moved = reorderBlockInTree(list, draggedBlockId, fnbCatalogId, 'inside');
        return updateBlockById(moved, fnbCatalogId, (cat) =>
          insertFnbBlockKeyNear(cat, draggedBlockId, targetEntryKey, position)
        );
      };
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: moveAndPosition(prev.blocks),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: moveAndPosition(pg.blocks),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: moveAndPosition(it.children),
              })),
            }
          : curNav,
      };
    });
    setSelectedId(draggedBlockId);
  };

  const remapBlocksForTheme = (
    blocks: BuilderBlock[],
    prevTheme: PageTheme,
    nextTheme: PageTheme
  ): BuilderBlock[] => {
    const eq = (a?: string, b?: string) =>
      Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

    return blocks.map((blk) => {
      const status = getBlockThemeStatus(blk, prevTheme);
      const isLocal = blk.style.themeOverrideMode === 'local';

      if (isLocal) {
        const nextTextColor = !status.tokens.textColor
          ? nextTheme.textColor
          : blk.style.textColor;
        const nextBgColor =
          !status.tokens.backgroundColor && blk.style.backgroundColor !== 'transparent'
            ? getDefaultBlockBgForTheme(blk, nextTheme)
            : blk.style.backgroundColor;
        const nextBorderColor = !status.tokens.borderColor
          ? nextTheme.borderColor
          : blk.style.borderColor;
        const nextAccent = (val?: string) =>
          !status.tokens.accentColor && eq(val, prevTheme.accentColor)
            ? nextTheme.accentColor
            : val;

        return {
          ...blk,
          style: {
            ...blk.style,
            textColor: nextTextColor,
            backgroundColor: nextBgColor,
            borderColor: nextBorderColor,
          },
          content: {
            ...blk.content,
            buttonBg: nextAccent(blk.content.buttonBg),
            buttonColor: nextAccent(blk.content.buttonColor),
            toggleButtonBg: nextAccent(blk.content.toggleButtonBg),
            sheetTriggerBg: nextAccent(blk.content.sheetTriggerBg),
            socialColor: nextAccent(blk.content.socialColor),
            fnbAccentColor: nextAccent(blk.content.fnbAccentColor),
            categoryActiveBg: nextAccent(blk.content.categoryActiveBg),
            lineColor:
              !status.tokens.borderColor && eq(blk.content.lineColor, prevTheme.borderColor)
                ? nextTheme.borderColor
                : blk.content.lineColor,
            actionSheetBlocks: blk.content.actionSheetBlocks
              ? remapBlocksForTheme(blk.content.actionSheetBlocks, prevTheme, nextTheme)
              : undefined,
            cardFooterBlocks: blk.content.cardFooterBlocks
              ? remapBlocksForTheme(blk.content.cardFooterBlocks, prevTheme, nextTheme)
              : undefined,
          },
          children: blk.children
            ? remapBlocksForTheme(blk.children, prevTheme, nextTheme)
            : undefined,
        };
      }

      return {
        ...blk,
        style: {
          ...blk.style,
          textColor:
            blk.style.useThemeTextColor !== false || eq(blk.style.textColor, prevTheme.textColor)
              ? nextTheme.textColor
              : blk.style.textColor,
          backgroundColor: eq(blk.style.backgroundColor, prevTheme.cardBg)
            ? nextTheme.cardBg
            : blk.style.backgroundColor,
          borderColor: eq(blk.style.borderColor, prevTheme.borderColor)
            ? nextTheme.borderColor
            : blk.style.borderColor,
        },
        content: {
          ...blk.content,
          buttonBg: eq(blk.content.buttonBg, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.buttonBg,
          buttonColor: eq(blk.content.buttonColor, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.buttonColor,
          toggleButtonBg: eq(blk.content.toggleButtonBg, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.toggleButtonBg,
          sheetTriggerBg: eq(blk.content.sheetTriggerBg, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.sheetTriggerBg,
          socialColor: eq(blk.content.socialColor, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.socialColor,
          fnbAccentColor: eq(blk.content.fnbAccentColor, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.fnbAccentColor,
          categoryActiveBg: eq(blk.content.categoryActiveBg, prevTheme.accentColor)
            ? nextTheme.accentColor
            : blk.content.categoryActiveBg,
          lineColor: eq(blk.content.lineColor, prevTheme.borderColor)
            ? nextTheme.borderColor
            : blk.content.lineColor,
          actionSheetBlocks: blk.content.actionSheetBlocks
            ? remapBlocksForTheme(blk.content.actionSheetBlocks, prevTheme, nextTheme)
            : undefined,
          cardFooterBlocks: blk.content.cardFooterBlocks
            ? remapBlocksForTheme(blk.content.cardFooterBlocks, prevTheme, nextTheme)
            : undefined,
        },
        children: blk.children
          ? remapBlocksForTheme(blk.children, prevTheme, nextTheme)
          : undefined,
      };
    });
  };

  const handleSelectTheme = (theme: PageTheme) => {
    const eq = (a?: string, b?: string) =>
      Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
    commitProject((prev) => {
      const curNav = resolveBottomNavbar(prev);
      return {
        ...prev,
        theme,
        blocks: remapBlocksForTheme(prev.blocks, prev.theme, theme),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: remapBlocksForTheme(pg.blocks, prev.theme, theme),
            }))
          : prev.pages,
        bottomNavbar: {
          ...curNav,
          barBg: eq(curNav.barBg, prev.theme.cardBg) ? theme.cardBg : curNav.barBg,
          textColor: eq(curNav.textColor, prev.theme.textColor) ? theme.textColor : curNav.textColor,
          accentColor: eq(curNav.accentColor, prev.theme.accentColor)
            ? theme.accentColor
            : curNav.accentColor,
          borderColor: eq(curNav.borderColor, prev.theme.borderColor)
            ? theme.borderColor
            : curNav.borderColor,
          items: curNav.items.map((it) => ({
            ...it,
            children: remapBlocksForTheme(it.children, prev.theme, theme),
          })),
        },
      };
    });
  };

  const handleUpdateAdvanceOptions = (patch: Partial<AdvanceOptions>) => {
    commitProject((prev) => ({
      ...prev,
      advanceOptions: {
        ...prev.advanceOptions,
        ...patch,
      },
    }));
  };

  const handleUpdateBlock = (id: string, updater: (block: BuilderBlock) => BuilderBlock) => {
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: updateBlockById(prev.blocks, id, updater),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: updateBlockById(pg.blocks, id, updater),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: updateBlockById(it.children, id, updater),
              })),
            }
          : curNav,
      };
    }, id);
  };

  const handleMoveBlock = (id: string, dir: 'up' | 'down') => {
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: moveBlockInTree(prev.blocks, id, dir),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: moveBlockInTree(pg.blocks, id, dir),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: moveBlockInTree(it.children, id, dir),
              })),
            }
          : curNav,
      };
    });
  };

  const handleDuplicateBlock = (id: string) => {
    if (!project) return;
    if (!effectivePermissions.editor) return;
    const topRes = duplicateBlockById(project.blocks, id);
    if (topRes.clonedId) {
      commitProject((prev) => ({
        ...prev,
        blocks: topRes.nextBlocks,
      }));
      setSelectedId(topRes.clonedId);
      return;
    }
    if (project.pages?.length) {
      let pageClonedId: string | null = null;
      const nextPages = project.pages.map((pg) => {
        const res = duplicateBlockById(pg.blocks, id);
        if (res.clonedId) pageClonedId = res.clonedId;
        return { ...pg, blocks: res.nextBlocks };
      });
      if (pageClonedId) {
        commitProject((prev) => ({
          ...prev,
          pages: nextPages,
        }));
        setSelectedId(pageClonedId);
        return;
      }
    }
    const curNav = resolveBottomNavbar(project);
    let navClonedId: string | null = null;
    const nextNavItems = curNav.items.map((it) => {
      const res = duplicateBlockById(it.children, id);
      if (res.clonedId) navClonedId = res.clonedId;
      return { ...it, children: res.nextBlocks };
    });
    if (navClonedId) {
      commitProject((prev) => ({
        ...prev,
        bottomNavbar: { ...resolveBottomNavbar(prev), items: nextNavItems },
      }));
      setSelectedId(navClonedId);
    }
  };

  const handleDeleteBlock = (id: string) => {
    if (project) {
      const target =
        findBlockById(project.blocks, id) ||
        (project.pages ?? []).map((pg) => findBlockById(pg.blocks, id)).find(Boolean) ||
        resolveBottomNavbar(project)
          .items.map((it) => findBlockById(it.children, id))
          .find(Boolean);
      if (target?.style?.locked) {
        showSaveToast('warn', 'Lapisan sedang terkunci. Buka kunci terlebih dahulu untuk menghapus.');
        return;
      }
    }
    commitProject((prev) => {
      const curNav = prev.bottomNavbar;
      return {
        ...prev,
        blocks: deleteBlockById(prev.blocks, id),
        pages: prev.pages
          ? prev.pages.map((pg) => ({
              ...pg,
              blocks: deleteBlockById(pg.blocks, id),
            }))
          : prev.pages,
        bottomNavbar: curNav
          ? {
              ...curNav,
              items: curNav.items.map((it) => ({
                ...it,
                children: deleteBlockById(it.children, id),
              })),
            }
          : curNav,
      };
    });
    if (selectedId === id) {
      setSelectedId(null);
      setSelectedSubLayerId(null);
    }
  };

  const handleToggleSubLayerVisibility = (blockId: string, subLayerId: string) => {
    handleUpdateBlock(blockId, (blk) => toggleSubLayerVisibility(blk, subLayerId));
  };

  const handleToggleSubLayerLock = (blockId: string, subLayerId: string) => {
    handleUpdateBlock(blockId, (blk) => toggleSubLayerLock(blk, subLayerId));
  };

  const handleDeleteSubLayer = (blockId: string, subLayerId: string) => {
    if (project) {
      const parent =
        findBlockById(project.blocks, blockId) ||
        (project.pages ?? []).map((pg) => findBlockById(pg.blocks, blockId)).find(Boolean) ||
        resolveBottomNavbar(project)
          .items.map((it) => findBlockById(it.children, blockId))
          .find(Boolean);
      if (parent?.content?.lockedSubLayers?.includes(subLayerId)) {
        showSaveToast('warn', 'Sub-lapisan sedang terkunci. Buka kunci terlebih dahulu untuk menghapus.');
        return;
      }
    }
    handleUpdateBlock(blockId, (blk) => deleteSubLayerIndependently(blk, subLayerId));
    if (selectedId === blockId && selectedSubLayerId === subLayerId) {
      setSelectedSubLayerId(null);
    }
  };

  const handleBackup = () => {
    if (!project) return;
    if (!effectivePermissions.export_backup) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin ekspor/backup.');
      return;
    }
    const json = JSON.stringify(project, null, 2);
    downloadTextFile(
      `${slugifyFilename(project.title, 'lynk-backup')}.json`,
      json,
      'application/json;charset=utf-8'
    );
  };

  const handleBackupAll = () => {
    if (!effectivePermissions.export_backup) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin backup seluruh usaha.');
      return;
    }
    const json = JSON.stringify(workspace, null, 2);
    downloadTextFile(
      `lynk-semua-usaha-${workspace.projects.length}.json`,
      json,
      'application/json;charset=utf-8'
    );
  };

  const persistActiveRecord = useCallback(
    async (
      targetRecord: ProjectRecord,
      publishNow = false,
      overrideRevision?: number
    ): Promise<{ ok: boolean; conflict?: boolean; error?: string }> => {
      const allowed = publishNow ? effectivePermissions.publishing : effectivePermissions.editor;
      if (!allowed) {
        return {
          ok: false,
          error: publishNow
            ? 'Akun Anda tidak memiliki izin publikasi.'
            : 'Akun Anda hanya memiliki mode lihat (tidak dapat menyimpan perubahan).',
        };
      }
      setIsSaving(true);
      setSyncState('syncing');
      setSyncError(null);

      const recordToSend: ProjectRecord =
        typeof overrideRevision === 'number'
          ? { ...targetRecord, revision: overrideRevision }
          : targetRecord;

      if (pendingLivePatchRef.current?.projectId === targetRecord.id) {
        if (livePatchTimerRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(livePatchTimerRef.current);
          livePatchTimerRef.current = null;
        }
        pendingLivePatchRef.current = null;
      }
      if (localDraftSaveTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(localDraftSaveTimerRef.current);
        localDraftSaveTimerRef.current = null;
      }

      const html = generateProjectHtml(recordToSend.project, { projectId: recordToSend.id });
      const res = await saveProjectToServer(recordToSend, html, publishNow, { liveSync: true });

      if (res.conflict) {
        setIsSaving(false);
        setSyncState('conflict');
        setSyncError(res.error || 'Konflik revisi dengan versi server.');
        setConflictState({
          localRecord: targetRecord,
          serverRecord: res.serverRecord,
          currentRevision: res.currentRevision,
        });
        return { ok: false, conflict: true, error: res.error };
      }

      if (!res.ok) {
        setIsSaving(false);
        const isAuthOrForbidden = res.status === 401 || res.status === 403 || res.status === 409;
        if (!isAuthOrForbidden) {
          void saveWorkspaceScoped(workspaceRef.current, authUser?.id).then((localRes) => {
            if (!localRes.ok && localRes.error) setStorageError(localRes.error);
          });
        }
        setSyncState(isAuthOrForbidden ? 'error' : 'local_saved');
        setSyncError(res.error || 'Sinkronisasi server tertunda; tersimpan lokal.');
        return { ok: false, error: res.error };
      }

      retryBackoffRef.current = 5000;
      setConflictState(null);
      const savedAt = res.savedAt || Date.now();
      const nextIsPublished =
        typeof res.isPublished === 'boolean'
          ? res.isPublished
          : publishNow || Boolean(targetRecord.project.publishing?.isPublished);

      const syncedRecord: ProjectRecord = {
        ...targetRecord,
        revision: res.revision ?? targetRecord.revision ?? 1,
        updatedAt: savedAt,
        lastSavedAt: savedAt,
        project: {
          ...targetRecord.project,
          publishing: {
            ...resolveProjectPublishing(targetRecord.project),
            slug: res.slug || resolveProjectPublishing(targetRecord.project).slug,
            isPublished: nextIsPublished,
          },
        },
      };

      const nextWorkspaceSnapshot = {
        ...workspaceRef.current,
        projects: workspaceRef.current.projects.map((p) => {
          if (p.id !== targetRecord.id) return p;
          if (p.updatedAt > targetRecord.updatedAt) {
            return {
              ...p,
              revision: syncedRecord.revision,
              lastSavedAt: savedAt,
              project: {
                ...p.project,
                publishing: {
                  ...resolveProjectPublishing(p.project),
                  slug:
                    syncedRecord.project.publishing?.slug ||
                    resolveProjectPublishing(p.project).slug,
                  isPublished: syncedRecord.project.publishing?.isPublished ?? false,
                },
              },
            };
          }
          return syncedRecord;
        }),
      };

      workspaceRef.current = nextWorkspaceSnapshot;
      setWorkspace(nextWorkspaceSnapshot);
      void saveWorkspaceScoped(nextWorkspaceSnapshot, authUser?.id).then((localRes) => {
        if (!localRes.ok && localRes.error) {
          setStorageError(localRes.error);
        } else if (localRes.ok) {
          setStorageError(null);
        }
      });

      if (
        authUser &&
        authUser.unitScope !== 'all' &&
        !authUser.unitScope.includes(targetRecord.id)
      ) {
        const me = await fetchAuthMe();
        if (me.user) setAuthUser(me.user);
        setPendingCreatedIds((prev) => prev.filter((id) => id !== targetRecord.id));
      }

      const editedDuringSave =
        (latestProjectUpdatedAtRef.current[targetRecord.id] ?? 0) > targetRecord.updatedAt;
      setSyncState(editedDuringSave ? 'pending' : 'server_saved');
      setSyncError(null);
      setIsSaving(false);
      return res;
    },
    [authUser, effectivePermissions.editor, effectivePermissions.publishing]
  );

  const handleSaveProject = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const latest =
      workspaceRef.current.projects.find((p) => p.id === workspaceRef.current.activeProjectId) ??
      activeRecord;
    if (!latest) return { ok: false, error: 'Proyek tidak ditemukan.' };
    const res = await persistActiveRecord(latest, false);
    if (res.ok) {
      showSaveToast('ok', `Perubahan "${latest.project.title}" berhasil disimpan ke database.`);
    } else if (!res.conflict) {
      showSaveToast('warn', res.error || 'Tersimpan lokal, sinkronisasi database tertunda.');
    }
    return { ok: Boolean(res.ok), error: res.error };
  }, [activeRecord, persistActiveRecord, showSaveToast]);

  const syncFromServerQuietly = useCallback(
    async (force = false) => {
      if (!authUser || isSaving || conflictState || backgroundSyncInFlightRef.current) return;
      const now = Date.now();
      if (!force && now - lastBackgroundSyncAtRef.current < 3000) return;
      lastBackgroundSyncAtRef.current = now;
      backgroundSyncInFlightRef.current = true;

      try {
        const me = await fetchAuthMe();
        if (!me.authenticated || !me.user) return;

        const nextUser = me.user;
        const canAccessControl =
          nextUser.role === 'super_admin' || Boolean(nextUser.permissions?.access_control);

        const [serverProjects, fetchedAccess, fetchedAppearance] = await Promise.all([
          fetchProjectsFromServer(),
          canAccessControl ? fetchAccessSettings() : Promise.resolve(null),
          fetchUiAppearanceSettingsFromServer(),
        ]);

        setAuthUser((prev) => {
          if (
            prev &&
            prev.role === nextUser.role &&
            prev.isActive === nextUser.isActive &&
            JSON.stringify(prev.unitScope) === JSON.stringify(nextUser.unitScope) &&
            JSON.stringify(prev.permissions) === JSON.stringify(nextUser.permissions)
          ) {
            return prev;
          }
          return nextUser;
        });

        if (fetchedAccess) {
          setAccessSettings(fetchedAccess);
        }
        if (fetchedAppearance) {
          setUiAppearanceSettings((prev) =>
            prev.updatedAt === fetchedAppearance.updatedAt &&
            JSON.stringify(prev.labels) === JSON.stringify(fetchedAppearance.labels) &&
            JSON.stringify(prev.hiddenKeys ?? {}) ===
              JSON.stringify(fetchedAppearance.hiddenKeys ?? {})
              ? prev
              : fetchedAppearance
          );
        }

        if (serverProjects) {
          setWorkspace((prev) => {
            const merged = mergeServerAndLocalWorkspace(prev, serverProjects, nextUser);
            const changed =
              merged.activeProjectId !== prev.activeProjectId ||
              merged.projects.length !== prev.projects.length ||
              merged.projects.some((mp, idx) => {
                const lp = prev.projects[idx];
                return (
                  !lp ||
                  lp.id !== mp.id ||
                  (lp.revision ?? 1) !== (mp.revision ?? 1) ||
                  (lp.lastSavedAt ?? 0) !== (mp.lastSavedAt ?? 0)
                );
              });
            if (!changed) return prev;
            return merged;
          });
        }
      } finally {
        backgroundSyncInFlightRef.current = false;
      }
    },
    [authUser, conflictState, isSaving]
  );

  const syncFromServerQuietlyRef = useRef(syncFromServerQuietly);
  syncFromServerQuietlyRef.current = syncFromServerQuietly;

  // Real-time WebSocket collaboration connection, live cursors, live canvas sync & unified saving
  useEffect(() => {
    if (!authUser) {
      collabClientRef.current?.dispose();
      collabClientRef.current = null;
      collabSelfConnIdRef.current = null;
      setCollabSelfConnId(null);
      setRoomPeers([]);
      setRemoteCursors({});
      setRemoteUpdatePrompt(null);
      return;
    }

    const client = new CollabSocketClient({
      onSelfConnected: (connId) => {
        collabSelfConnIdRef.current = connId;
        setCollabSelfConnId(connId);
      },
      onDisconnected: () => {
        collabSelfConnIdRef.current = null;
        setCollabSelfConnId(null);
        setRoomPeers([]);
        setRemoteCursors({});
      },
      onPresenceUpdate: (projectId, peers) => {
        if (projectId !== activeRecordIdRef.current) return;
        const selfUserId = authUserRef.current?.id ?? null;
        const filteredPeers = peers.filter((p) => {
          if (collabSelfConnIdRef.current && p.connectionId === collabSelfConnIdRef.current) {
            return false;
          }
          if (selfUserId && p.userId === selfUserId) return false;
          return true;
        });
        setRoomPeers(filteredPeers);
        setRemoteCursors((prev) => {
          const activeConnIds = new Set(filteredPeers.map((p) => p.connectionId));
          const next: Record<string, RemoteCursorEntry> = {};
          for (const peer of filteredPeers) {
            if (peer.cursor) {
              next[peer.connectionId] = {
                connectionId: peer.connectionId,
                userId: peer.userId,
                name: peer.name,
                color: peer.color,
                cursor: peer.cursor,
              };
            } else if (prev[peer.connectionId]) {
              next[peer.connectionId] = prev[peer.connectionId];
            }
          }
          for (const key of Object.keys(next)) {
            if (!activeConnIds.has(key)) delete next[key];
          }
          return next;
        });
      },
      onCursorUpdate: (evt) => {
        if (evt.projectId !== activeRecordIdRef.current) return;
        if (evt.connectionId === collabSelfConnIdRef.current) return;
        if (authUserRef.current?.id && evt.userId === authUserRef.current.id) return;
        setRemoteCursors((prev) => {
          if (!evt.cursor) {
            if (!(evt.connectionId in prev)) return prev;
            const next = { ...prev };
            delete next[evt.connectionId];
            return next;
          }
          return {
            ...prev,
            [evt.connectionId]: {
              connectionId: evt.connectionId,
              userId: evt.userId,
              name: evt.name,
              color: evt.color,
              cursor: evt.cursor,
            },
          };
        });
      },
      onCanvasAck: (evt) => {
        const prevVer = liveVersionByProjectRef.current[evt.projectId] ?? 0;
        if (evt.liveVersion >= prevVer) {
          liveVersionByProjectRef.current[evt.projectId] = evt.liveVersion;
        }
      },
      onCanvasSynced: () => {
        // Pure Manual Save mode: ignore unsaved in-memory remote canvas patches;
        // only explicit Save (project:updated) updates non-editing peers.
      },
      onProjectUpdated: (evt) => {
        const srvRec = evt.record;
        if (!srvRec?.id || !srvRec?.project) return;
        const normalizedSrv: ProjectRecord = {
          id: srvRec.id,
          revision: typeof srvRec.revision === 'number' ? srvRec.revision : 1,
          project: normalizeProject(srvRec.project),
          updatedAt: typeof srvRec.updatedAt === 'number' ? srvRec.updatedAt : Date.now(),
          lastSavedAt:
            typeof srvRec.lastSavedAt === 'number'
              ? srvRec.lastSavedAt
              : srvRec.updatedAt || Date.now(),
        };

        if (typeof evt.liveVersion === 'number') {
          liveVersionByProjectRef.current[normalizedSrv.id] = Math.max(
            liveVersionByProjectRef.current[normalizedSrv.id] ?? 0,
            evt.liveVersion
          );
        }

        const currentWs = workspaceRef.current;
        const existingLocal = currentWs.projects.find((p) => p.id === normalizedSrv.id);
        if (!existingLocal) {
          setWorkspace((prev) => {
            if (prev.projects.some((p) => p.id === normalizedSrv.id)) return prev;
            return {
              ...prev,
              activeProjectId: prev.activeProjectId || normalizedSrv.id,
              projects: [...prev.projects, normalizedSrv],
            };
          });
          setConflictState((prev) =>
            prev?.localRecord.id === normalizedSrv.id ? null : prev
          );
          setRemoteUpdatePrompt((prev) =>
            prev?.record.id === normalizedSrv.id ? null : prev
          );
          if (
            normalizedSrv.id === activeRecordIdRef.current &&
            evt.updatedBy.id !== authUserRef.current?.id
          ) {
            setSyncState('server_saved');
            showSaveToast(
              'ok',
              `${evt.updatedBy.name} ${evt.eventType === 'published' ? 'menayangkan' : 'menambahkan'} "${normalizedSrv.project.title}".`
            );
          }
          return;
        }

        const isFromOtherUser = evt.updatedBy.id !== authUserRef.current?.id;
        const localHasUnsaved =
          (existingLocal.updatedAt ?? 0) > (existingLocal.lastSavedAt ?? 0);
        // If current user is actively editing, never overwrite their canvas;
        // Last-Write-Wins lets whichever user clicks Save last become the saved version.
        const keepLocalDraft = isFromOtherUser && localHasUnsaved;

        setWorkspace((prev) => {
          const nextWs = {
            ...prev,
            projects: prev.projects.map((p) => {
              if (p.id !== normalizedSrv.id) return p;
              const pHasUnsaved = (p.updatedAt ?? 0) > (p.lastSavedAt ?? 0);
              const localEditedAfterServerSave =
                (latestProjectUpdatedAtRef.current[p.id] ?? 0) >
                (normalizedSrv.lastSavedAt ?? normalizedSrv.updatedAt);
              if ((isFromOtherUser && pHasUnsaved) || localEditedAfterServerSave) {
                return {
                  ...p,
                  revision: Math.max(p.revision ?? 1, normalizedSrv.revision ?? 1),
                };
              }
              return {
                ...normalizedSrv,
                updatedAt: normalizedSrv.lastSavedAt ?? normalizedSrv.updatedAt,
              };
            }),
          };
          workspaceRef.current = nextWs;
          void saveWorkspaceScoped(nextWs, authUserRef.current?.id);
          return nextWs;
        });

        setConflictState((prev) =>
          prev?.localRecord.id === normalizedSrv.id ? null : prev
        );
        setRemoteUpdatePrompt((prev) =>
          prev?.record.id === normalizedSrv.id ? null : prev
        );

        if (normalizedSrv.id === activeRecordIdRef.current) {
          if (!keepLocalDraft) {
            setSyncState('server_saved');
            setSyncError(null);
          }
          if (isFromOtherUser) {
            showSaveToast(
              'ok',
              keepLocalDraft
                ? `${evt.updatedBy.name} baru menyimpan "${normalizedSrv.project.title}". Klik Simpan jika ingin memakai versi Anda.`
                : `${evt.updatedBy.name} ${evt.eventType === 'published' ? 'menayangkan' : 'menyimpan'} "${normalizedSrv.project.title}".`
            );
          }
        }
      },
      onProjectDeleted: (evt) => {
        const wasActive = evt.projectId === activeRecordIdRef.current;
        delete latestProjectUpdatedAtRef.current[evt.projectId];
        delete liveVersionByProjectRef.current[evt.projectId];
        setWorkspace((prev) => {
          if (!prev.projects.some((p) => p.id === evt.projectId)) return prev;
          const remaining = prev.projects.filter((p) => p.id !== evt.projectId);
          const nextActive =
            prev.activeProjectId === evt.projectId ? remaining[0]?.id ?? '' : prev.activeProjectId;
          return {
            ...prev,
            activeProjectId: nextActive,
            projects: remaining,
          };
        });
        setConflictState((prev) => (prev?.localRecord.id === evt.projectId ? null : prev));
        setRemoteUpdatePrompt((prev) => (prev?.record.id === evt.projectId ? null : prev));
        if (wasActive && evt.deletedBy.id !== authUserRef.current?.id) {
          showSaveToast('warn', `Unit usaha ini dihapus oleh ${evt.deletedBy.name}.`);
        }
      },
      onAccessUpdated: () => {
        void syncFromServerQuietlyRef.current(true);
      },
      onAppearanceUpdated: (settings) => {
        setUiAppearanceSettings(settings);
      },
      onReconnected: () => {
        const cur = workspaceRef.current.projects.find(
          (p) => p.id === activeRecordIdRef.current
        );
        const curUnsaved = Boolean(cur && (cur.updatedAt ?? 0) > (cur.lastSavedAt ?? 0));
        if (!curUnsaved) {
          void syncFromServerQuietlyRef.current(true);
        }
      },
    });

    collabClientRef.current = client;
    client.connect();
    client.joinProjectRoom(activeRecordIdRef.current, selectedIdRef.current);

    return () => {
      flushPendingLiveCanvasPatch();
      client.dispose();
      if (collabClientRef.current === client) {
        collabClientRef.current = null;
      }
      collabSelfConnIdRef.current = null;
      setRoomPeers([]);
      setRemoteCursors({});
    };
  }, [authUser?.id, flushPendingLiveCanvasPatch, showSaveToast]);

  useEffect(() => {
    const client = collabClientRef.current;
    if (!client || !authUser?.id) return;
    flushPendingLiveCanvasPatch();
    setRoomPeers([]);
    setRemoteCursors({});
    setRemoteUpdatePrompt((prev) => (prev?.record.id === activeRecord?.id ? prev : null));
    client.joinProjectRoom(activeRecord?.id ?? null, selectedIdRef.current);
  }, [authUser?.id, activeRecord?.id, flushPendingLiveCanvasPatch]);

  useEffect(() => {
    const client = collabClientRef.current;
    if (!client || !authUser?.id || !activeRecord?.id) return;
    client.selectBlock(activeRecord.id, selectedId);
  }, [authUser?.id, activeRecord?.id, selectedId]);

  // Periodically clear idle remote cursors (>15s without movement)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setRemoteCursors((prev) => {
        let changed = false;
        const next: Record<string, RemoteCursorEntry> = {};
        for (const [key, entry] of Object.entries(prev)) {
          if (now - entry.cursor.updatedAt <= 15_000) {
            next[key] = entry;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  // Manual Save mode: mark pending state when edits exist, never auto-save to server.
  useEffect(() => {
    if (!isHydratedRef.current || !authUser || !effectivePermissions.editor) return;
    if (!activeRecord) return;
    if (syncState === 'conflict' || isSaving) return;

    const unsaved = activeRecord.updatedAt > (activeRecord.lastSavedAt ?? 0);
    if (unsaved && syncState !== 'local_saved' && syncState !== 'pending') {
      setSyncState('pending');
    }
  }, [activeRecord, authUser, effectivePermissions.editor, isSaving, syncState]);

  // Warn before closing tab if there are unsaved changes (manual Save required)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedChanges]);

  // Keep browser URL (?usaha=<slug>) and localStorage in sync with active business across refreshes
  useEffect(() => {
    if (!isHydratedRef.current || !activeRecord) return;
    writeActiveProjectSelectionToBrowser(activeRecord, authUser?.id);
  }, [
    activeRecord?.id,
    activeRecord?.project.publishing?.slug,
    activeRecord?.project.title,
    authUser?.id,
  ]);

  // Pure Manual Save mode: background 12s polling & focus/visibility auto-sync disabled
  // so edits never jump or get overwritten. Cross-user saves sync via explicit Save (Last-Write-Wins).

  useEffect(() => {
    const onOnline = () => {
      if (authUserRef.current && !hasUnsavedChanges) {
        void syncFromServerQuietlyRef.current(true);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [authUser?.id, hasUnsavedChanges]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveProject();
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        if (!isEditable && canUndo) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        if (!isEditable && canRedo) {
          e.preventDefault();
          handleRedo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !isEditable) {
        if (selectedIdRef.current && window.getSelection()?.toString() === '') {
          e.preventDefault();
          handleCopyBlock(selectedIdRef.current);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && !isEditable) {
        if (copiedBlock) {
          e.preventDefault();
          handlePasteBlock();
        }
        return;
      }
      if (!isEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const lowerKey = e.key.toLowerCase();
        if (lowerKey === 'v') {
          setCanvasInteractionMode('pointer');
          return;
        }
        if (lowerKey === 'd' || lowerKey === 'h') {
          setCanvasInteractionMode('drag');
          return;
        }
        if (e.key === 'Escape' && selectedSubLayerId) {
          setSelectedSubLayerId(null);
          setLayerFocusNonce((n) => n + 1);
          return;
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditable && !e.ctrlKey && !e.metaKey) {
        if (selectedIdRef.current && window.getSelection()?.toString() === '') {
          e.preventDefault();
          if (selectedSubLayerId) {
            handleDeleteSubLayer(selectedIdRef.current, selectedSubLayerId);
          } else {
            handleDeleteBlock(selectedIdRef.current);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canRedo, canUndo, copiedBlock, handleCopyBlock, handlePasteBlock, handleRedo, handleSaveProject, handleUndo, selectedSubLayerId]);

  const handleApplyDomainAndAds = async (
    nextPublishing: ProjectPublishingConfig,
    nextAdsConfig: ProjectAdsConfig,
    publishNow: boolean
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!activeRecord) {
      return { ok: false, error: 'Tidak ada unit usaha aktif dalam cakupan akun Anda.' };
    }
    if (!effectivePermissions.publishing && !effectivePermissions.ads_wa) {
      return { ok: false, error: 'Akun Anda tidak memiliki izin pengaturan domain/iklan.' };
    }
    const now = Date.now();
    const updatedProject: BuilderProject = {
      ...activeRecord.project,
      publishing: effectivePermissions.publishing ? nextPublishing : activeRecord.project.publishing,
      adsConfig: effectivePermissions.ads_wa ? nextAdsConfig : activeRecord.project.adsConfig,
    };
    const updatedRecord: ProjectRecord = {
      ...activeRecord,
      project: updatedProject,
      updatedAt: now,
    };
    const res = await persistActiveRecord(updatedRecord, publishNow);
    if (res.ok) {
      showSaveToast(
        'ok',
        publishNow
          ? `Unit usaha tayang di /${nextPublishing.slug}`
          : 'Pengaturan Domain, Slug & Iklan tersimpan.'
      );
    }
    return res;
  };

  const handleSaasSiteCreated = useCallback(
    (result: { record: ProjectRecord; user?: AuthUser; livePath: string }) => {
      const normalizedRecord: ProjectRecord = {
        ...result.record,
        project: normalizeProject(result.record.project),
      };
      if (result.user) {
        setAuthUser(result.user);
      }
      setWorkspace((prev) => {
        const filtered = prev.projects.filter((p) => p.id !== normalizedRecord.id);
        const next: WorkspaceBundle = {
          ...prev,
          activeProjectId: normalizedRecord.id,
          projects: [normalizedRecord, ...filtered],
        };
        void saveWorkspaceScoped(next, result.user?.id ?? authUserRef.current?.id);
        return next;
      });
      latestProjectUpdatedAtRef.current[normalizedRecord.id] = normalizedRecord.updatedAt;
      syncSelectionForProject(normalizedRecord.project);
      setActivePage('editor');
      setShowSaasOnboarding(false);
      setSyncState('server_saved');
      setSyncError(null);
      showSaveToast(
        'ok',
        `Web "${normalizedRecord.project.title}" siap diedit! Link Anda: ${result.livePath}`
      );
    },
    [showSaveToast, syncSelectionForProject]
  );

  const handleSaveBusinessSettings = async ({
    title,
    nextPublishing,
    nextWhatsappCenter,
    publishNow,
  }: {
    title: string;
    nextPublishing: ProjectPublishingConfig;
    nextWhatsappCenter?: WhatsappCenterConfig;
    publishNow: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!activeRecord) {
      return { ok: false, error: 'Tidak ada unit usaha aktif dalam cakupan akun Anda.' };
    }
    if (!effectivePermissions.editor && !effectivePermissions.publishing) {
      return { ok: false, error: 'Akun Anda tidak memiliki izin pengaturan usaha.' };
    }
    const now = Date.now();
    const nextCartCheckout =
      nextWhatsappCenter && activeRecord.project.cartCheckout
        ? {
            ...activeRecord.project.cartCheckout,
            whatsappNumber: nextWhatsappCenter.mainPhone,
            ...(Array.isArray(activeRecord.project.cartCheckout.waContacts) &&
            activeRecord.project.cartCheckout.waContacts.length > 0
              ? {
                  waContacts: activeRecord.project.cartCheckout.waContacts.map((c, idx, arr) =>
                    c.isPrimary || (!arr.some((x) => x.isPrimary) && idx === 0)
                      ? { ...c, phone: nextWhatsappCenter.mainPhone, isPrimary: true }
                      : c
                  ),
                }
              : {}),
            updatedAt: now,
          }
        : activeRecord.project.cartCheckout;
    const updatedProject: BuilderProject = {
      ...activeRecord.project,
      title,
      publishing: effectivePermissions.publishing ? nextPublishing : activeRecord.project.publishing,
      whatsappCenter: nextWhatsappCenter ?? activeRecord.project.whatsappCenter,
      ...(nextCartCheckout ? { cartCheckout: nextCartCheckout } : {}),
    };
    const updatedRecord: ProjectRecord = {
      ...activeRecord,
      project: updatedProject,
      updatedAt: now,
    };
    const res = await persistActiveRecord(updatedRecord, publishNow);
    if (res.ok) {
      showSaveToast(
        'ok',
        publishNow
          ? `Unit usaha tayang di /${nextPublishing.slug}`
          : 'Pengaturan identitas & publikasi usaha tersimpan.'
      );
    }
    return res;
  };

  const handleSaveAccessSettings = async (nextSettings: AccessSettingsConfig) => {
    const res = await saveAccessSettings(nextSettings);
    setAccessSettings(res.settings);
    // Refresh current auth user permissions if updated
    const me = await fetchAuthMe();
    if (me.user) setAuthUser(me.user);
    if (res.ok) {
      showSaveToast(
        'ok',
        res.settings.allUsersSuperAdmin
          ? 'Setting akses tersimpan — semua akun aktif sebagai Super Admin (Full Fitur).'
          : 'Setting akses akun berhasil disimpan.'
      );
    } else {
      showSaveToast('warn', res.error || 'Setting akses disimpan lokal.');
    }
    return res;
  };

  const handleDownloadHtml = (targetRecord: ProjectRecord) => {
    if (!effectivePermissions.export_backup) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin mengunduh HTML.');
      return;
    }
    const html = generateProjectHtml(targetRecord.project, {
      projectId: targetRecord.id,
      publicOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
    });
    downloadTextFile(
      `${slugifyFilename(targetRecord.project.title, 'halaman-usaha')}.html`,
      html,
      'text/html;charset=utf-8'
    );
  };

  const handleImportData = (payload: ImportedPayload) => {
    if (!effectivePermissions.export_backup || !effectivePermissions.projects) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin mengimpor proyek.');
      return;
    }
    if (!isHydratedRef.current) hasUserMutatedBeforeHydrationRef.current = true;
    if (payload.kind === 'single') {
      const sanitized = sanitizeBuilderProject(payload.project);
      const imported = normalizeProject(sanitized);
      const newId = createId('proj');
      const nextRecord: ProjectRecord = {
        id: newId,
        revision: 1,
        project: imported,
        updatedAt: Date.now(),
        lastSavedAt: 0,
      };
      setWorkspace((prev) => ({
        ...prev,
        activeProjectId: newId,
        projects: [...prev.projects, nextRecord],
      }));
      setPendingCreatedIds((prev) => [...prev, newId]);
      syncSelectionForProject(imported);
      return;
    }

    const importedRecords: ProjectRecord[] = payload.bundle.projects
      .filter((r) => r && r.project && Array.isArray(r.project.blocks) && r.project.theme)
      .map((r) => ({
        id: createId('proj'),
        revision: 1,
        project: normalizeProject(sanitizeBuilderProject(r.project)),
        updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
        lastSavedAt: 0,
      }));

    if (importedRecords.length === 0) return;

    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: importedRecords[0].id,
      projects: [...prev.projects, ...importedRecords],
    }));
    setPendingCreatedIds((prev) => [...prev, ...importedRecords.map((r) => r.id)]);
    syncSelectionForProject(importedRecords[0].project);
  };

  const handleCopyHtml = async () => {
    if (!activeRecord || !project) return;
    if (!effectivePermissions.export_backup) {
      showSaveToast('warn', 'Akun Anda tidak memiliki izin menyalin HTML.');
      return;
    }
    const html = generateProjectHtml(project, { projectId: activeRecord.id });
    const ok = await copyTextToClipboard(html);
    if (ok) {
      setCopyWarning(null);
      showSaveToast('ok', 'Kode HTML berhasil disalin ke clipboard.');
    } else {
      setSystemSubTab('backup_html');
      setActivePage('setting_sistem');
      setCopyWarning('Browser membatasi akses clipboard otomatis. Gunakan tombol Salin Kode atau Unduh .html.');
      setTimeout(() => setCopyWarning(null), 4000);
    }
  };

  const findBlockAndNavParent = (): {
    block: BuilderBlock | null;
    navItemId: string | null;
    navItemLabel: string | null;
  } => {
    if (!project || !bottomNavbar) return { block: null, navItemId: null, navItemLabel: null };
    const topFound = findBlockById(project.blocks, selectedId);
    if (topFound) return { block: topFound, navItemId: null, navItemLabel: null };
    for (const pg of project.pages ?? []) {
      const pgFound = findBlockById(pg.blocks, selectedId);
      if (pgFound) return { block: pgFound, navItemId: null, navItemLabel: null };
    }
    if (bottomNavbar.enabled) {
      for (const navItem of bottomNavbar.items) {
        const childFound = findBlockById(navItem.children, selectedId);
        if (childFound) {
          return { block: childFound, navItemId: navItem.id, navItemLabel: navItem.label };
        }
      }
    }
    return { block: null, navItemId: null, navItemLabel: null };
  };

  const {
    block: selectedBlock,
    navItemId: selectedParentNavId,
    navItemLabel: selectedParentNavLabel,
  } = findBlockAndNavParent();
  const selectedSubLayer = findExtractedSubLayer(selectedBlock, selectedSubLayerId);

  if (authLoading) {
    return (
      <div className="h-screen w-screen bg-[#F7F9F8] flex items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-xs text-xs font-semibold text-slate-600">
          Memeriksa sesi akun &amp; koneksi PostgreSQL...
        </div>
      </div>
    );
  }

  if ((requireAuthForBuilder && !authUser) || forceLoginView) {
    return (
      <LoginPage
        needsSetup={needsSetup}
        demoModeAvailable={authMeta.demoModeAvailable}
        demoAccountsSeeded={authMeta.demoAccountsSeeded}
        roleSummary={authMeta.roleSummary}
        onDemoSeeded={async () => {
          await refreshAuthMeta();
        }}
        onSuccess={(user) => void handleAuthSuccess(user)}
      />
    );
  }

  if (authUser && showProductSelector) {
    return (
      <ProductSelectorPage
        authUser={authUser}
        studioProjectCount={visibleProjects.length}
        initialEcosystemMe={ecosystemMe}
        onSelectStudio={handleEnterStudioFromSelector}
        onLogout={() => void handleLogout()}
      />
    );
  }

  const renderMainWorkspace = () => {
    if (activePage === 'analitik' && effectivePermissions.analytics) {
      return (
        <WaTrafficDashboardModal
          asPage
          projects={visibleProjects}
          activeProjectId={activeRecord?.id ?? ''}
          onSelectProject={handleSelectProject}
          onOpenDomainSettings={(id) => {
            handleSelectProject(id);
            if (effectivePermissions.publishing) {
              setSystemSubTab('domain');
              setActivePage('setting_sistem');
            } else if (effectivePermissions.ads_wa) {
              setActivePage('ads');
            }
          }}
        />
      );
    }

    if (activePage === 'setting_sistem') {
      return (
        <SystemSettingsPage
          activeTab={systemSubTab}
          onChangeTab={setSystemSubTab}
          permissions={effectivePermissions}
          projects={visibleProjects}
          activeRecord={activeRecord}
          accessSettings={accessSettings}
          demoModeAvailable={authMeta.demoModeAvailable}
          onDemoSeeded={async () => {
            await refreshAuthMeta();
          }}
          onSaveAccessSettings={handleSaveAccessSettings}
          onAccessSettingsSynced={(next) => setAccessSettings(next)}
          onApiSaved={(nextApi) => {
            setRequireAuthForBuilder(nextApi.requireAuthForBuilder);
          }}
          onRestoreCompleted={() => {
            hasUserMutatedBeforeHydrationRef.current = false;
            isHydratedRef.current = false;
            void hydrateWorkspaceAndSettings(authUser);
          }}
          onSelectProject={handleSelectProject}
          onCreateProject={handleCreateProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onDownloadHtml={handleDownloadHtml}
          onBackupProject={handleBackup}
          onBackupAll={handleBackupAll}
          onCopyHtml={() => void handleCopyHtml()}
          onImportData={handleImportData}
          onApplyDomainAndAds={handleApplyDomainAndAds}
          onNavigateToAds={() => {
            if (effectivePermissions.ads_wa || effectivePermissions.publishing) {
              setActivePage('ads');
            }
          }}
          onNavigateToDashboard={() => {
            if (effectivePermissions.analytics) {
              setActivePage('analitik');
            }
          }}
          onNavigateToEditor={() => setActivePage('editor')}
        />
      );
    }

    if (!activeRecord || !project || !bottomNavbar) {
      return (
        <div className="flex-1 flex items-center justify-center p-6 bg-[#F0F5FA]">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#DCE5EF] p-6 text-center space-y-3 shadow-xs">
            <h2 className="text-base font-bold text-[#17243D]">
              Mulai Buat Web Usaha Pertama Anda
            </h2>
            <p className="text-xs text-[#51637D] leading-relaxed">
              Masukkan nama usaha Anda untuk mendapatkan alamat link langsung (domain/nama-usaha), lalu pilih Template Web siap pakai untuk langsung diedit dan ditayangkan.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {authUser && (
                <button
                  type="button"
                  onClick={() => setShowSaasOnboarding(true)}
                  className="px-4 py-2 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Buat Web Usaha &amp; Pilih Template
                </button>
              )}
              {authUser && (
                <button
                  type="button"
                  onClick={() => void syncFromServerQuietly(true)}
                  className="px-4 py-2 rounded-xl border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[#17243D] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cek Ulang Akses
                </button>
              )}
              {authUser && (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="px-4 py-2 rounded-xl border border-[#DCE5EF] bg-white hover:bg-rose-50 hover:text-rose-700 text-[#17243D] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Keluar Akun
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (activePage === 'ads' && (effectivePermissions.ads_wa || effectivePermissions.publishing)) {
      return (
        <DomainAndAdsModal
          asPage
          visibleTabs={['pixels', 'wa_addon']}
          initialTab="pixels"
          activeRecord={activeRecord}
          allProjects={visibleProjects}
          onApplySettings={handleApplyDomainAndAds}
        />
      );
    }

    if (activePage === 'setting_usaha') {
      return (
        <BusinessSettingsPage
          activeRecord={activeRecord}
          allProjects={visibleProjects}
          permissions={effectivePermissions}
          canDelete={visibleProjects.length > 1}
          onSaveBusinessSettings={handleSaveBusinessSettings}
          onDuplicateProject={(id) => {
            handleDuplicateProject(id);
            setActivePage('editor');
          }}
          onDeleteProject={(id) => {
            void handleDeleteProject(id);
            setActivePage('editor');
          }}
          onDownloadHtml={handleDownloadHtml}
          onBackupProject={handleBackup}
          onOpenSystemTab={(tab) => {
            setSystemSubTab(tab);
            setActivePage('setting_sistem');
          }}
        />
      );
    }

    if (activePage === 'wa_checkout') {
      return (
        <WaAndCheckoutPage
          key={`${activeRecord?.id || 'none'}_${waCheckoutTab}`}
          project={project}
          projects={visibleProjects}
          activeProjectId={activeRecord?.id || ''}
          onSelectProject={handleSelectProject}
          initialTab={waCheckoutTab}
          onUpdateProject={commitProject}
          onSaveProject={handleSaveProject}
          isSavingProject={isSaving}
          onBackToEditor={() => setActivePage('editor')}
          webTemplates={webTemplates}
          webTemplatesLoading={webTemplatesLoading}
          canEditCanvas={effectivePermissions.editor}
          canCreateProject={effectivePermissions.projects}
          onApplyWebTemplate={handleApplyWebTemplate}
          onCreateProjectFromWebTemplate={handleCreateProjectFromWebTemplate}
          onOpenSaveWebTemplate={() => setWebTemplateModalState({ mode: 'create' })}
          onRefreshWebTemplates={() => {
            void loadWebTemplates();
          }}
          onJumpToBlock={(blockId) => {
            if (findBlockById(project.blocks, blockId)) {
              setActiveSubPageId(null);
              setActiveNavItemId('');
            } else {
              const matchedPage = (project.pages ?? []).find((pg) =>
                Boolean(findBlockById(pg.blocks, blockId))
              );
              if (matchedPage) {
                setActiveSubPageId(matchedPage.id);
                setActiveNavItemId('');
              } else if (bottomNavbar?.enabled) {
                const matchedNav = bottomNavbar.items.find((it) =>
                  Boolean(findBlockById(it.children, blockId))
                );
                if (matchedNav) {
                  setActiveSubPageId(null);
                  setActiveNavItemId(matchedNav.id);
                }
              }
            }
            handleSelectBlock(blockId);
            setActivePage('editor');
          }}
        />
      );
    }

    if (editorViewMode === 'preview' && activeRecord && project) {
      return (
        <DevicePreviewStudio
          projectId={activeRecord.id}
          project={project}
          selectedDeviceId={previewDeviceId}
          onSelectDeviceId={setPreviewDeviceId}
          onExitPreview={() => setEditorViewMode('edit')}
          variant="inline"
        />
      );
    }

    return (
      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar
          onAddBlock={(type, preset) => handleAddBlock(type, undefined, 'inside', preset)}
          onAddSection={(section) => handleAddSection(section)}
          itemTemplates={itemTemplates}
          onAddItemTemplate={(tpl) => handleAddItemTemplate(tpl)}
          onOpenSaveItemTemplate={(defaultTarget) =>
            handleOpenSaveItemTemplate(selectedBlock?.id ?? null, defaultTarget)
          }
          onDeleteItemTemplate={handleDeleteItemTemplate}
          onUpdateItemTemplate={handleUpdateItemTemplate}
          blocks={currentCanvasBlocks}
          pages={subPages}
          activeSubPageId={activeSubPage?.id ?? null}
          onSelectSubPage={handleSelectSubPage}
          onAddSubPage={handleAddSubPage}
          onUpdateSubPage={handleUpdateSubPage}
          onDuplicateSubPage={handleDuplicateSubPage}
          onDeleteSubPage={handleDeleteSubPage}
          selectedId={selectedBlock?.id ?? null}
          selectedSubLayerId={selectedSubLayer?.id ?? null}
          theme={project.theme}
          advanceOptions={project.advanceOptions}
          bottomNavbar={bottomNavbar}
          activeNavItemId={activeNavItemId}
          navbarFocusNonce={navbarFocusNonce}
          layerFocusNonce={layerFocusNonce}
          onSelectTheme={handleSelectTheme}
          onUpdateAdvanceOptions={handleUpdateAdvanceOptions}
          onUpdateBottomNavbar={handleUpdateBottomNavbar}
          onSelectNavItem={setActiveNavItemId}
          onSelectBlock={handleSelectBlock}
          onOpenNavbarSettings={handleOpenNavbarSettings}
          onSelectSubLayer={handleSelectSubLayer}
          onToggleSubLayerVisibility={handleToggleSubLayerVisibility}
          onToggleSubLayerLock={handleToggleSubLayerLock}
          onDeleteSubLayer={handleDeleteSubLayer}
          onMoveBlock={handleMoveBlock}
          onReorderBlock={handleReorderBlock}
          onMoveBlockIntoFnbAt={handleMoveBlockIntoFnbAt}
          onMoveBlockToRoot={handleMoveBlockToRoot}
          onDropNewBlock={handleAddBlock}
          onDropSection={handleDropSectionById}
          onDropItemTemplate={handleDropItemTemplateById}
          onDuplicateBlock={handleDuplicateBlock}
          onDeleteBlock={handleDeleteBlock}
          onUpdateBlock={handleUpdateBlock}
          onResetPageThemeOverrides={() => {
            const resetTree = (nodes: BuilderBlock[]): BuilderBlock[] =>
              nodes.map((blk) => {
                const resetSelf = resetBlockThemeToGlobal(blk, project.theme);
                return {
                  ...resetSelf,
                  children: resetSelf.children ? resetTree(resetSelf.children) : resetSelf.children,
                  content: {
                    ...resetSelf.content,
                    cardFooterBlocks: resetSelf.content.cardFooterBlocks
                      ? resetTree(resetSelf.content.cardFooterBlocks)
                      : resetSelf.content.cardFooterBlocks,
                    actionSheetBlocks: resetSelf.content.actionSheetBlocks
                      ? resetTree(resetSelf.content.actionSheetBlocks)
                      : resetSelf.content.actionSheetBlocks,
                  },
                };
              });
            commitProject((prev) => {
              if (!activeSubPage) {
                return { ...prev, blocks: resetTree(prev.blocks) };
              }
              return {
                ...prev,
                pages: (prev.pages ?? []).map((pg) =>
                  pg.id === activeSubPage.id ? { ...pg, blocks: resetTree(pg.blocks) } : pg
                ),
              };
            });
          }}
          onAddChildToContainer={(containerId, type) => handleAddBlock(type, containerId)}
          onAddHeaderToContainer={handleAddHeaderToContainer}
          onAddBlockToZone={handleAddBlockToZone}
          onMoveBlockToZone={handleMoveBlockToZone}
          onDropSectionToZone={handleDropSectionToZone}
          onDropItemTemplateToZone={handleDropItemTemplateToZone}
          onCopyItemExtrasToAll={handleCopyItemExtrasToAll}
          webTemplates={webTemplates}
          webTemplatesLoading={webTemplatesLoading}
          currentUser={authUser}
          canEditCanvas={effectivePermissions.editor}
          canCreateProject={effectivePermissions.projects}
          onOpenSaveWebTemplate={() => setWebTemplateModalState({ mode: 'create' })}
          onOpenEditWebTemplate={(tpl) =>
            setWebTemplateModalState({ mode: 'edit', template: tpl })
          }
          onApplyWebTemplate={handleApplyWebTemplate}
          onCreateProjectFromWebTemplate={handleCreateProjectFromWebTemplate}
          onOverwriteWebTemplateFromCanvas={(tpl) => {
            void handleOverwriteWebTemplateFromCanvas(tpl);
          }}
          onDeleteWebTemplate={(tpl) => {
            void handleDeleteWebTemplate(tpl);
          }}
          onImportWebTemplateJson={(raw) => {
            void handleImportWebTemplateJson(raw);
          }}
          onRefreshWebTemplates={() => {
            void loadWebTemplates();
          }}
        />

        <MobileCanvas
          projectId={activeRecord?.id ?? ''}
          project={project}
          onUpdateFlowConfig={(updater) =>
            commitProject((prev) => ({
              ...prev,
              flowConfig: updater(resolveProjectFlowConfig(prev)),
            }))
          }
          onOpenOrderHubTab={(tab) => {
            setWaCheckoutTab(tab);
            setActivePage('wa_checkout');
          }}
          blocks={currentCanvasBlocks}
          homeBlocks={project.blocks}
          pages={subPages}
          activeSubPageId={activeSubPage?.id ?? null}
          onSelectSubPage={handleSelectSubPage}
          onAddSubPage={handleAddSubPage}
          theme={project.theme}
          advanceOptions={project.advanceOptions}
          bottomNavbar={bottomNavbar}
          cartCheckout={project.cartCheckout}
          projectTitle={project.title}
          fallbackWaNumber={project.whatsappCenter?.mainPhone}
          inspectorMode={inspectorMode}
          selectedId={selectedId}
          selectedSubLayerId={selectedSubLayer?.id ?? null}
          selectedSubLayerLabel={selectedSubLayer?.label ?? null}
          onSelectSubLayer={handleCanvasSelectSubLayer}
          interactionMode={canvasInteractionMode}
          onChangeInteractionMode={setCanvasInteractionMode}
          canvasScrollNonce={canvasScrollNonce}
          remotePeersByBlock={remotePeersByBlock}
          remoteCursors={remoteCursorList}
          onCursorMove={handleCanvasCursorMove}
          onCursorLeave={handleCanvasCursorLeave}
          canUndo={canUndo}
          onUndo={handleUndo}
          canRedo={canRedo}
          onRedo={handleRedo}
          canPaste={Boolean(copiedBlock)}
          onCopyBlock={handleCopyBlock}
          onPasteBlock={handlePasteBlock}
          onOpenPreview={() => setEditorViewMode('preview')}
          viewportBreakpoint={viewportBreakpoint}
          onViewportBreakpointChange={setViewportBreakpoint}
          onSelectBlock={handleCanvasSelectBlock}
          onOpenNavbarSettings={handleOpenNavbarSettings}
          onMoveBlock={handleMoveBlock}
          onDuplicateBlock={handleDuplicateBlock}
          onSaveAsItemTemplate={(id) => handleOpenSaveItemTemplate(id)}
          onDeleteBlock={handleDeleteBlock}
          onToggleFullBleed={(id) =>
            handleUpdateBlock(id, (blk) => {
              const nextFull = !blk.style.fullBleed;
              return {
                ...blk,
                style: {
                  ...blk.style,
                  fullBleed: nextFull,
                  widthPercent: nextFull ? 100 : blk.style.widthPercent,
                },
              };
            })
          }
          onDropNewBlock={handleAddBlock}
          onDropSection={handleDropSectionById}
          onDropItemTemplate={handleDropItemTemplateById}
          onReorderBlock={handleReorderBlock}
          onDropNewBlockToCardFooter={handleAddChildToCardFooter}
          onDropSectionToCardFooter={handleDropSectionToCardFooter}
          onDropItemTemplateToCardFooter={handleDropItemTemplateToCardFooter}
          onMoveBlockToCardFooter={handleMoveBlockToCardFooter}
          onAddBlockToZone={handleAddBlockToZone}
          onMoveBlockToZone={handleMoveBlockToZone}
          onDropSectionToZone={handleDropSectionToZone}
          onDropItemTemplateToZone={handleDropItemTemplateToZone}
          onUpdateBlock={handleUpdateBlock}
          onMoveBlockToRoot={handleMoveBlockToRoot}
        />

        <RightInspector
          selectedBlock={selectedBlock}
          selectedSubLayer={selectedSubLayer}
          onClearSubLayer={() => setSelectedSubLayerId(null)}
          onSelectSubLayer={handleSelectSubLayer}
          allBlocks={currentCanvasBlocks}
          pages={subPages}
          activeSubPageId={activeSubPage?.id ?? null}
          onSelectSubPage={handleSelectSubPage}
          onAddSubPage={handleAddSubPage}
          onAddChildToActionSheet={handleAddChildToActionSheet}
          onAddChildToCardFooter={handleAddChildToCardFooter}
          theme={project.theme}
          onSelectTheme={handleSelectTheme}
          whatsappCenter={project.whatsappCenter}
          cartCheckout={project.cartCheckout}
          onUpdateCartCheckout={(updater) =>
            commitProject((prev) => {
              const current = resolveGlobalCartCheckout(prev);
              return {
                ...prev,
                cartCheckout: {
                  ...updater(current),
                  updatedAt: Date.now(),
                },
              };
            })
          }
          advanceOptions={project.advanceOptions}
          selectedParentNavId={selectedParentNavId}
          selectedParentNavLabel={selectedParentNavLabel}
          inspectorMode={inspectorMode === 'navbar' ? 'navbar' : 'block'}
          bottomNavbar={bottomNavbar}
          activeNavItemId={activeNavItemId}
          activeViewportBreakpoint={viewportBreakpoint}
          onChangeViewportBreakpoint={setViewportBreakpoint}
          contentFocusNonce={contentFocusNonce}
          canPaste={Boolean(copiedBlock)}
          onCopyBlock={handleCopyBlock}
          onPasteBlock={handlePasteBlock}
          onOpenNavbarSettings={handleOpenNavbarSettings}
          onUpdateBottomNavbar={handleUpdateBottomNavbar}
          onSelectNavItem={setActiveNavItemId}
          onUpdateAdvanceOptions={handleUpdateAdvanceOptions}
          onUpdateBlock={handleUpdateBlock}
          onDuplicateBlock={handleDuplicateBlock}
          onSaveAsItemTemplate={(id) => handleOpenSaveItemTemplate(id)}
          onAddChildToContainer={(containerId, type) => handleAddBlock(type, containerId)}
          onSelectBlock={handleSelectBlock}
          onOpenWaCheckoutCenter={(tab) => {
            setWaCheckoutTab(tab || 'jalur');
            setActivePage('wa_checkout');
          }}
        />
      </div>
    );
  };

  return (
    <UiLabelsProvider
      settings={uiAppearanceSettings}
      onSettingsChange={setUiAppearanceSettings}
    >
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F0F5FA] text-[#17243D] relative">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <TopBar
        activePage={activePage}
        onNavigatePage={(page) => {
          if (page === 'editor') setEditorViewMode('edit');
          if (page === 'wa_checkout') setWaCheckoutTab('dashboard');
          setActivePage(page);
        }}
        projects={visibleProjects}
        activeProjectId={activeRecord?.id ?? ''}
        projectTitle={project?.title ?? 'Belum Ada Unit Usaha'}
        projectSlug={activePublishing?.slug ?? ''}
        isPublished={activePublishing?.isPublished ?? false}
        permissions={effectivePermissions}
        authUser={authUser}
        activePeers={remotePeers}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSaving}
        syncState={syncState}
        syncError={syncError}
        revision={activeRecord?.revision}
        onSelectProject={handleSelectProject}
        onCreateProject={(mode) => {
          handleCreateProject(mode);
          setActivePage('editor');
        }}
        onOpenSaasWizard={authUser ? () => setShowSaasOnboarding(true) : undefined}
        onOpenProjectsManager={() => {
          setSystemSubTab('daftar_usaha');
          setActivePage('setting_sistem');
        }}
        onSaveProject={() => void handleSaveProject()}
        canUndo={canUndo}
        onUndo={handleUndo}
        canRedo={canRedo}
        onRedo={handleRedo}
        isPreviewMode={activePage === 'editor' && editorViewMode === 'preview'}
        onOpenPreview={() => {
          if (activePage === 'editor' && editorViewMode === 'preview') {
            setEditorViewMode('edit');
          } else {
            setActivePage('editor');
            setEditorViewMode('preview');
          }
        }}
        onOpenLogin={() => setForceLoginView(true)}
        onOpenProductSelector={handleOpenProductSelector}
        onLogout={() => void handleLogout()}
      />

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {renderMainWorkspace()}
      </main>

      {showPreview && activeRecord && project && (
        <PreviewModal
          projectId={activeRecord.id}
          project={project}
          onClose={() => setShowPreview(false)}
        />
      )}
      {storageError && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-[60] max-w-lg w-[92vw] px-4 py-2.5 rounded-xl bg-rose-950 text-rose-50 text-xs font-medium shadow-lg border border-rose-700/60 flex items-center justify-between gap-3">
          <span>{storageError}</span>
          <button
            type="button"
            onClick={() => setStorageError(null)}
            className="px-2 py-0.5 rounded bg-rose-800 hover:bg-rose-700 text-[11px] font-bold shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}
      {pendingSwitchProjectId && activeRecord && (() => {
        const targetSwitchRecord = visibleProjects.find((p) => p.id === pendingSwitchProjectId);
        if (!targetSwitchRecord) return null;
        return (
          <div className="fixed inset-0 z-[72] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-2xl space-y-3.5">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Simpan Perubahan Sebelum Pindah Usaha?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Unit usaha{' '}
                  <strong className="font-semibold text-slate-800">
                    {activeRecord.project.title || 'Usaha Aktif'}
                  </strong>{' '}
                  memiliki perubahan yang belum disimpan ke server. Anda akan berpindah ke{' '}
                  <strong className="font-semibold text-slate-800">
                    {targetSwitchRecord.project.title || 'Usaha Tujuan'}
                  </strong>
                  .
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSwitchingWithSave}
                  onClick={() => {
                    const targetId = targetSwitchRecord.id;
                    const fromTitle = activeRecord.project.title || 'Usaha';
                    const toTitle = targetSwitchRecord.project.title || 'Usaha';
                    setIsSwitchingWithSave(true);
                    void persistActiveRecord(activeRecord, false).then((res) => {
                      setIsSwitchingWithSave(false);
                      setPendingSwitchProjectId(null);
                      if (res.ok) {
                        performSwitchProject(targetId);
                        showSaveToast(
                          'ok',
                          `"${fromTitle}" disimpan. Beralih ke "${toTitle}".`
                        );
                      } else if (!res.conflict) {
                        showSaveToast(
                          'warn',
                          res.error || 'Gagal menyimpan ke server. Perubahan tetap aman di draft lokal.'
                        );
                      }
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#00A873] hover:bg-[#009263] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {isSwitchingWithSave ? 'Menyimpan & Berpindah...' : 'Simpan & Pindah Usaha'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSwitchingWithSave}
                    onClick={() => {
                      const targetId = targetSwitchRecord.id;
                      setPendingSwitchProjectId(null);
                      performSwitchProject(targetId);
                      showSaveToast(
                        'ok',
                        `Beralih ke "${targetSwitchRecord.project.title}". Draft sebelumnya tetap tersimpan lokal.`
                      );
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Pindah Tanpa Simpan
                  </button>
                  <button
                    type="button"
                    disabled={isSwitchingWithSave}
                    onClick={() => setPendingSwitchProjectId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-600 text-xs font-medium cursor-pointer transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {conflictState && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Konflik Versi Proyek Terdeteksi
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Proyek <strong className="font-semibold">{conflictState.localRecord.project.title}</strong> telah diubah dari tab atau sesi lain (revisi server saat ini:{' '}
              <span className="font-mono font-bold">v{conflictState.currentRevision ?? '?'}</span>). Pilih tindakan agar tidak ada perubahan yang hilang secara diam-diam:
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              {conflictState.serverRecord && (
                <button
                  type="button"
                  onClick={() => {
                    const srv = conflictState.serverRecord!;
                    const normalized: ProjectRecord = {
                      ...srv,
                      project: normalizeProject(srv.project),
                    };
                    setWorkspace((prev) => ({
                      ...prev,
                      projects: prev.projects.map((p) => (p.id === normalized.id ? normalized : p)),
                    }));
                    setConflictState(null);
                    setSyncState('server_saved');
                    setSyncError(null);
                    showSaveToast('ok', `Memuat versi server terbaru (v${normalized.revision ?? 1}).`);
                  }}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  Muat Versi Server Terbaru
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = conflictState.localRecord;
                  const targetRev = conflictState.currentRevision;
                  setConflictState(null);
                  void persistActiveRecord(target, false, targetRev).then((res) => {
                    if (res.ok) {
                      showSaveToast('ok', 'Server diperbarui dengan perubahan lokal Anda.');
                    }
                  });
                }}
                className="flex-1 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
              >
                Timpa Server dengan Versi Saya
              </button>
            </div>
          </div>
        </div>
      )}
      {remoteUpdatePrompt && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[65] max-w-lg w-[92vw] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs shadow-xl border border-slate-700 flex items-center justify-between gap-3">
          <span className="leading-snug">
            <strong className="font-semibold">{remoteUpdatePrompt.updatedByName}</strong> menyimpan versi baru (v{remoteUpdatePrompt.record.revision ?? 1}). Muat versi terbaru atau lanjutkan editan Anda.
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const target = remoteUpdatePrompt.record;
                setWorkspace((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) => (p.id === target.id ? target : p)),
                }));
                setRemoteUpdatePrompt(null);
                setSyncState('server_saved');
                showSaveToast('ok', `Tampilan diperbarui ke versi v${target.revision ?? 1}.`);
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              Muat Update
            </button>
            <button
              type="button"
              onClick={() => setRemoteUpdatePrompt(null)}
              className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] font-medium cursor-pointer"
            >
              Abaikan
            </button>
          </div>
        </div>
      )}
      {saveTemplateModalState && project && (
        <SaveItemTemplateModal
          block={saveTemplateModalState.block}
          defaultTarget={saveTemplateModalState.defaultTarget}
          theme={project.theme}
          advanceOptions={project.advanceOptions}
          onClose={() => setSaveTemplateModalState(null)}
          onConfirm={handleConfirmSaveItemTemplate}
        />
      )}
      {webTemplateModalState && project && (() => {
        const liveStats = computeWebTemplateStats(buildWebTemplateSnapshot(project));
        const modalTpl = webTemplateModalState.template;
        const canChangeVisibility =
          webTemplateModalState.mode === 'create' ||
          !modalTpl ||
          !authUser ||
          modalTpl.createdByUserId === authUser.id ||
          authUser.role === 'super_admin' ||
          authUser.role === 'admin';
        return (
          <SaveWebTemplateModal
            isOpen
            mode={webTemplateModalState.mode}
            initialTemplate={modalTpl}
            defaultName={project.title || 'Template Web'}
            mainBlockCount={liveStats.mainBlockCount}
            subPageTitles={liveStats.subPageTitles}
            paletteColors={liveStats.paletteColors}
            hasBottomNavbar={Boolean(bottomNavbar?.enabled)}
            canEditVisibility={canChangeVisibility}
            isSubmitting={webTemplateSubmitting}
            onClose={() => setWebTemplateModalState(null)}
            onSubmit={(payload) => {
              void handleSubmitWebTemplateModal(payload);
            }}
          />
        );
      })()}
      {authUser && (
        <SaasOnboardingModal
          isOpen={showSaasOnboarding}
          canDismiss={visibleProjects.length > 0}
          userName={authUser.name}
          templates={webTemplates}
          templatesLoading={webTemplatesLoading}
          onRefreshTemplates={() => {
            void loadWebTemplates();
          }}
          onClose={() => setShowSaasOnboarding(false)}
          onLogout={() => void handleLogout()}
          onCreated={handleSaasSiteCreated}
        />
      )}
      {saveToast && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl text-xs font-semibold shadow-lg border ${
            saveToast.type === 'ok'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-700/60'
              : 'bg-amber-950 text-amber-50 border-amber-700/60'
          }`}
        >
          {saveToast.text}
        </div>
      )}
      {copyWarning && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-amber-950 text-amber-50 text-xs font-medium shadow-lg border border-amber-700/60">
          {copyWarning}
        </div>
      )}
    </div>
    </UiLabelsProvider>
  );
}
