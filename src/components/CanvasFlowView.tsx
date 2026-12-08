import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  GitBranch,
  Home,
  Layers,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BuilderProject,
  FlowMethodMode,
  FlowPaymentMethodItem,
  FlowScreenId,
  ProjectFlowConfig,
} from '../types/builder';
import {
  FLOW_METHOD_PRESETS,
  applyFlowMethodPreset,
  resolveProjectFlowConfig,
} from '../utils/flowConfig';
import { PageRuntimeRenderer } from './PageRuntimeRenderer';

interface CanvasFlowViewProps {
  projectId: string;
  project: BuilderProject;
  activeSubPageId: string | null;
  zoom: number;
  onUpdateFlowConfig?: (updater: (prev: ProjectFlowConfig) => ProjectFlowConfig) => void;
  onOpenPageDesign: (pageId: string | null) => void;
  onInspectScreenInDevice: (
    os: 'ios' | 'android',
    screenId: FlowScreenId,
    subPageId?: string | null
  ) => void;
  onAddSubPage?: () => string | null;
}

const MINI_RENDER_W = 390;
const MINI_RENDER_H = 780;
const MINI_SCALE = 0.54;
const MINI_FRAME_W = Math.round(MINI_RENDER_W * MINI_SCALE); // ~211px
const MINI_FRAME_H = Math.round(MINI_RENDER_H * MINI_SCALE); // ~421px

interface FlowCardDescriptor {
  key: string;
  screenId: FlowScreenId;
  subPageId?: string | null;
  title: string;
  subtitle: string;
  optionalKey?: keyof ProjectFlowConfig['screens'];
  editableKind: 'page' | 'splash' | 'payment' | 'success' | 'checkout_info';
  badge?: string;
}

export function CanvasFlowView({
  projectId,
  project,
  activeSubPageId,
  zoom,
  onUpdateFlowConfig,
  onOpenPageDesign,
  onInspectScreenInDevice,
  onAddSubPage,
}: CanvasFlowViewProps) {
  const flowConfig = useMemo(() => resolveProjectFlowConfig(project), [project]);
  const pages = project.pages ?? [];
  const [editingDrawer, setEditingDrawer] = useState<'splash' | 'payment' | 'success' | null>(null);
  const [isMethodMenuOpen, setIsMethodMenuOpen] = useState(false);
  const methodMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMethodMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (methodMenuRef.current && !methodMenuRef.current.contains(e.target as Node)) {
        setIsMethodMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isMethodMenuOpen]);

  const commitFlow = (updater: (prev: ProjectFlowConfig) => ProjectFlowConfig) => {
    if (!onUpdateFlowConfig) return;
    onUpdateFlowConfig(updater);
  };

  const handleSelectMethod = (method: FlowMethodMode) => {
    commitFlow((prev) => applyFlowMethodPreset(prev, method));
    setIsMethodMenuOpen(false);
  };

  const handleToggleScreen = (key: keyof ProjectFlowConfig['screens']) => {
    commitFlow((prev) => {
      const nextVal = !prev.screens[key];
      return {
        ...prev,
        method: 'flexible',
        screens: {
          ...prev.screens,
          [key]: nextVal,
        },
        splash:
          key === 'splash'
            ? {
                ...prev.splash,
                enabled: nextVal,
              }
            : prev.splash,
      };
    });
  };

  // Build ordered list of visible live mobile screens (Foodgo-style horizontal pipeline)
  const visibleCards = useMemo<FlowCardDescriptor[]>(() => {
    const list: FlowCardDescriptor[] = [];

    if (flowConfig.screens.splash) {
      list.push({
        key: 'splash',
        screenId: 'splash',
        title: 'Splash Screen',
        subtitle: `${(flowConfig.splash.durationMs / 1000).toFixed(1)}d · Tutup loading awal`,
        optionalKey: 'splash',
        editableKind: 'splash',
        badge: 'Awal',
      });
    }

    list.push({
      key: 'home',
      screenId: 'home',
      subPageId: null,
      title: 'Beranda',
      subtitle: `${project.blocks.length} komponen aktif`,
      editableKind: 'page',
      badge: 'Utama',
    });

    if (flowConfig.screens.subpages) {
      pages.forEach((pg, idx) => {
        list.push({
          key: `subpage_${pg.id}`,
          screenId: 'subpages',
          subPageId: pg.id,
          title: pg.title || `Sub-Halaman ${idx + 1}`,
          subtitle: `${pg.blocks.length} komponen`,
          optionalKey: 'subpages',
          editableKind: 'page',
          badge: 'Halaman',
        });
      });
    }

    if (flowConfig.screens.order_popup) {
      list.push({
        key: 'order_popup',
        screenId: 'order_popup',
        title: 'Pop-Up Pesanan',
        subtitle: 'Kapsul keranjang melayang',
        optionalKey: 'order_popup',
        editableKind: 'checkout_info',
        badge: 'Keranjang',
      });
    }

    if (flowConfig.screens.checkout) {
      list.push({
        key: 'checkout',
        screenId: 'checkout',
        title:
          flowConfig.method === 'wa_courier'
            ? 'Checkout & Kurir'
            : flowConfig.method === 'wa_only'
            ? 'Checkout WA'
            : 'Checkout',
        subtitle:
          flowConfig.method === 'wa_courier'
            ? 'Ringkasan + estimasi ongkir'
            : flowConfig.screens.payment_confirm && !flowConfig.screens.payment_method
            ? 'Ringkasan + pilih bayar'
            : 'Ringkasan pesanan & data',
        optionalKey: 'checkout',
        editableKind: 'checkout_info',
        badge: 'Order',
      });
    }

    if (flowConfig.screens.payment_method) {
      list.push({
        key: 'payment_method',
        screenId: 'payment_method',
        title: 'Pilih Metode Bayar',
        subtitle: `${flowConfig.paymentMethods.filter((m) => m.enabled).length} metode aktif`,
        optionalKey: 'payment_method',
        editableKind: 'payment',
        badge: 'Bayar',
      });
    }

    if (flowConfig.screens.payment_confirm) {
      list.push({
        key: 'payment_confirm',
        screenId: 'payment_confirm',
        title: 'Bayar & Konfirmasi',
        subtitle: 'Auto-Resume aman reload',
        optionalKey: 'payment_confirm',
        editableKind: 'payment',
        badge: 'Aman',
      });
    }

    if (flowConfig.screens.payment_success) {
      list.push({
        key: 'payment_success',
        screenId: 'payment_success',
        title:
          flowConfig.screens.payment_confirm ? 'Pembayaran Berhasil' : 'Pesanan Terkirim',
        subtitle: 'Konfirmasi akhir + WA',
        optionalKey: 'payment_success',
        editableKind: 'success',
        badge: 'Selesai',
      });
    }

    return list;
  }, [flowConfig, pages, project.blocks.length]);

  const activeMethodMeta =
    FLOW_METHOD_PRESETS.find((m) => m.id === flowConfig.method) ?? FLOW_METHOD_PRESETS[0];

  const screenTogglePills: Array<{
    key: keyof ProjectFlowConfig['screens'];
    label: string;
  }> = [
    { key: 'splash', label: 'Splash' },
    { key: 'subpages', label: 'Sub-Halaman' },
    { key: 'order_popup', label: 'Pop-Up' },
    { key: 'checkout', label: 'Checkout' },
    { key: 'payment_method', label: 'Metode Bayar' },
    { key: 'payment_confirm', label: 'Bayar & Konfirmasi' },
    { key: 'payment_success', label: 'Berhasil' },
  ];

  const updatePaymentMethod = (
    methodId: string,
    patch: Partial<FlowPaymentMethodItem>
  ) => {
    commitFlow((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.map((m) =>
        m.id === methodId ? { ...m, ...patch } : m
      ),
    }));
  };

  return (
    <div
      data-canvas-flow-view="1"
      className="min-h-full w-full flex flex-col relative"
      style={{
        backgroundColor: '#EDF2F7',
        backgroundImage:
          'radial-gradient(circle, rgba(148, 163, 184, 0.32) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {/* Sticky Compact Flow Control Bar (4 Methods + Modular Screen ON/OFF Toggles) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="sticky top-0 left-0 z-20 px-4 py-2.5 bg-white/95 backdrop-blur-sm border-b border-[#DCE5EF] flex flex-col gap-2 pr-16"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Dropdown Metode Alur (Default: Pesan di WA) */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#17243D] shrink-0">
              <GitBranch className="w-3.5 h-3.5 text-[#00A873]" />
              <span>Metode Alur :</span>
            </span>

            <div ref={methodMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isMethodMenuOpen}
                onClick={() => setIsMethodMenuOpen((v) => !v)}
                className={`h-7 pl-2.5 pr-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  isMethodMenuOpen
                    ? 'bg-white border-[#00A873] text-[#17243D] ring-2 ring-emerald-500/15'
                    : 'bg-white border-slate-200 text-[#17243D] hover:border-slate-300 hover:bg-slate-50/80'
                }`}
              >
                <span>{activeMethodMeta.shortLabel}</span>
                {activeMethodMeta.id === 'wa_only' && (
                  <span className="px-1.5 py-px rounded bg-emerald-50 text-emerald-700 text-[9.5px] font-bold">
                    Default
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                    isMethodMenuOpen ? 'rotate-180 text-emerald-600' : ''
                  }`}
                />
              </button>

              {isMethodMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Pilih Metode Alur"
                  className="absolute left-0 top-full mt-1.5 w-[290px] bg-white border border-slate-200/90 rounded-xl shadow-[0_14px_34px_rgba(15,23,42,0.14)] p-1.5 z-40"
                >
                  {FLOW_METHOD_PRESETS.map((preset) => {
                    const active = flowConfig.method === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => handleSelectMethod(preset.id)}
                        className={`w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                          active
                            ? 'bg-[#ECFDF6] text-[#065F46]'
                            : 'text-[#17243D] hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold leading-tight">
                              {preset.shortLabel}
                            </span>
                            {preset.id === 'wa_only' && (
                              <span className="px-1.5 py-px rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                            {preset.description}
                          </p>
                        </div>
                        {active && (
                          <Check className="w-3.5 h-3.5 text-[#00A873] shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-1.5">
            {onAddSubPage && (
              <button
                type="button"
                onClick={() => {
                  if (!flowConfig.screens.subpages) {
                    commitFlow((prev) => ({
                      ...prev,
                      method: 'flexible',
                      screens: { ...prev.screens, subpages: true },
                    }));
                  }
                  onAddSubPage();
                }}
                className="h-7 px-2.5 rounded-lg bg-[#ECFDF6] hover:bg-[#D5F7EA] border border-[#00C98A]/35 text-[#008F63] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sub-Halaman</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setEditingDrawer((prev) => (prev === 'splash' ? null : 'splash'))
              }
              className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                editingDrawer === 'splash'
                  ? 'bg-[#17243D] border-[#17243D] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-3 h-3 text-[#00C98A]" />
              <span>Atur Splash</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setEditingDrawer((prev) => (prev === 'payment' ? null : 'payment'))
              }
              className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                editingDrawer === 'payment'
                  ? 'bg-[#17243D] border-[#17243D] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CreditCard className="w-3 h-3 text-[#00C98A]" />
              <span>Atur Bayar</span>
            </button>
          </div>
        </div>

        {/* Modular Screen ON/OFF Toggles */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-semibold text-slate-500">Layar Aktif:</span>
            {screenTogglePills.map((pill) => {
              const isOn = flowConfig.screens[pill.key];
              return (
                <button
                  key={pill.key}
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  onClick={() => handleToggleScreen(pill.key)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-all cursor-pointer ${
                    isOn
                      ? 'bg-[#ECFDF6] border-[#00C98A]/50 text-[#007A55]'
                      : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOn ? 'bg-[#00C98A]' : 'bg-slate-300'
                    }`}
                  />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
          <div className="text-[10px] text-slate-500 hidden xl:flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00A873]" />
            <span>{activeMethodMeta.description}</span>
          </div>
        </div>
      </div>

      {/* Inline Quick Settings Drawer (Splash / Payment / Success) */}
      {editingDrawer && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mx-4 mt-3 bg-white border border-[#DCE5EF] rounded-2xl shadow-md p-3.5 z-20 max-w-[820px]"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-[#00A873]" />
              <span className="text-[11.5px] font-bold text-[#17243D]">
                {editingDrawer === 'splash'
                  ? 'Pengaturan Splash Screen (Penutup Loading Awal Live Web)'
                  : editingDrawer === 'payment'
                  ? 'Pengaturan Metode Pembayaran & Konfirmasi'
                  : 'Pengaturan Layar Pesanan Berhasil'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingDrawer(null)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              aria-label="Tutup pengaturan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {editingDrawer === 'splash' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Judul Brand Splash
                </label>
                <input
                  type="text"
                  value={flowConfig.splash.title}
                  onChange={(e) =>
                    commitFlow((prev) => ({
                      ...prev,
                      splash: { ...prev.splash, title: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Subjudul Singkat
                </label>
                <input
                  type="text"
                  value={flowConfig.splash.subtitle}
                  onChange={(e) =>
                    commitFlow((prev) => ({
                      ...prev,
                      splash: { ...prev.splash, subtitle: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Durasi Tampil ({(flowConfig.splash.durationMs / 1000).toFixed(1)} detik)
                </label>
                <input
                  type="range"
                  min={600}
                  max={2600}
                  step={100}
                  value={flowConfig.splash.durationMs}
                  onChange={(e) =>
                    commitFlow((prev) => ({
                      ...prev,
                      splash: { ...prev.splash, durationMs: Number(e.target.value) },
                    }))
                  }
                  className="w-full mt-1.5 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Warna Utama
                  </label>
                  <input
                    type="color"
                    value={flowConfig.splash.bgColor}
                    onChange={(e) =>
                      commitFlow((prev) => ({
                        ...prev,
                        splash: { ...prev.splash, bgColor: e.target.value },
                      }))
                    }
                    className="w-full h-7 rounded cursor-pointer border border-slate-200"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Gradien Bawah
                  </label>
                  <input
                    type="color"
                    value={flowConfig.splash.bgGradientTo || '#0F766E'}
                    onChange={(e) =>
                      commitFlow((prev) => ({
                        ...prev,
                        splash: { ...prev.splash, bgGradientTo: e.target.value },
                      }))
                    }
                    className="w-full h-7 rounded cursor-pointer border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  URL Logo (Opsional)
                </label>
                <input
                  type="url"
                  value={flowConfig.splash.logoUrl || ''}
                  onChange={(e) =>
                    commitFlow((prev) => ({
                      ...prev,
                      splash: { ...prev.splash, logoUrl: e.target.value },
                    }))
                  }
                  placeholder="https://..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] outline-none focus:border-[#00C98A]"
                />
              </div>
              <div className="flex flex-col justify-center gap-1.5">
                <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flowConfig.splash.oncePerSession}
                    onChange={(e) =>
                      commitFlow((prev) => ({
                        ...prev,
                        splash: { ...prev.splash, oncePerSession: e.target.checked },
                      }))
                    }
                  />
                  <span>Tampil sekali per sesi kunjungan</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flowConfig.splash.skipWhenTransactionActive}
                    onChange={(e) =>
                      commitFlow((prev) => ({
                        ...prev,
                        splash: {
                          ...prev.splash,
                          skipWhenTransactionActive: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>Lewati otomatis saat pembayaran aktif</span>
                </label>
              </div>
            </div>
          )}

          {editingDrawer === 'payment' && (
            <div className="space-y-2.5 text-[11px]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {flowConfig.paymentMethods.map((method) => (
                  <div
                    key={method.id}
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
                      method.enabled
                        ? 'border-[#00C98A]/45 bg-[#FAFFFD]'
                        : 'border-slate-200 bg-slate-50/70 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#17243D] truncate">{method.label}</span>
                      <input
                        type="checkbox"
                        checked={method.enabled}
                        onChange={(e) =>
                          updatePaymentMethod(method.id, { enabled: e.target.checked })
                        }
                        className="cursor-pointer"
                      />
                    </div>
                    <input
                      type="text"
                      value={method.bankOrProvider || ''}
                      onChange={(e) =>
                        updatePaymentMethod(method.id, { bankOrProvider: e.target.value })
                      }
                      placeholder="Nama Bank / Penyedia (mis. BCA)"
                      className="w-full px-2 py-1 rounded-md border border-slate-200 text-[10.5px]"
                    />
                    {method.type === 'qris' ? (
                      <input
                        type="url"
                        value={method.qrisImageUrl || ''}
                        onChange={(e) =>
                          updatePaymentMethod(method.id, { qrisImageUrl: e.target.value })
                        }
                        placeholder="URL Gambar QRIS (opsional)"
                        className="w-full px-2 py-1 rounded-md border border-slate-200 text-[10.5px]"
                      />
                    ) : method.type !== 'cod' ? (
                      <>
                        <input
                          type="text"
                          value={method.accountNumber || ''}
                          onChange={(e) =>
                            updatePaymentMethod(method.id, { accountNumber: e.target.value })
                          }
                          placeholder="Nomor Rekening / No. e-Wallet"
                          className="w-full px-2 py-1 rounded-md border border-slate-200 text-[10.5px] font-mono"
                        />
                        <input
                          type="text"
                          value={method.accountName || ''}
                          onChange={(e) =>
                            updatePaymentMethod(method.id, { accountName: e.target.value })
                          }
                          placeholder="Atas Nama"
                          className="w-full px-2 py-1 rounded-md border border-slate-200 text-[10.5px]"
                        />
                      </>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          )}

          {editingDrawer === 'success' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Judul Berhasil
                </label>
                <input
                  type="text"
                  value={flowConfig.successTitle || ''}
                  onChange={(e) =>
                    commitFlow((prev) => ({ ...prev, successTitle: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Pesan Konfirmasi
                </label>
                <input
                  type="text"
                  value={flowConfig.successSubtitle || ''}
                  onChange={(e) =>
                    commitFlow((prev) => ({ ...prev, successSubtitle: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Tombol Kembali
                </label>
                <input
                  type="text"
                  value={flowConfig.successBackLabel || ''}
                  onChange={(e) =>
                    commitFlow((prev) => ({ ...prev, successBackLabel: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Horizontal Foodgo-Style Live Multi-Screen Pipeline */}
      <div className="flex-1 px-6 py-7 pr-20 overflow-visible">
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
          className="inline-flex items-start gap-3 transition-transform duration-150"
        >
          {visibleCards.map((card, index) => {
            const isCurrentSubPage =
              card.screenId === 'home'
                ? activeSubPageId === null
                : card.screenId === 'subpages' && activeSubPageId === card.subPageId;

            return (
              <React.Fragment key={card.key}>
                {index > 0 && (
                  <div className="flex flex-col items-center justify-center self-center pt-6 px-0.5 text-slate-400 shrink-0">
                    <div className="flex items-center">
                      <div className="w-4 h-[2px] bg-[#00C98A]/65 rounded-full" />
                      <ArrowRight className="w-4 h-4 text-[#00A873] -ml-1" />
                    </div>
                  </div>
                )}

                <div className="flex flex-col items-center gap-2 shrink-0 group/flowcard">
                  {/* Top Card Label & Step Index */}
                  <div className="w-full flex items-center justify-between gap-1.5 px-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-[#17243D] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#17243D] truncate max-w-[140px]">
                          {card.title}
                        </div>
                        <div className="text-[9.5px] text-slate-500 truncate max-w-[140px]">
                          {card.subtitle}
                        </div>
                      </div>
                    </div>
                    {card.badge && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[9px] font-bold text-slate-600 shrink-0">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  {/* Live Scaled Mobile Screen Frame (Clean Foodgo Style) */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      if (card.editableKind === 'page') {
                        onOpenPageDesign(card.subPageId ?? null);
                      } else if (card.editableKind === 'splash') {
                        setEditingDrawer('splash');
                      } else if (card.editableKind === 'payment') {
                        setEditingDrawer('payment');
                      } else if (card.editableKind === 'success') {
                        setEditingDrawer('success');
                      } else {
                        onInspectScreenInDevice('ios', card.screenId, card.subPageId);
                      }
                    }}
                    style={{
                      width: `${MINI_FRAME_W}px`,
                      height: `${MINI_FRAME_H}px`,
                    }}
                    className={`relative rounded-[24px] bg-white overflow-hidden transition-all cursor-pointer shadow-[0_14px_30px_rgba(15,23,42,0.10)] border-2 ${
                      isCurrentSubPage
                        ? 'border-[#00C98A] ring-4 ring-[#00C98A]/15'
                        : 'border-white hover:border-[#00C98A]/65 hover:-translate-y-0.5'
                    }`}
                  >
                    {/* Scaled live PageRuntimeRenderer */}
                    <div
                      style={{
                        width: `${MINI_RENDER_W}px`,
                        height: `${MINI_RENDER_H}px`,
                        transform: `scale(${MINI_SCALE})`,
                        transformOrigin: 'top left',
                      }}
                      className="pointer-events-none select-none bg-white overflow-hidden"
                    >
                      <PageRuntimeRenderer
                        projectId={projectId}
                        project={project}
                        mode="embedded_preview"
                        viewportWidth={MINI_RENDER_W}
                        viewportHeight={MINI_RENDER_H}
                        initialSubPageId={card.subPageId ?? null}
                        previewFlowScreen={
                          card.screenId === 'home' || card.screenId === 'subpages'
                            ? 'home'
                            : card.screenId
                        }
                        alwaysShowFloatingPreview={card.screenId === 'order_popup'}
                        previewFloatingCapsuleOverride={
                          card.screenId === 'order_popup'
                            ? {
                                count: 2,
                                totalAmount: 65000,
                                orderTypeSummary: [
                                  {
                                    id: 'demo_order',
                                    label: 'Order Sekarang',
                                    count: 2,
                                    amount: 65000,
                                  },
                                ],
                              }
                            : undefined
                        }
                      />
                    </div>

                    {/* Subtle hover overlay indicator */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/20 to-transparent opacity-0 group-hover/flowcard:opacity-100 transition-opacity" />
                  </div>

                  {/* Quick Connected Actions Bar: Edit | iOS | Android */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full flex items-center justify-between gap-1 px-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (card.editableKind === 'page') {
                          onOpenPageDesign(card.subPageId ?? null);
                        } else if (card.editableKind === 'splash') {
                          setEditingDrawer('splash');
                        } else if (card.editableKind === 'payment') {
                          setEditingDrawer('payment');
                        } else if (card.editableKind === 'success') {
                          setEditingDrawer('success');
                        } else {
                          onInspectScreenInDevice('ios', card.screenId, card.subPageId);
                        }
                      }}
                      className="flex-1 h-7 px-2 rounded-lg bg-white hover:bg-[#ECFDF6] border border-slate-200 hover:border-[#00C98A]/60 text-[#17243D] hover:text-[#008F63] text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      {card.editableKind === 'page' ? (
                        <>
                          <Home className="w-3 h-3" />
                          <span>Desain</span>
                        </>
                      ) : card.editableKind === 'checkout_info' ? (
                        <>
                          <ShoppingBag className="w-3 h-3" />
                          <span>Uji Alur</span>
                        </>
                      ) : (
                        <>
                          <Pencil className="w-3 h-3" />
                          <span>Atur</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onInspectScreenInDevice('ios', card.screenId, card.subPageId)
                      }
                      title={`Lihat ${card.title} di mode iOS`}
                      className="h-7 px-2 rounded-lg bg-white hover:bg-slate-900 border border-slate-200 hover:border-slate-900 text-slate-700 hover:text-white text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Smartphone className="w-3 h-3" />
                      <span>iOS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onInspectScreenInDevice('android', card.screenId, card.subPageId)
                      }
                      title={`Lihat ${card.title} di mode Android`}
                      className="h-7 px-2 rounded-lg bg-white hover:bg-emerald-600 border border-slate-200 hover:border-emerald-600 text-slate-700 hover:text-white text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Andro</span>
                    </button>
                  </div>
                </div>
              </React.Fragment>
            );
          })}

          {/* Trailing "+ Tambah Sub-Halaman" Ghost Card */}
          {onAddSubPage && (
            <div className="flex flex-col items-center justify-center self-center pl-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!flowConfig.screens.subpages) {
                    commitFlow((prev) => ({
                      ...prev,
                      method: 'flexible',
                      screens: { ...prev.screens, subpages: true },
                    }));
                  }
                  const createdId = onAddSubPage();
                  if (createdId) onOpenPageDesign(createdId);
                }}
                style={{ width: '150px', height: `${MINI_FRAME_H}px` }}
                className="mt-8 rounded-[24px] border-2 border-dashed border-slate-300 hover:border-[#00C98A] bg-white/60 hover:bg-[#ECFDF6]/60 flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-[#008F63] transition-all cursor-pointer px-4 text-center"
              >
                <span className="w-10 h-10 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-bold">Tambah Sub-Halaman</span>
                <span className="text-[9.5px] opacity-75">
                  Opsional · bisa ON/OFF kapan saja
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Subtle Status Hint */}
      <div className="px-5 py-2 border-t border-[#DCE5EF] bg-white/80 flex items-center justify-between gap-2 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[#00A873]" />
          <span>
            {visibleCards.length} layar aktif dalam alur · Terkoneksi langsung ke iOS, Android &amp; Live Web
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-[#008F63] font-semibold">
          <CheckCircle2 className="w-3 h-3" />
          <span>Auto-Resume Transaksi Aktif</span>
        </span>
      </div>
    </div>
  );
}
