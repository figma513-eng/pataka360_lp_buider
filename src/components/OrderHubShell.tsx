import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  HelpCircle,
  Monitor,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import type { ProjectRecord } from '../types/builder';
import { IconTooltipButton } from './IconTooltipButton';

export interface OrderHubNavItem {
  id: string;
  label: string;
  description: string;
  badge?: string | number;
  icon: React.ReactNode;
}

export interface OrderHubKpiItem {
  id: string;
  label: string;
  value: string;
  shortValue: string;
  sub: string;
  icon: React.ReactNode;
  accentClass?: string;
  highlight?: boolean;
  onClick: () => void;
}

export interface OrderHubReadinessSummary {
  percent: number;
  completedCount: number;
  totalCount: number;
  nextLabel: string;
  nextActionLabel: string;
  onNextAction: () => void;
}

interface OrderHubShellProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  navItems: OrderHubNavItem[];
  storeName: string;
  categoryLabel: string;
  projects: ProjectRecord[];
  activeProjectId: string;
  onSelectProject?: (projectId: string) => void;
  readiness: OrderHubReadinessSummary;
  kpiItems: OrderHubKpiItem[];
  merchantViewMode: 'web' | 'mobile';
  onChangeMerchantViewMode: (mode: 'web' | 'mobile') => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  onOpenBusinessGuide: () => void;
  syncNotice: string | null;
  lastActivityText: string;
  children: React.ReactNode;
}

function getStoreInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'TK';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export const OrderHubShell: React.FC<OrderHubShellProps> = ({
  activeTab,
  onSelectTab,
  navItems,
  storeName,
  categoryLabel,
  projects,
  activeProjectId,
  onSelectProject,
  readiness,
  kpiItems,
  merchantViewMode,
  onChangeMerchantViewMode,
  showGuides,
  onToggleGuides,
  onOpenBusinessGuide,
  syncNotice,
  lastActivityText,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('order_hub_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('order_hub_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const activeNav = navItems.find((n) => n.id === activeTab) ?? navItems[0];
  const storeInitials = getStoreInitials(storeName);
  const isDashboardTab = activeTab === 'dashboard';

  return (
    <div
      data-hub-guides={showGuides ? 'visible' : 'hidden'}
      className="order-hub-shell flex-1 min-h-0 flex bg-[#1F9D97] lg:p-2.5 lg:pl-0 lg:pt-1.5 overflow-hidden"
    >
      {/* LEFT COLLAPSIBLE TEAL SIDEBAR (Zero Icon Jump + Seamless Cutout Active Tab) */}
      <aside
        aria-label="Navigasi Pusat Atur Pesanan"
        className={`relative shrink-0 flex flex-col bg-[#1F9D97] text-white select-none z-20 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[228px]'
        }`}
      >
        {/* Floating Collapse Handle on Right Edge */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          title={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          className="absolute -right-3 top-5 z-30 w-6 h-6 rounded-full bg-white border border-[#C5DCDC] shadow-[0_2px_3px_-1px_rgba(31,29,72,0.14)] text-[#1F1D48] hover:text-[#1F9D97] hover:border-[#1F9D97] flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft
            className={`w-3.5 h-3.5 transition-transform duration-300 ${
              sidebarCollapsed ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Brand Header (Fixed Icon X = pl-[19px] for Zero Icon Jump) */}
        <div className="h-14 flex items-center pl-[19px] pr-3 shrink-0 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-white/18 border border-white/20 flex items-center justify-center shrink-0">
            <Store className="w-[18px] h-[18px] text-white" />
          </div>
          <div
            className={`min-w-0 overflow-hidden transition-all duration-300 ${
              sidebarCollapsed ? 'opacity-0 max-w-0 ml-0' : 'opacity-100 max-w-[156px] ml-2.5'
            }`}
          >
            <div className="text-[12px] font-bold text-white leading-tight truncate whitespace-nowrap">
              Pusat Pesanan
            </div>
            <div className="text-[10px] text-white/80 leading-tight truncate whitespace-nowrap mt-0.5">
              Atur order &amp; WA · IDEA
            </div>
          </div>
        </div>

        {/* Navigation Links with Seamless Cutout Active Tab */}
        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-visible order-hub-sidebar-scroll py-2 pl-2.5 space-y-1">
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-full h-10 flex items-center pl-3.5 pr-3 text-left transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'order-hub-nav-cutout font-semibold text-[#1F1D48]'
                    : 'rounded-l-full text-white/85 hover:text-white hover:bg-white/12 font-medium'
                }`}
              >
                <span
                  className={`shrink-0 flex items-center justify-center transition-colors ${
                    isActive ? 'text-[#1F9D97]' : 'text-white/90 group-hover:text-white'
                  }`}
                >
                  {item.icon}
                </span>

                <span
                  className={`min-w-0 flex-1 flex items-center justify-between gap-1.5 overflow-hidden transition-all duration-300 ${
                    sidebarCollapsed ? 'opacity-0 max-w-0 ml-0' : 'opacity-100 max-w-[165px] ml-2.5'
                  }`}
                >
                  <span className="text-[11px] truncate whitespace-nowrap">{item.label}</span>
                  {item.badge !== undefined && item.badge !== '' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-[#E4F7F6] text-[#1F9D97]'
                          : 'bg-white/15 text-white/95'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>

                {/* Right-side Hover Tooltip when Sidebar is Collapsed */}
                {sidebarCollapsed && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full ml-2.5 top-1/2 -translate-y-1/2 z-50 px-2.5 py-1 rounded-lg bg-[#1F1D48] text-white text-[11px] font-medium whitespace-nowrap shadow-[0_3px_6px_-2px_rgba(31,29,72,0.22)] opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150"
                  >
                    {item.label}
                    {item.badge !== undefined && item.badge !== '' ? ` (${item.badge})` : ''}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Smart Pulse Card: Kesiapan Toko (smooth grid-rows collapse) */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 shrink-0 ${
            sidebarCollapsed
              ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
              : 'grid-rows-[1fr] opacity-100'
          }`}
        >
          <div className="overflow-hidden px-3 pb-2.5">
            <div className="relative rounded-2xl bg-white/15 border border-white/15 p-3 overflow-hidden">
              {/* Soft Coral Blush Decorative Accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 -right-5 w-16 h-16 rounded-full bg-[#F7B7C4]/35"
              />
              <div className="relative flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white">
                  <Sparkles className="w-3.5 h-3.5 text-[#FDE068] shrink-0" />
                  Siap Jualan
                </span>
                <span className="text-[11px] font-bold text-[#FDE068] tabular-nums">
                  {readiness.percent}%
                </span>
              </div>
              <div className="relative mt-2 h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FDE068] transition-all duration-300"
                  style={{ width: `${Math.max(8, Math.min(100, readiness.percent))}%` }}
                />
              </div>
              <div className="relative mt-1.5 text-[10px] text-white/90 leading-snug truncate">
                {readiness.percent >= 100
                  ? 'Semua beres, siap terima order!'
                  : `${readiness.completedCount}/${readiness.totalCount} · ${readiness.nextLabel}`}
              </div>
              <button
                type="button"
                onClick={readiness.onNextAction}
                className="relative mt-2.5 w-full py-1.5 px-2.5 text-[11px] font-semibold order-hub-btn-yellow cursor-pointer shadow-[0_2px_4px_-1px_rgba(31,29,72,0.14)] active:scale-[0.98]"
              >
                {readiness.nextActionLabel}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Mode Switcher: Web | Mode HP */}
        <div className="px-3 pb-3 pt-1 shrink-0">
          {sidebarCollapsed ? (
            <div className="flex justify-center">
              <IconTooltipButton
                label={
                  merchantViewMode === 'web'
                    ? 'Lihat tampilan HP'
                    : 'Balik ke tampilan Web'
                }
                tooltipPosition="right"
                onClick={() =>
                  onChangeMerchantViewMode(merchantViewMode === 'web' ? 'mobile' : 'web')
                }
                className="w-10 h-10 rounded-full bg-[#FDE068] hover:bg-[#FAD341] text-[#1F1D48] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.16)] transition-colors"
              >
                {merchantViewMode === 'web' ? (
                  <Monitor className="w-4 h-4" />
                ) : (
                  <Smartphone className="w-4 h-4" />
                )}
              </IconTooltipButton>
            </div>
          ) : (
            <div
              role="group"
              aria-label="Pilih mode tampilan Web atau Mobile"
              className="p-1 rounded-full bg-white/15 grid grid-cols-2 gap-1"
            >
              <button
                type="button"
                onClick={() => onChangeMerchantViewMode('web')}
                aria-pressed={merchantViewMode === 'web'}
                className={`h-7 rounded-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  merchantViewMode === 'web'
                    ? 'bg-[#FDE068] text-[#1F1D48] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.15)]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span>Web</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMerchantViewMode('mobile')}
                aria-pressed={merchantViewMode === 'mobile'}
                className={`h-7 rounded-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  merchantViewMode === 'mobile'
                    ? 'bg-[#FDE068] text-[#1F1D48] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.15)]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Mode HP</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN ROUNDED WORKSPACE COLUMN (#DCEAEA Darker Soft Aqua Canvas inside Teal Frame) */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#DCEAEA] lg:rounded-[26px] overflow-hidden shadow-[0_3px_6px_-2px_rgba(31,29,72,0.10)]">
        {/* Sticky Top Header (h-14 bg-white border-b border-[#C5DCDC]) */}
        <header className="h-14 bg-white border-b border-[#C5DCDC] px-4 sm:px-5 shrink-0 flex items-center justify-between gap-3">
          {/* Left: Dashboard Title on Default View OR Compact Icon + Numbers KPI Strip on Menu Pages */}
          <div className="min-w-0 flex items-center gap-2 overflow-visible">
            {isDashboardTab ? (
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11.5px] leading-tight truncate">
                  <span className="font-bold text-[#1F1D48] truncate">
                    {merchantViewMode === 'mobile' ? 'Mode HP · Beranda' : 'Beranda Toko · IDEA'}
                  </span>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[#1F9D97] text-[10px] font-bold tabular-nums shrink-0">
                    Siap Jualan {readiness.percent}%
                  </span>
                </div>
                {showGuides && activeNav?.description && (
                  <p className="text-[11px] text-[#5A7575] truncate mt-0.5 leading-tight">
                    {activeNav.description}
                  </p>
                )}
              </div>
            ) : (
              /* Compact Executive Icon + Angka KPI Strip (Produk Siap Jual -> Kesiapan Toko) */
              <div
                role="region"
                aria-label="Ringkasan metrik toko"
                className="flex items-center gap-1.5 sm:gap-2 flex-wrap tabular-nums"
              >
                {kpiItems.map((kpi) => (
                  <button
                    key={kpi.id}
                    type="button"
                    onClick={kpi.onClick}
                    aria-label={`${kpi.label}: ${kpi.value}`}
                    className={`group relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border transition-colors cursor-pointer shrink-0 ${
                      kpi.highlight
                        ? 'bg-[#E4F7F6] border-[#1F9D97]/40 text-[#1F1D48] hover:bg-[#D5F2F6]'
                        : 'bg-[#F4FAFA] border-[#C5DCDC] text-[#1F1D48] hover:border-[#1F9D97] hover:bg-[#E4F7F6]/60'
                    }`}
                  >
                    <span
                      className={`shrink-0 flex items-center justify-center ${
                        kpi.highlight ? 'text-[#1F9D97]' : 'text-[#1F9D97]'
                      }`}
                    >
                      {kpi.icon}
                    </span>
                    <span
                      className={`text-[11px] font-bold leading-none ${
                        kpi.highlight ? 'text-[#1F9D97]' : 'text-[#1F1D48]'
                      }`}
                    >
                      {kpi.shortValue}
                    </span>

                    {/* Hover Tooltip detailing full KPI name & sub */}
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 px-2.5 py-1 rounded-lg bg-[#1F1D48] text-white text-[11px] font-medium whitespace-nowrap shadow-[0_3px_6px_-2px_rgba(31,29,72,0.22)] opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150"
                    >
                      {kpi.label} · {kpi.value}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Icon-Only Utilities with Hover Tooltips + Store Profile Pill */}
          <div className="flex items-center gap-1.5 shrink-0">
            <IconTooltipButton
              label={showGuides ? 'Sembunyiin tips' : 'Lihat tips & panduan'}
              tooltipAlign="center"
              onClick={onToggleGuides}
              aria-pressed={showGuides}
              className={`w-8 h-8 rounded-full border transition-colors ${
                showGuides
                  ? 'bg-[#E4F7F6] border-[#1F9D97]/45 text-[#1F9D97]'
                  : 'bg-white border-[#C5DCDC] text-[#1F1D48]/70 hover:text-[#1F9D97] hover:bg-[#DCEAEA]'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </IconTooltipButton>

            <IconTooltipButton
              label="Panduan kategori jualan"
              tooltipAlign="center"
              onClick={onOpenBusinessGuide}
              className="w-8 h-8 rounded-full bg-white border border-[#C5DCDC] text-[#1F1D48]/70 hover:text-[#1F9D97] hover:bg-[#DCEAEA] transition-colors"
            >
              <BookOpen className="w-4 h-4" />
            </IconTooltipButton>

            <IconTooltipButton
              label={
                merchantViewMode === 'web'
                  ? 'Lihat tampilan HP'
                  : 'Balik ke tampilan Web'
              }
              tooltipAlign="right"
              onClick={() =>
                onChangeMerchantViewMode(merchantViewMode === 'web' ? 'mobile' : 'web')
              }
              className="w-8 h-8 rounded-full bg-white border border-[#C5DCDC] text-[#1F1D48]/70 hover:text-[#1F9D97] hover:bg-[#DCEAEA] transition-colors"
            >
              {merchantViewMode === 'web' ? (
                <Smartphone className="w-4 h-4" />
              ) : (
                <Monitor className="w-4 h-4" />
              )}
            </IconTooltipButton>

            <span aria-hidden="true" className="h-5 w-px bg-[#D5E6E6] mx-1 hidden sm:block" />

            {/* Store Profile Pill */}
            <div className="flex items-center gap-2 pl-1">
              <div className="hidden sm:block text-right min-w-0 max-w-[140px]">
                {projects.length > 1 && onSelectProject ? (
                  <div className="relative inline-flex items-center max-w-full">
                    <select
                      aria-label="Pilih unit usaha aktif"
                      value={activeProjectId}
                      onChange={(e) => {
                        if (e.target.value && e.target.value !== activeProjectId) {
                          onSelectProject(e.target.value);
                        }
                      }}
                      className="appearance-none bg-transparent pr-4 text-[11px] font-bold text-[#1F1D48] truncate max-w-[130px] outline-none cursor-pointer leading-tight"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.project.title || 'Unit Usaha'}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-[#1F9D97] pointer-events-none -ml-3.5 shrink-0" />
                  </div>
                ) : (
                  <div className="text-[11px] font-bold text-[#1F1D48] truncate leading-tight">
                    {storeName}
                  </div>
                )}
                <div className="text-[10px] text-slate-500 truncate leading-tight">
                  {categoryLabel}
                </div>
              </div>
              <div
                title={storeName}
                className="w-8 h-8 rounded-full bg-[#D5F2F6] text-[#1F1D48] text-[11px] font-bold flex items-center justify-center shrink-0 border border-[#C5DCDC]"
              >
                {storeInitials}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Content (Dashboard, Split-Screen 60/40, or Twin-Phone Mobile Mode) */}
        <div className="order-hub-workspace flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Pinned Bottom Footer (bg-white border-t border-[#D5E6E6]) */}
        <footer className="h-9 bg-white border-t border-[#D5E6E6] px-4 sm:px-5 shrink-0 flex items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-400 shrink-0">Jenis usaha:</span>
            <button
              type="button"
              onClick={() => onSelectTab('usaha')}
              className="px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[#1F1D48] font-semibold hover:bg-[#D5F2F6] transition-colors truncate cursor-pointer"
            >
              {categoryLabel}
            </button>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            {syncNotice ? (
              <span className="inline-flex items-center gap-1 text-[#1F9D97] font-semibold truncate">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{syncNotice}</span>
              </span>
            ) : (
              <span className="text-slate-500 truncate tabular-nums">{lastActivityText}</span>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
