import { useMemo, useState } from 'react';
import {
  Check,
  CopyPlus,
  Download,
  Globe,
  Layers,
  LayoutTemplate,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { BuilderProject, SavedWebTemplate, WebTemplateCategory } from '../../types/builder';
import {
  WEB_TEMPLATE_CATEGORIES,
  WEB_TEMPLATE_CATEGORY_LABELS,
  computeWebTemplateStats,
  instantiateWebTemplateSnapshot,
} from '../../utils/webTemplateHelpers';
import { IconTooltipButton } from '../IconTooltipButton';
import { PageRuntimeRenderer } from '../PageRuntimeRenderer';

interface TemplateWebHubLeftProps {
  templates: SavedWebTemplate[];
  loading?: boolean;
  selectedTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
  canEditCanvas?: boolean;
  canCreateProject?: boolean;
  onApplyTemplate?: (tpl: SavedWebTemplate) => void;
  onCreateProjectFromTemplate?: (tpl: SavedWebTemplate) => void;
  onOpenSaveTemplate?: () => void;
  onRefreshTemplates?: () => void;
}

export function TemplateWebHubLeft({
  templates,
  loading = false,
  selectedTemplateId,
  onSelectTemplate,
  canEditCanvas = true,
  canCreateProject = true,
  onApplyTemplate,
  onCreateProjectFromTemplate,
  onOpenSaveTemplate,
  onRefreshTemplates,
}: TemplateWebHubLeftProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | WebTemplateCategory>('all');
  const [confirmApplyId, setConfirmApplyId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== 'all' && tpl.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${tpl.name} ${tpl.description || ''} ${WEB_TEMPLATE_CATEGORY_LABELS[tpl.category] || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [templates, search, categoryFilter]);

  return (
    <section className="order-hub-admin-panel flex flex-col lg:flex-1 min-h-0 overflow-hidden">
      {/* Header Profil Usaha Style — Ringkas di atas kanvas */}
      <div className="px-1 pt-0.5 pb-3 shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4" />
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                Template Web Kamu
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#C5DCDC] text-[10.5px] font-bold text-[#1F9D97] tabular-nums shrink-0">
                {templates.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onRefreshTemplates && (
              <IconTooltipButton
                label="Segarin daftar template"
                tooltipAlign="right"
                onClick={onRefreshTemplates}
                disabled={loading}
                className="w-8 h-8 rounded-full border border-[#C5DCDC] bg-white hover:border-[#1F9D97] text-[#1F1D48] hover:text-[#1F9D97] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </IconTooltipButton>
            )}
            {onOpenSaveTemplate && (
              <button
                type="button"
                onClick={onOpenSaveTemplate}
                className="inline-flex items-center gap-1 h-8 px-3.5 order-hub-btn-teal text-[12px] font-semibold cursor-pointer shadow-[0_2px_4px_-1px_rgba(31,29,72,0.10)] active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Desain</span>
              </button>
            )}
          </div>
        </div>

        {/* Search + Category Filter Card */}
        <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-2.5 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-[#1F9D97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kategori template..."
              className="w-full h-9 pl-8.5 pr-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] text-[#1F1D48] placeholder:text-slate-400 outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | WebTemplateCategory)}
            aria-label="Filter kategori template"
            className="h-9 px-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] font-semibold text-[#1F1D48] outline-none cursor-pointer"
          >
            <option value="all">Semua Kategori</option>
            {WEB_TEMPLATE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scrollable Floating Template Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3">
        {loading && templates.length === 0 ? (
          <div className="rounded-2xl border border-[#C5DCDC] bg-white p-8 text-center space-y-2">
            <RefreshCw className="w-5 h-5 text-[#1F9D97] animate-spin mx-auto" />
            <div className="text-[12px] font-semibold text-[#1F1D48]">
              Lagi ambil daftar template...
            </div>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C5DCDC] bg-white p-7 text-center space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center mx-auto">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div className="text-[13px] font-bold text-[#1F1D48]">
              {templates.length === 0
                ? 'Belum ada template tersimpan nih'
                : 'Template yang dicari nggak ketemu'}
            </div>
            <p className="text-[11px] text-slate-500 max-w-xs mx-auto leading-relaxed">
              {templates.length === 0
                ? 'Template yang kamu simpan di menu Tema → Template Web bakal langsung muncul di sini lengkap sama pratinjaunya.'
                : 'Coba ganti kata kunci atau pilih kategori lain ya.'}
            </p>
            {templates.length === 0 && onOpenSaveTemplate && (
              <button
                type="button"
                onClick={onOpenSaveTemplate}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 order-hub-btn-teal text-[11.5px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Desain Sekarang</span>
              </button>
            )}
          </div>
        ) : (
          filteredTemplates.map((tpl) => {
            const isSelected = tpl.id === selectedTemplateId;
            const stats = computeWebTemplateStats(tpl.snapshot);
            const isConfirming = confirmApplyId === tpl.id;
            const categoryLabel = WEB_TEMPLATE_CATEGORY_LABELS[tpl.category] || 'Bisnis';

            return (
              <div
                key={tpl.id}
                onClick={() => onSelectTemplate(tpl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTemplate(tpl.id);
                  }
                }}
                className={`rounded-2xl border transition-all overflow-hidden cursor-pointer outline-none bg-white ${
                  isSelected
                    ? 'border-[#1F9D97] ring-2 ring-[#1F9D97]/15 shadow-[0_3px_6px_-2px_rgba(31,157,151,0.14)]'
                    : 'border-[#C5DCDC] hover:border-[#1F9D97]/60 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]'
                }`}
              >
                <div className="p-3.5 flex items-start gap-3">
                  {/* Visual Preview Swatch */}
                  <div
                    className="w-14 h-16 rounded-xl border border-[#C5DCDC] overflow-hidden shrink-0 flex flex-col justify-between relative shadow-2xs"
                    style={{ backgroundColor: stats.paletteColors[0] || '#F8FAFC' }}
                  >
                    <div
                      className="h-4 w-full"
                      style={{ backgroundColor: stats.paletteColors[2] || '#1F9D97' }}
                    />
                    <div className="p-1.5 space-y-1 flex-1 flex flex-col justify-center">
                      <div
                        className="h-1.5 rounded-full w-4/5 opacity-80"
                        style={{ backgroundColor: stats.paletteColors[3] || '#1F1D48' }}
                      />
                      <div
                        className="h-1.5 rounded-full w-3/5 opacity-40"
                        style={{ backgroundColor: stats.paletteColors[3] || '#1F1D48' }}
                      />
                    </div>
                    <div className="flex h-2 w-full">
                      {stats.paletteColors.map((hex, i) => (
                        <span
                          key={`${tpl.id}-sw-${i}`}
                          className="flex-1 h-full"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                          {tpl.name}
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[#1F9D97] text-[9.5px] font-bold shrink-0">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Pratinjau</span>
                          </span>
                        )}
                      </div>
                      <span
                        title={tpl.visibility === 'private' ? 'Pribadi' : 'Bersama'}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 shrink-0"
                      >
                        {tpl.visibility === 'private' ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Globe className="w-3 h-3 text-[#1F9D97]" />
                        )}
                        <span>{tpl.visibility === 'private' ? 'Pribadi' : 'Bersama'}</span>
                      </span>
                    </div>

                    {tpl.description?.trim() && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                        {tpl.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-medium text-slate-500 tabular-nums">
                      <span className="font-semibold text-[#1F1D48]">{categoryLabel}</span>
                      <span aria-hidden="true" className="text-[#C5DCDC]">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-[#1F9D97]" />
                        {stats.totalBlockCount} blok
                      </span>
                      {stats.subPageCount > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#C5DCDC]">·</span>
                          <span>+{stats.subPageCount} sub-halaman</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="px-3.5 py-2.5 bg-[#F4FAFA] border-t border-[#D5E6E6] flex flex-wrap items-center justify-between gap-2"
                >
                  {isConfirming ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#B58105]">
                        Ganti tampilan tokomu pakai template ini?
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmApplyId(null)}
                          className="h-7 px-3 rounded-full border border-[#C5DCDC] bg-white text-[11px] font-semibold text-[#1F1D48] hover:border-[#1F9D97] cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyTemplate?.(tpl);
                            setConfirmApplyId(null);
                          }}
                          className="inline-flex items-center gap-1 h-7 px-3 order-hub-btn-teal text-[11px] font-semibold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Ya, Pakai</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span data-hub-guide="true" className="text-[10.5px] text-slate-500">
                        Klik kartu buat intip tampilannya di kanan
                      </span>
                      <div className="flex items-center gap-1.5 ml-auto shrink-0">
                        {canCreateProject && onCreateProjectFromTemplate && (
                          <button
                            type="button"
                            onClick={() => onCreateProjectFromTemplate(tpl)}
                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[#C5DCDC] bg-white hover:border-[#1F9D97] hover:text-[#1F9D97] text-[11px] font-semibold text-[#1F1D48] transition-colors cursor-pointer"
                          >
                            <CopyPlus className="w-3 h-3 text-[#1F9D97]" />
                            <span>Bikin Toko Baru</span>
                          </button>
                        )}
                        {canEditCanvas && onApplyTemplate && (
                          <button
                            type="button"
                            onClick={() => setConfirmApplyId(tpl.id)}
                            className="inline-flex items-center gap-1 h-7 px-3 order-hub-btn-teal text-[11px] font-semibold cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Pakai</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

interface TemplateWebHubPreviewProps {
  template: SavedWebTemplate | null;
  canEditCanvas?: boolean;
  onApplyTemplate?: (tpl: SavedWebTemplate) => void;
}

export function TemplateWebHubPreview({
  template,
  canEditCanvas = true,
  onApplyTemplate,
}: TemplateWebHubPreviewProps) {
  const [confirmApply, setConfirmApply] = useState(false);

  const previewProject = useMemo<BuilderProject | null>(() => {
    if (!template) return null;
    return instantiateWebTemplateSnapshot(template.snapshot, {
      mode: 'new_project',
      nextTitle: template.name || 'Template Web',
    });
  }, [template]);

  if (!template || !previewProject) {
    return (
      <div className="flex-1 min-h-0 flex flex-col bg-white">
        <div className="px-4 py-3 border-b border-[#D5E6E6] shrink-0 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
            <LayoutTemplate className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-bold text-[#1F1D48]">Pratinjau Template</h3>
            <p data-hub-guide="true" className="text-[11px] text-slate-500 mt-0.5">
              Pilih template di kiri buat intip tampilan aslinya.
            </p>
          </div>
        </div>
        <div className="flex-1 min-h-0 bg-[#EFF6F6]/60 p-4 flex items-center justify-center">
          <div className="rounded-2xl border border-dashed border-[#C5DCDC] bg-white px-5 py-8 text-center max-w-[280px] space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center mx-auto">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div className="text-[12.5px] font-bold text-[#1F1D48]">Belum ada template yang dipilih</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Simpan desainmu lewat Tema → Template Web, lalu klik di sebelah kiri buat langsung lihat pratinjaunya.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const stats = computeWebTemplateStats(template.snapshot);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className="px-4 py-3 border-b border-[#D5E6E6] bg-white shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[13.5px] font-bold text-[#1F1D48] truncate">{template.name}</h3>
            <span className="px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[10px] font-bold text-[#1F9D97] shrink-0">
              Live
            </span>
          </div>
          <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
            {WEB_TEMPLATE_CATEGORY_LABELS[template.category] || 'Template'} · {stats.totalBlockCount}{' '}
            blok
            {stats.subPageCount > 0 ? ` · ${stats.subPageCount} sub-halaman` : ''}
          </p>
        </div>

        {canEditCanvas && onApplyTemplate && (
          <div className="shrink-0 flex items-center gap-1.5">
            {confirmApply ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmApply(false)}
                  className="h-7 px-2.5 rounded-full border border-[#C5DCDC] bg-[#EFF6F6] text-[10.5px] font-semibold text-[#1F1D48] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(template);
                    setConfirmApply(false);
                  }}
                  className="inline-flex items-center gap-1 h-7 px-3 order-hub-btn-teal text-[10.5px] font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Terapkan</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmApply(true)}
                className="inline-flex items-center gap-1 h-8 px-3.5 order-hub-btn-teal text-[11px] font-semibold cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Pakai</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 bg-[#EFF6F6]/65 p-3 flex flex-col items-center justify-center overflow-hidden">
        <div className="order-hub-preview-isolation w-full max-w-[380px] h-full rounded-2xl border border-[#C5DCDC] bg-white shadow-sm overflow-hidden flex flex-col relative">
          <PageRuntimeRenderer
            key={`tpl-preview-${template.id}-${template.updatedAt}`}
            projectId={`tpl_preview_${template.id}`}
            project={previewProject}
            mode="item_preview"
            viewportWidth={370}
          />
        </div>
      </div>
    </div>
  );
}
