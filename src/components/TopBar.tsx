import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ExternalLink,
  Eye,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  LayoutGrid,
  LogIn,
  LogOut,
  Megaphone,
  PenTool,
  Plus,
  Redo2,
  Save,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import { AuthUser, FeaturePermissionsMap, ProjectRecord, ServerSyncState } from '../types/builder';
import { CollabPeer } from '../utils/collabClient';
import { resolveProjectPublishing } from '../utils/publishingHelpers';
import { useUiLabel } from '../contexts/UiLabelsContext';

export type WorkspacePageId =
  | 'editor'
  | 'wa_checkout'
  | 'analitik'
  | 'ads'
  | 'setting_usaha'
  | 'setting_sistem';

interface TopBarProps {
  activePage: WorkspacePageId;
  onNavigatePage: (page: WorkspacePageId) => void;
  projects: ProjectRecord[];
  activeProjectId: string;
  projectTitle: string;
  projectSlug: string;
  isPublished: boolean;
  permissions: FeaturePermissionsMap;
  authUser: AuthUser | null;
  activePeers?: CollabPeer[];
  hasUnsavedChanges?: boolean;
  isSaving?: boolean;
  syncState?: ServerSyncState;
  syncError?: string | null;
  revision?: number;
  onSelectProject: (id: string) => void;
  onCreateProject: (mode: 'template' | 'blank') => void;
  onOpenSaasWizard?: () => void;
  onOpenProjectsManager: () => void;
  onSaveProject?: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
  canRedo?: boolean;
  onRedo?: () => void;
  onOpenPreview?: () => void;
  isPreviewMode?: boolean;
  onOpenLogin: () => void;
  onOpenProductSelector?: () => void;
  onLogout: () => void;
}

function getUserInitials(name?: string | null): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'LB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function TopBarTooltip({
  text,
  align = 'center',
}: {
  text: string;
  align?: 'center' | 'right';
}) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute top-full mt-1.5 z-50 px-2 py-1 rounded-md bg-[#17243D] text-white text-[11px] font-semibold whitespace-nowrap shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 ${
        align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
      }`}
    >
      {text}
    </span>
  );
}

export function TopBar({
  activePage,
  onNavigatePage,
  projects,
  activeProjectId,
  projectTitle,
  projectSlug,
  isPublished,
  permissions,
  authUser,
  activePeers = [],
  hasUnsavedChanges = false,
  isSaving = false,
  syncState = 'idle',
  syncError = null,
  revision,
  onSelectProject,
  onCreateProject,
  onOpenSaasWizard,
  onOpenProjectsManager,
  onSaveProject,
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  onOpenPreview,
  isPreviewMode = false,
  onOpenLogin,
  onOpenProductSelector,
  onLogout,
}: TopBarProps) {
  const { label, isVisible, showInspectorGuide, toggleInspectorGuide } = useUiLabel();
  const [bizOpen, setBizOpen] = useState(false);
  const [ecoOpen, setEcoOpen] = useState(false);
  const [bizSearch, setBizSearch] = useState('');
  const [centerNavOpen, setCenterNavOpen] = useState(false);
  const centerNavHideTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const ecoDropdownRef = useRef<HTMLDivElement>(null);

  const openCenterNav = () => {
    if (centerNavHideTimerRef.current !== null) {
      window.clearTimeout(centerNavHideTimerRef.current);
      centerNavHideTimerRef.current = null;
    }
    setCenterNavOpen(true);
  };

  const scheduleCloseCenterNav = () => {
    if (centerNavHideTimerRef.current !== null) {
      window.clearTimeout(centerNavHideTimerRef.current);
    }
    centerNavHideTimerRef.current = window.setTimeout(() => {
      centerNavHideTimerRef.current = null;
      setCenterNavOpen(false);
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (centerNavHideTimerRef.current !== null) {
        window.clearTimeout(centerNavHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setBizOpen(false);
      }
      if (ecoDropdownRef.current && !ecoDropdownRef.current.contains(e.target as Node)) {
        setEcoOpen(false);
      }
    };
    if (bizOpen || ecoOpen) {
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [bizOpen, ecoOpen]);

  const uniquePeers = Array.from(
    new Map(
      activePeers
        .filter((peer) => !authUser?.id || peer.userId !== authUser.id)
        .map((peer) => [peer.userId, peer])
    ).values()
  );

  const canAnalytics = permissions.analytics;
  const canAds = permissions.ads_wa || permissions.publishing;
  const canSystemSettings =
    permissions.publishing ||
    permissions.access_control ||
    permissions.export_backup ||
    permissions.projects;

  const filteredProjects = projects.filter((rec) => {
    const q = bizSearch.trim().toLowerCase();
    if (!q) return true;
    const pub = resolveProjectPublishing(rec.project);
    return (
      rec.project.title.toLowerCase().includes(q) ||
      pub.slug.toLowerCase().includes(q)
    );
  });

  const displaySlug = projectSlug ? `/${projectSlug}` : '/halaman';
  const publicHref = projectSlug
    ? isPublished
      ? `/${projectSlug}`
      : `/${projectSlug}?preview=1`
    : undefined;
  const userInitials = getUserInitials(authUser?.name);
  const isTealBar = activePage === 'wa_checkout';

  return (
    <header
      data-chrome-top="app-topbar"
      className={`min-h-14 pt-[env(safe-area-inset-top)] px-3 sm:px-4 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-2 shrink-0 z-30 transition-colors ${
        isTealBar
          ? 'bg-[#1F9D97] border-b border-white/15 text-white'
          : 'bg-white border-b border-[#DCE5EF]'
      }`}
    >
      {/* KIRI — Identitas aplikasi & bisnis */}
      <div className="flex items-center gap-2 min-w-0 shrink-0 md:justify-self-start">
        {/* 1. Brand */}
        <button
          type="button"
          onClick={() => onNavigatePage('editor')}
          className="inline-flex items-center gap-2 shrink-0 cursor-pointer group"
        >
          <span
            className={`w-7 h-7 rounded-lg text-[11px] font-extrabold tracking-tight flex items-center justify-center shrink-0 ${
              isTealBar
                ? 'bg-white/20 border border-white/25 text-white'
                : 'bg-[#17243D] text-white'
            }`}
          >
            <span className={isTealBar ? 'text-[#FDE068]' : 'text-[#00C98A]'}>I</span>D
          </span>
          <span
            className={`font-bold tracking-tight text-sm whitespace-nowrap ${
              isTealBar ? 'text-white' : 'text-[#17243D]'
            }`}
          >
            IDEA
          </span>
        </button>

        {/* Product Switcher (IDEA Ecosystem — non-intrusive) */}
        {authUser && (
          <div className="relative" ref={ecoDropdownRef}>
            <button
              type="button"
              onClick={() => setEcoOpen((v) => !v)}
              title="Pilih Produk IDEA Ecosystem"
              aria-label="Pilih Produk IDEA Ecosystem"
              aria-expanded={ecoOpen}
              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                ecoOpen
                  ? 'bg-[#17243D] border-[#17243D] text-white'
                  : isTealBar
                  ? 'bg-white/15 border-white/20 text-white hover:bg-white/25'
                  : 'bg-white border-[#DCE5EF] text-[#17243D] hover:bg-[#F0F5FA]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            {ecoOpen && (
              <div className="absolute left-0 mt-1.5 w-60 rounded-xl bg-white border border-[#DCE5EF] shadow-lg overflow-hidden z-50 p-1.5 space-y-1 text-left">
                <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                  Pilih Produk IDEA
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEcoOpen(false);
                    onNavigatePage('editor');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-900">IDEA Studio</div>
                  <div className="text-[11px] text-slate-500">Website & App Builder (Aktif)</div>
                </button>
                <a
                  href="/design"
                  className="block w-full text-left px-2.5 py-2 rounded-lg hover:bg-teal-50 transition-colors"
                >
                  <div className="text-xs font-bold text-teal-800">IDEA Design</div>
                  <div className="text-[11px] text-slate-500">Aplikasi desain grafis & AI Asisten</div>
                </a>
                {authUser.role === 'super_admin' && (
                  <a
                    href="/control-center"
                    className="block w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors border-t border-slate-100 mt-1 pt-2"
                  >
                    <div className="text-xs font-bold text-slate-900">IDEA Control Center</div>
                    <div className="text-[11px] text-slate-500">Pusat administrasi ekosistem</div>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEcoOpen(false);
                    if (onOpenProductSelector) {
                      onOpenProductSelector();
                    } else {
                      window.location.assign('/ecosystem');
                    }
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors border-t border-slate-100 mt-1 pt-2 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-700">Halaman Pilih Produk</div>
                  <div className="text-[11px] text-slate-500">Kembali ke beranda ekosistem</div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. Pipe Separator */}
        <span
          className={`font-light select-none shrink-0 ${
            isTealBar ? 'text-white/30' : 'text-[#DCE5EF]'
          }`}
          aria-hidden="true"
        >
          |
        </span>

        {/* 3. Gear icon ONLY -> Usaha Aktif */}
        <button
          type="button"
          onClick={() => onNavigatePage('setting_usaha')}
          title="Pengaturan Usaha Aktif (Identitas, Pusat WhatsApp, Slug, Domain & Publikasi)"
          aria-label="Usaha Aktif"
          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            activePage === 'setting_usaha'
              ? 'bg-[#17243D] border-[#17243D] text-white'
              : isTealBar
              ? 'bg-white/15 border-white/20 text-white hover:bg-white/25'
              : 'bg-white border-[#DCE5EF] text-[#17243D] hover:bg-[#F0F5FA] hover:border-[#8FA4BF]'
          }`}
        >
          <Settings className="w-4 h-4" strokeWidth={1.9} />
        </button>

        {/* 4. Business Selector Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setBizOpen((o) => !o)}
            aria-expanded={bizOpen}
            aria-haspopup="listbox"
            title={`${projectTitle} (${displaySlug})`}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors max-w-[165px] xl:max-w-[215px] cursor-pointer ${
              isTealBar
                ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white'
                : 'border-[#DCE5EF] bg-[#F0F5FA]/70 hover:bg-[#F0F5FA] text-[#17243D]'
            }`}
          >
            <span className="truncate">{projectTitle || 'Pilih Usaha'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 ${isTealBar ? 'text-white/80' : 'text-[#8FA4BF]'}`}
            />
          </button>

          {bizOpen && (
            <div className="absolute left-0 mt-1.5 w-72 rounded-xl bg-white border border-[#DCE5EF] shadow-[0_4px_10px_-2px_rgba(31,29,72,0.12)] overflow-hidden z-50">
              <div className="px-3 py-2 border-b border-[#DCE5EF] bg-[#F0F5FA]/60 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Unit Usaha ({projects.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBizOpen(false);
                    onNavigatePage('setting_usaha');
                  }}
                  className="text-[11px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                >
                  Pengaturan Usaha Aktif
                </button>
              </div>

              {projects.length > 4 && (
                <div className="p-2 border-b border-[#DCE5EF]">
                  <input
                    type="text"
                    value={bizSearch}
                    onChange={(e) => setBizSearch(e.target.value)}
                    placeholder="Cari nama atau slug usaha..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-[#F0F5FA]/40 text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                  />
                </div>
              )}

              <div className="max-h-60 overflow-y-auto py-1" role="listbox">
                {filteredProjects.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-[#8FA4BF]">
                    Tidak ada unit usaha yang cocok.
                  </div>
                ) : (
                  filteredProjects.map((rec) => {
                    const pub = resolveProjectPublishing(rec.project);
                    const isCurrent = rec.id === activeProjectId;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        role="option"
                        aria-selected={isCurrent}
                        onClick={() => {
                          onSelectProject(rec.id);
                          setBizOpen(false);
                          setBizSearch('');
                        }}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#ECFDF6] text-[#17243D] font-semibold'
                            : 'text-[#17243D] hover:bg-[#F0F5FA]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{rec.project.title || 'Tanpa Judul'}</div>
                          <div className="text-[11px] font-mono text-[#8FA4BF] truncate">
                            /{pub.slug} · {pub.isPublished ? 'Tayang' : 'Draf'}
                          </div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-[#00C98A] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              {(onOpenSaasWizard || permissions.projects || canSystemSettings) && (
                <div className="p-2 border-t border-[#DCE5EF] bg-[#F0F5FA]/50 space-y-1.5">
                  {onOpenSaasWizard && (
                    <button
                      type="button"
                      onClick={() => {
                        setBizOpen(false);
                        onOpenSaasWizard();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buat Web Usaha (Pilih Template)</span>
                    </button>
                  )}
                  {permissions.projects && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onCreateProject('template');
                          setBizOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#17243D] hover:bg-[#223456] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#00C98A]" />
                        <span>Templat Baru</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onCreateProject('blank');
                          setBizOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[#17243D] text-[11px] font-semibold cursor-pointer"
                      >
                        <FilePlus2 className="w-3 h-3 text-[#8FA4BF]" />
                        <span>Kanvas Kosong</span>
                      </button>
                    </div>
                  )}
                  {(permissions.projects || canSystemSettings) && (
                    <button
                      type="button"
                      onClick={() => {
                        setBizOpen(false);
                        onOpenProjectsManager();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[#17243D] text-[11px] font-semibold cursor-pointer"
                    >
                      <FolderKanban className="w-3.5 h-3.5 text-[#8FA4BF]" />
                      <span>Kelola Semua Daftar Usaha</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5. User Avatar / Inisial Pengakses (Dinamis dari authUser) + Peers */}
        <div className="flex items-center gap-1 shrink-0">
          <span
            title={
              authUser
                ? `${authUser.name} (${authUser.email})`
                : 'Mode tamu tanpa login'
            }
            className="w-7 h-7 rounded-full bg-[#17243D] text-white text-xs font-bold flex items-center justify-center border border-[#DCE5EF] select-none shrink-0"
          >
            {userInitials}
          </span>
          {uniquePeers.length > 0 && (
            <div
              className="hidden xl:flex items-center -space-x-1.5 pl-0.5 shrink-0"
              aria-label="Rekan tim yang sedang membuka halaman ini"
            >
              {uniquePeers.slice(0, 3).map((peer) => (
                <span
                  key={peer.userId}
                  title={`Sedang membuka: ${peer.name}${peer.email ? ` (${peer.email})` : ''}`}
                  style={{ backgroundColor: peer.color }}
                  className="w-6 h-6 rounded-full text-[11px] font-bold text-white flex items-center justify-center ring-2 ring-white select-none"
                >
                  {getUserInitials(peer.name)}
                </span>
              ))}
              {uniquePeers.length > 3 && (
                <span
                  title={`${uniquePeers.length - 3} rekan lainnya aktif`}
                  className="w-6 h-6 rounded-full text-[11px] font-bold bg-[#8FA4BF] text-white flex items-center justify-center ring-2 ring-white select-none"
                >
                  +{uniquePeers.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* TENGAH — Navigasi halaman (Editor - Panduan): auto-hide saat idle, tampil saat kursor diarahkan */}
      <div
        onMouseEnter={openCenterNav}
        onMouseLeave={scheduleCloseCenterNav}
        onFocus={openCenterNav}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setCenterNavOpen(false);
          }
        }}
        data-topbar-center-nav-zone="1"
        className="relative h-12 min-w-[220px] flex items-center justify-center shrink-0 md:justify-self-center"
      >
        {/* Indikator tipis saat auto-hide agar tampilan bersih & tetap mudah dijangkau */}
        <button
          type="button"
          onClick={() => setCenterNavOpen((v) => !v)}
          aria-label="Tampilkan menu navigasi Editor hingga Panduan"
          aria-expanded={centerNavOpen}
          title="Arahkan kursor untuk membuka menu Editor – Panduan"
          className={`absolute inset-0 flex items-center justify-center cursor-pointer transition-opacity duration-200 ${
            centerNavOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full">
            <span
              className={`w-8 h-[3px] rounded-full ${
                isTealBar ? 'bg-white/50' : 'bg-slate-300/80'
              }`}
            />
          </span>
        </button>

        <nav
          aria-label="Navigasi Halaman Utama"
          className={`flex items-center gap-1 overflow-visible shrink-0 transition-all duration-200 ease-out ${
            centerNavOpen
              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
              : 'opacity-0 -translate-y-1 scale-[0.97] pointer-events-none'
          }`}
        >
        {(() => {
          const navItems: Array<{
            id: string;
            label: string;
            tooltip: string;
            isActive: boolean;
            isGuide?: boolean;
            onClick: () => void;
            renderIcon: (active: boolean) => ReactNode;
          }> = [];

          if (isVisible('topbar.nav.editor')) {
            const txt = label('topbar.nav.editor', 'Editor');
            navItems.push({
              id: 'editor',
              label: txt,
              tooltip: txt,
              isActive: activePage === 'editor',
              onClick: () => onNavigatePage('editor'),
              renderIcon: (active) => (
                <PenTool
                  className={`w-4 h-4 shrink-0 ${
                    isTealBar
                      ? active
                        ? 'text-[#1F1D48]'
                        : 'text-white/85 group-hover:text-white'
                      : active
                      ? 'text-[#00C98A]'
                      : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                  }`}
                  strokeWidth={1.9}
                />
              ),
            });
          }

          if (Boolean(activeProjectId)) {
            navItems.push({
              id: 'wa_checkout',
              label: 'Pusat Atur Pesanan',
              tooltip: 'Pusat Atur Pesanan',
              isActive: activePage === 'wa_checkout',
              onClick: () => onNavigatePage('wa_checkout'),
              renderIcon: (active) => (
                <ShoppingCart
                  className={`w-4 h-4 shrink-0 ${
                    isTealBar
                      ? active
                        ? 'text-[#1F1D48]'
                        : 'text-white/85 group-hover:text-white'
                      : active
                      ? 'text-[#00C98A]'
                      : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                  }`}
                  strokeWidth={1.9}
                />
              ),
            });
          }

          if (canAnalytics && isVisible('topbar.nav.analytics')) {
            const txt = label('topbar.nav.analytics', 'Analitik');
            navItems.push({
              id: 'analitik',
              label: txt,
              tooltip: txt,
              isActive: activePage === 'analitik',
              onClick: () => onNavigatePage('analitik'),
              renderIcon: (active) => (
                <BarChart3
                  className={`w-4 h-4 shrink-0 ${
                    isTealBar
                      ? active
                        ? 'text-[#1F1D48]'
                        : 'text-white/85 group-hover:text-white'
                      : active
                      ? 'text-[#00C98A]'
                      : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                  }`}
                  strokeWidth={1.9}
                />
              ),
            });
          }

          if (canAds && isVisible('topbar.nav.ads')) {
            const txt = label('topbar.nav.ads', 'Iklan');
            navItems.push({
              id: 'ads',
              label: txt,
              tooltip: txt,
              isActive: activePage === 'ads',
              onClick: () => onNavigatePage('ads'),
              renderIcon: (active) => (
                <Megaphone
                  className={`w-4 h-4 shrink-0 ${
                    isTealBar
                      ? active
                        ? 'text-[#1F1D48]'
                        : 'text-white/85 group-hover:text-white'
                      : active
                      ? 'text-[#00C98A]'
                      : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                  }`}
                  strokeWidth={1.9}
                />
              ),
            });
          }

          if (canSystemSettings && isVisible('topbar.nav.settings')) {
            const txt = label('topbar.nav.settings', 'Pengaturan');
            navItems.push({
              id: 'setting_sistem',
              label: txt,
              tooltip: txt,
              isActive: activePage === 'setting_sistem',
              onClick: () => onNavigatePage('setting_sistem'),
              renderIcon: (active) => (
                <SlidersHorizontal
                  className={`w-4 h-4 shrink-0 ${
                    isTealBar
                      ? active
                        ? 'text-[#1F1D48]'
                        : 'text-white/85 group-hover:text-white'
                      : active
                      ? 'text-[#00C98A]'
                      : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                  }`}
                  strokeWidth={1.9}
                />
              ),
            });
          }

          navItems.push({
            id: 'guide',
            label: 'Panduan',
            tooltip: showInspectorGuide ? 'Sembunyikan Panduan' : 'Tampilkan Panduan',
            isActive: showInspectorGuide,
            isGuide: true,
            onClick: toggleInspectorGuide,
            renderIcon: (active) => (
              <HelpCircle
                className={`w-4 h-4 shrink-0 ${
                  isTealBar
                    ? active
                      ? 'text-[#1F9D97]'
                      : 'text-white/85 group-hover:text-white'
                    : active
                    ? 'text-[#00A873]'
                    : 'text-[#8FA4BF] group-hover:text-[#17243D]'
                }`}
                strokeWidth={1.9}
              />
            ),
          });

          return navItems.map((item, idx) => (
            <Fragment key={item.id}>
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-4 w-[1.5px] rounded-full shrink-0 mx-0.5 ${
                    isTealBar ? 'bg-white/25' : 'bg-[#CBD5E1]'
                  }`}
                />
              )}
              <button
                type="button"
                onClick={item.onClick}
                aria-pressed={item.isGuide ? item.isActive : undefined}
                aria-current={!item.isGuide && item.isActive ? 'page' : undefined}
                title={item.tooltip}
                aria-label={item.tooltip}
                className={`group relative h-8 rounded-lg inline-flex items-center justify-center transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                  item.isActive
                    ? item.isGuide
                      ? isTealBar
                        ? 'px-2.5 gap-1.5 bg-white text-[#1F9D97] text-xs font-semibold'
                        : 'px-2.5 gap-1.5 bg-[#ECFDF6] text-[#008F63] ring-1 ring-[#00C98A]/60 text-xs font-semibold'
                      : isTealBar
                      ? 'px-3 gap-1.5 bg-[#FDE068] text-[#1F1D48] text-xs font-bold shadow-[0_2px_4px_-1px_rgba(31,29,72,0.16)]'
                      : 'px-3 gap-1.5 bg-[#17243D] text-white text-xs font-semibold shadow-xs'
                    : isTealBar
                    ? 'w-8 text-white/85 hover:text-white hover:bg-white/15'
                    : 'w-8 text-[#5B708B] hover:text-[#17243D] hover:bg-[#F0F5FA]'
                }`}
              >
                {item.renderIcon(item.isActive)}
                {item.isActive ? (
                  <span>{item.label}</span>
                ) : (
                  <TopBarTooltip text={item.tooltip} />
                )}
              </button>
            </Fragment>
          ));
        })()}
        </nav>
      </div>

      {/* KANAN — Undo, Redo, Simpan, Preview, /p/slug, Logout */}
      <div className="flex items-center gap-1.5 shrink-0 md:justify-self-end">
        {(onUndo || onRedo) && (
          <div className="flex items-center gap-1 shrink-0 mr-0.5">
            <button
              type="button"
              data-toolbar-undo="1"
              disabled={!canUndo || !onUndo}
              onClick={() => onUndo?.()}
              title={
                canUndo
                  ? `${label('canvas.toolbar.undo', 'Undo')} (Ctrl+Z)`
                  : 'Belum ada riwayat pembatalan'
              }
              aria-label={label('canvas.toolbar.undo', 'Undo')}
              className={`group relative w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 ${
                canUndo && onUndo
                  ? isTealBar
                    ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white cursor-pointer'
                    : 'border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] hover:border-[#8FA4BF] text-[#17243D] cursor-pointer'
                  : isTealBar
                  ? 'border-white/15 bg-white/10 text-white/35 cursor-not-allowed'
                  : 'border-[#DCE5EF]/70 bg-white/60 text-slate-300 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-4 h-4 shrink-0" strokeWidth={1.9} />
              <TopBarTooltip text={`${label('canvas.toolbar.undo', 'Undo')} (Ctrl+Z)`} />
            </button>

            <button
              type="button"
              data-toolbar-redo="1"
              disabled={!canRedo || !onRedo}
              onClick={() => onRedo?.()}
              title={
                canRedo
                  ? `${label('canvas.toolbar.redo', 'Redo')} (Ctrl+Y)`
                  : 'Belum ada riwayat ulangi'
              }
              aria-label={label('canvas.toolbar.redo', 'Redo')}
              className={`group relative w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 ${
                canRedo && onRedo
                  ? isTealBar
                    ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white cursor-pointer'
                    : 'border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] hover:border-[#8FA4BF] text-[#17243D] cursor-pointer'
                  : isTealBar
                  ? 'border-white/15 bg-white/10 text-white/35 cursor-not-allowed'
                  : 'border-[#DCE5EF]/70 bg-white/60 text-slate-300 cursor-not-allowed'
              }`}
            >
              <Redo2 className="w-4 h-4 shrink-0" strokeWidth={1.9} />
              <TopBarTooltip text={`${label('canvas.toolbar.redo', 'Redo')} (Ctrl+Y)`} />
            </button>
          </div>
        )}

        {onSaveProject && (() => {
          const saveLabel =
            isSaving || syncState === 'syncing'
              ? 'Menyimpan...'
              : syncState === 'conflict'
              ? 'Konflik Versi'
              : syncState === 'error'
              ? 'Simpan Ulang'
              : label('topbar.action.save', 'Simpan');
          return (
            <button
              type="button"
              onClick={onSaveProject}
              disabled={isSaving || !activeProjectId}
              aria-label={saveLabel}
              title={
                syncError ||
                `${saveLabel} (Ctrl+S)${revision ? ` · Revisi v${revision}` : ''}${
                  hasUnsavedChanges ? ' · Belum tersimpan' : ''
                }`
              }
              className={`group relative w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                syncState === 'conflict' || syncState === 'error'
                  ? 'border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800'
                  : hasUnsavedChanges || syncState === 'local_saved' || syncState === 'pending'
                  ? isTealBar
                    ? 'border-[#FDE068] bg-[#FDE068] hover:bg-[#FAD341] text-[#1F1D48]'
                    : 'border-[#00C98A] bg-[#00C98A] hover:bg-[#00B37B] text-white'
                  : isTealBar
                  ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white'
                  : 'border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] hover:border-[#8FA4BF] text-[#17243D]'
              }`}
            >
              <Save
                className={`w-4 h-4 shrink-0 ${
                  isSaving || syncState === 'syncing'
                    ? 'animate-pulse'
                    : hasUnsavedChanges || syncState === 'local_saved' || syncState === 'pending'
                    ? isTealBar
                      ? 'text-[#1F1D48]'
                      : 'text-white'
                    : isTealBar
                    ? 'text-[#FDE068]'
                    : 'text-[#00C98A]'
                }`}
                strokeWidth={1.9}
              />
              <TopBarTooltip text={saveLabel} />
            </button>
          );
        })()}

        {onOpenPreview && isVisible('topbar.action.preview') && (
          <button
            type="button"
            onClick={onOpenPreview}
            disabled={!activeProjectId}
            aria-pressed={isPreviewMode}
            title={
              isPreviewMode
                ? 'Kembali ke Mode Edit'
                : label('topbar.action.preview', 'Mode Preview (iOS & Android)')
            }
            aria-label={
              isPreviewMode
                ? 'Kembali ke Mode Edit'
                : label('topbar.action.preview', 'Mode Preview (iOS & Android)')
            }
            className={`group relative w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isPreviewMode
                ? 'border-[#17243D] bg-[#17243D] text-white shadow-xs'
                : isTealBar
                ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white'
                : 'border-[#DCE5EF] bg-white text-[#17243D] hover:bg-[#F0F5FA] hover:border-[#8FA4BF]'
            }`}
          >
            <Eye
              className={`w-4 h-4 shrink-0 ${
                isTealBar && !isPreviewMode ? 'text-white' : 'text-[#00C98A]'
              }`}
              strokeWidth={1.9}
            />
            <TopBarTooltip
              text={
                isPreviewMode
                  ? 'Kembali ke Mode Edit'
                  : label('topbar.action.preview', 'Mode Preview')
              }
            />
          </button>
        )}

        {publicHref ? (
          <a
            href={publicHref}
            target="_blank"
            rel="noopener noreferrer"
            title={`Buka halaman publik ${displaySlug} (${isPublished ? 'Tayang' : 'Pratinjau Draf'})`}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 max-w-[165px] ${
              isTealBar
                ? 'border-white/20 bg-white/15 hover:bg-white/25 text-white'
                : 'border-[#DCE5EF] bg-[#F0F5FA]/70 hover:bg-[#ECFDF6] hover:border-[#00C98A] text-[#17243D]'
            }`}
          >
            <span className="truncate">{displaySlug}</span>
            <ExternalLink
              className={`w-3 h-3 shrink-0 ${isTealBar ? 'text-white/80' : 'text-[#8FA4BF]'}`}
            />
          </a>
        ) : (
          <span
            className={`hidden md:inline-block text-xs font-mono px-2 ${
              isTealBar ? 'text-white/65' : 'text-[#8FA4BF]'
            }`}
          >
            /—
          </span>
        )}

        {authUser ? (
          isVisible('topbar.action.logout') && (
            <button
              type="button"
              onClick={onLogout}
              title={`Keluar dari akun ${authUser.name} (${authUser.email})`}
              aria-label={label('topbar.action.logout', 'Keluar')}
              className={`group relative w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isTealBar
                  ? 'border-white/20 bg-white/15 hover:bg-rose-500 hover:border-rose-400 text-white'
                  : 'border-[#DCE5EF] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-[#17243D]'
              }`}
            >
              <LogOut
                className={`w-4 h-4 ${
                  isTealBar
                    ? 'text-white/90 group-hover:text-white'
                    : 'text-[#8FA4BF] group-hover:text-rose-600'
                }`}
                strokeWidth={1.9}
              />
              <TopBarTooltip text={label('topbar.action.logout', 'Keluar')} align="right" />
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={onOpenLogin}
            title="Masuk ke Akun Builder"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isTealBar
                ? 'bg-[#FDE068] hover:bg-[#FAD341] text-[#1F1D48]'
                : 'bg-[#17243D] hover:bg-[#223456] text-white'
            }`}
          >
            <LogIn className={`w-3.5 h-3.5 ${isTealBar ? 'text-[#1F1D48]' : 'text-[#00C98A]'}`} />
            <span>{label('topbar.action.login', 'Masuk')}</span>
          </button>
        )}
      </div>
    </header>
  );
}
