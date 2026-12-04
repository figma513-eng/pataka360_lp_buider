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
    <section className="bg-white rounded-xl border border-[#DCE5EF] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#EEF3F8] shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[13px] font-bold text-[#17243D] truncate">
              Template Web Tersimpan
            </h2>
            <span className="px-1.5 py-0.5 rounded bg-[#F0F5FA] border border-[#DCE5EF] text-[10.5px] font-semibold text-[#5B708B] tabular-nums shrink-0">
              {templates.length} template
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onRefreshTemplates && (
              <button
                type="button"
                onClick={onRefreshTemplates}
                disabled={loading}
                title="Muat ulang daftar Template Web"
                className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[#5B708B] hover:text-[#17243D] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            {onOpenSaveTemplate && (
              <button
                type="button"
                onClick={onOpenSaveTemplate}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Simpan Kanvas</span>
              </button>
            )}
          </div>
        </div>

        {/* Search + Category Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kategori template..."
              className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00C98A]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | WebTemplateCategory)}
            aria-label="Filter kategori template"
            className="h-8 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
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

      {/* Scrollable Template List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-2.5">
        {loading && templates.length === 0 ? (
          <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] p-8 text-center space-y-2">
            <RefreshCw className="w-5 h-5 text-[#00A873] animate-spin mx-auto" />
            <div className="text-[12px] font-semibold text-[#51637D]">
              Memuat daftar Template Web...
            </div>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-7 text-center space-y-2">
            <LayoutTemplate className="w-6 h-6 text-[#8FA4BF] mx-auto" />
            <div className="text-[12.5px] font-bold text-[#17243D]">
              {templates.length === 0
                ? 'Belum ada Template Web tersimpan'
                : 'Template tidak ditemukan'}
            </div>
            <p className="text-[11px] text-[#64748B] max-w-xs mx-auto leading-relaxed">
              {templates.length === 0
                ? 'Template yang Anda simpan di menu Tema → Template Web akan otomatis tampil di sini lengkap dengan live preview.'
                : 'Coba ubah kata kunci pencarian atau pilih kategori lain.'}
            </p>
            {templates.length === 0 && onOpenSaveTemplate && (
              <button
                type="button"
                onClick={onOpenSaveTemplate}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11.5px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Kanvas Saat Ini</span>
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
                className={`rounded-xl border transition-all overflow-hidden cursor-pointer outline-none ${
                  isSelected
                    ? 'border-[#00C98A] ring-1 ring-[#00C98A]/30 bg-white shadow-xs'
                    : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                }`}
              >
                <div className="p-3 flex items-start gap-3">
                  {/* Visual Preview Swatch */}
                  <div
                    className="w-14 h-16 rounded-lg border border-[#DCE5EF] overflow-hidden shrink-0 flex flex-col justify-between relative"
                    style={{ backgroundColor: stats.paletteColors[0] || '#F8FAFC' }}
                  >
                    <div
                      className="h-4 w-full"
                      style={{ backgroundColor: stats.paletteColors[2] || '#00C98A' }}
                    />
                    <div className="p-1.5 space-y-1 flex-1 flex flex-col justify-center">
                      <div
                        className="h-1.5 rounded-full w-4/5 opacity-80"
                        style={{ backgroundColor: stats.paletteColors[3] || '#17243D' }}
                      />
                      <div
                        className="h-1.5 rounded-full w-3/5 opacity-40"
                        style={{ backgroundColor: stats.paletteColors[3] || '#17243D' }}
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
                        <span className="text-[12.5px] font-bold text-[#17243D] truncate">
                          {tpl.name}
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#059669] text-[9.5px] font-bold shrink-0">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Pratinjau</span>
                          </span>
                        )}
                      </div>
                      <span
                        title={tpl.visibility === 'private' ? 'Pribadi' : 'Bersama'}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-[#64748B] shrink-0"
                      >
                        {tpl.visibility === 'private' ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Globe className="w-3 h-3 text-[#00A873]" />
                        )}
                        <span>{tpl.visibility === 'private' ? 'Pribadi' : 'Bersama'}</span>
                      </span>
                    </div>

                    {tpl.description?.trim() && (
                      <p className="text-[11px] text-[#64748B] line-clamp-2 mt-0.5 leading-snug">
                        {tpl.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[#51637D]">
                      <span className="px-1.5 py-0.5 rounded bg-[#F0F5FA] border border-[#E2EBF4]">
                        {categoryLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F8FBFE] border border-[#E2EBF4] tabular-nums">
                        <Layers className="w-2.5 h-2.5 text-[#8FA4BF]" />
                        {stats.totalBlockCount} blok
                      </span>
                      {stats.subPageCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#F8FBFE] border border-[#E2EBF4] tabular-nums">
                          +{stats.subPageCount} sub-halaman
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="px-3 py-2 bg-[#F8FBFE] border-t border-[#EEF3F8] flex flex-wrap items-center justify-between gap-2"
                >
                  {isConfirming ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#B45309]">
                        Ganti isi kanvas usaha ini dengan template ini?
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmApplyId(null)}
                          className="h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyTemplate?.(tpl);
                            setConfirmApplyId(null);
                          }}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Ya, Terapkan</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="text-[10.5px] text-[#8FA4BF]">
                        Klik kartu untuk lihat live preview di kanan
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {canCreateProject && onCreateProjectFromTemplate && (
                          <button
                            type="button"
                            onClick={() => onCreateProjectFromTemplate(tpl)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
                          >
                            <CopyPlus className="w-3 h-3 text-[#51637D]" />
                            <span>Usaha Baru</span>
                          </button>
                        )}
                        {canEditCanvas && onApplyTemplate && (
                          <button
                            type="button"
                            onClick={() => setConfirmApplyId(tpl.id)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#17243D] hover:bg-[#0F172A] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Terapkan</span>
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
        <div className="px-4 py-3 border-b border-[#EEF3F8] shrink-0">
          <h3 className="text-[13px] font-bold text-[#17243D]">Live Preview Template</h3>
          <p className="text-[11px] text-[#5B708B] mt-0.5">
            Pilih template di kolom kiri untuk melihat tampilan aslinya.
          </p>
        </div>
        <div className="flex-1 min-h-0 bg-[#F8FBFE] p-4 flex items-center justify-center">
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-8 text-center max-w-[280px] space-y-1.5">
            <LayoutTemplate className="w-6 h-6 text-[#8FA4BF] mx-auto" />
            <div className="text-[12px] font-bold text-[#17243D]">Belum ada template dipilih</div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Simpan halaman melalui Tema → Template Web lalu klik dari daftar di kiri untuk pratinjau langsung.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const stats = computeWebTemplateStats(template.snapshot);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className="px-4 py-3 border-b border-[#EEF3F8] bg-white shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[13px] font-bold text-[#17243D] truncate">{template.name}</h3>
            <span className="text-[10.5px] font-semibold text-[#00A873] shrink-0">
              · Live Preview
            </span>
          </div>
          <p className="text-[11px] text-[#5B708B] truncate mt-0.5">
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
                  className="h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] text-[10.5px] font-semibold text-[#51637D] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(template);
                    setConfirmApply(false);
                  }}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[10.5px] font-bold cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Terapkan</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmApply(true)}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Pakai</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 bg-[#F8FBFE] p-3 flex flex-col items-center justify-center overflow-hidden">
        <div className="w-full max-w-[380px] h-full rounded-2xl border border-[#DCE5EF] bg-white shadow-xs overflow-hidden flex flex-col relative">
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
