import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AiProviderType,
  DesignPinterestReference,
  UserDesignAiKeyRecord,
} from '../../types/ecosystem';
import {
  checkRemoveBackgroundMode,
  createDesignAiKey,
  deleteDesignAiKey,
  deleteProjectPinterestRef,
  executeDesignAiAction,
  fetchCuratedPinterestEmbeds,
  fetchDesignAiKeys,
  fetchPinterestSearchLink,
  fetchProjectPinterestRefs,
  resolvePinterestShortUrl,
  saveProjectPinterestRef,
  testDesignAiKey,
  updateDesignAiKey,
  type CuratedPinterestItem,
  type DesignAiActionType,
  type EffectiveDesignPackage,
} from '../../utils/ecosystemClient';
import { removeBackgroundLocalAlpha } from './designAssistantEngine';
import { PinterestEmbedCard, parseOfficialPinterestEmbed } from './PinterestEmbedCard';

// ============================================================
// 1. PINTEREST EXPLORE MODAL (Embed Resmi, Tanpa Scraping — Section 11 & 18.7)
// ============================================================

const PINTEREST_CATEGORIES = ['Poster', 'Produk', 'Minimalis', 'Warna', 'Layout', 'Konten Edukasi'];
const SAMPLE_OFFICIAL_PINTEREST_URL = 'https://www.pinterest.com/pinterest/';

export const PinterestExploreModal: React.FC<{
  projectId: string;
  onClose: () => void;
  onAskAssistantTip: (tip: string) => void;
  onUploadImageToCanvas?: (file: File) => void;
}> = ({ projectId, onClose, onAskAssistantTip, onUploadImageToCanvas }) => {
  const [activeTab, setActiveTab] = useState<'explore' | 'curated' | 'saved'>('explore');
  const [query, setQuery] = useState('poster promosi produk minimalis');
  const [category, setCategory] = useState('Poster');
  const [curatedFilter, setCuratedFilter] = useState('Semua');
  const [searchUrl, setSearchUrl] = useState('');
  const [complianceNotice, setComplianceNotice] = useState('');
  const [refs, setRefs] = useState<DesignPinterestReference[]>([]);
  const [curatedItems, setCuratedItems] = useState<CuratedPinterestItem[]>([]);
  const [loadingCurated, setLoadingCurated] = useState(true);
  const [refTitle, setRefTitle] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [resolvingPinIt, setResolvingPinIt] = useState(false);
  const [refNotes, setRefNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedViewMode, setSavedViewMode] = useState<'embed' | 'list'>('embed');
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const loadRefs = async () => {
    try {
      const res = await fetchProjectPinterestRefs(projectId);
      setRefs(res.references);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    void loadRefs();
  }, [projectId]);

  useEffect(() => {
    let active = true;
    setLoadingCurated(true);
    void fetchCuratedPinterestEmbeds()
      .then((res) => {
        if (!active) return;
        setCuratedItems(res.items || []);
      })
      .catch(() => {
        if (!active) return;
        setCuratedItems([]);
      })
      .finally(() => {
        if (active) setLoadingCurated(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchPinterestSearchLink(query || category, category)
      .then((res) => {
        if (!active) return;
        setSearchUrl(res.officialSearchUrl);
        setComplianceNotice(res.embedNotice);
      })
      .catch(() => {
        if (!active) return;
        const encoded = encodeURIComponent(`${query || category} ${category}`);
        setSearchUrl(`https://www.pinterest.com/search/pins/?q=${encoded}`);
      });
    return () => {
      active = false;
    };
  }, [query, category]);

  // Automatically expand short pin.it links via SSRF-safe server redirect resolver
  useEffect(() => {
    const trimmed = refUrl.trim();
    const localParsed = parseOfficialPinterestEmbed(trimmed);
    if (!trimmed || !localParsed || localParsed.kind !== 'link') {
      setResolvedUrl(null);
      setResolvingPinIt(false);
      return;
    }

    let cancelled = false;
    setResolvingPinIt(true);
    const timer = window.setTimeout(() => {
      void resolvePinterestShortUrl(trimmed)
        .then((res) => {
          if (cancelled) return;
          if (res.resolvedUrl && res.resolvedUrl !== trimmed) {
            setResolvedUrl(res.resolvedUrl);
          } else {
            setResolvedUrl(null);
          }
        })
        .catch(() => {
          if (!cancelled) setResolvedUrl(null);
        })
        .finally(() => {
          if (!cancelled) setResolvingPinIt(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [refUrl]);

  const effectivePreviewUrl = resolvedUrl || refUrl.trim();
  const parsedDraftEmbed = useMemo(
    () => parseOfficialPinterestEmbed(effectivePreviewUrl),
    [effectivePreviewUrl]
  );

  const filteredCurated = useMemo(() => {
    if (curatedFilter === 'Semua') return curatedItems;
    return curatedItems.filter(
      (item) => item.category.toLowerCase() === curatedFilter.toLowerCase()
    );
  }, [curatedItems, curatedFilter]);

  const handleSaveRef = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveProjectPinterestRef(projectId, {
        title: refTitle.trim() || `Referensi ${category}`,
        url: effectivePreviewUrl,
        category,
        notes: refNotes.trim(),
      });
      setRefTitle('');
      setRefUrl('');
      setResolvedUrl(null);
      setRefNotes('');
      setStatusMsg('Tautan referensi resmi Pinterest tersimpan ke proyek.');
      await loadRefs();
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Pastikan URL berasal dari pinterest.com atau pin.it.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickSaveCurated = async (item: CuratedPinterestItem) => {
    setStatusMsg(null);
    try {
      await saveProjectPinterestRef(projectId, {
        title: item.title,
        url: item.url,
        category: item.category,
        notes: item.notes || '',
      });
      setStatusMsg(`"${item.title}" disimpan ke referensi proyek.`);
      await loadRefs();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal menyimpan referensi.');
    }
  };

  const handleDeleteRef = async (refId: string) => {
    try {
      await deleteProjectPinterestRef(projectId, refId);
      await loadRefs();
    } catch {
      setStatusMsg('Gagal menghapus referensi.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Pinterest Explore</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tampilkan desain Pin &amp; Board resmi Pinterest langsung di dalam aplikasi tanpa scraping.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-0 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'explore'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Cari &amp; Pratinjau Embed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('curated')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'curated'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Galeri Kurasi ({curatedItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'saved'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Referensi Proyek ({refs.length})
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {statusMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 font-medium flex items-center justify-between gap-2">
              <span>{statusMsg}</span>
              <button
                type="button"
                onClick={() => setStatusMsg(null)}
                className="text-teal-700 hover:text-teal-900 cursor-pointer"
                aria-label="Tutup pesan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: SEARCH + LIVE VISUAL EMBED PREVIEW */}
          {activeTab === 'explore' && (
            <div className="space-y-5">
              {/* Official Pinterest Search Launcher */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari inspirasi desain di Pinterest..."
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-xs"
                    />
                  </div>
                  {searchUrl && (
                    <a
                      href={searchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <span>Buka Pencarian Pinterest</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PINTEREST_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                        category === cat
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {complianceNotice && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">{complianceNotice}</p>
                )}
              </div>

              {/* Paste Pin or Board URL -> Instant Visual Embed Preview */}
              <form
                onSubmit={handleSaveRef}
                className="rounded-xl border border-slate-200 p-4 space-y-3.5 bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      Tampilkan &amp; Simpan Pin / Board Resmi Pinterest
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tempel tautan Pin (<span className="font-mono">pinterest.com/pin/...</span>) atau
                      Board (<span className="font-mono">pinterest.com/user/board/</span>) untuk
                      melihat pratinjau desain langsung di bawah ini.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRefUrl(SAMPLE_OFFICIAL_PINTEREST_URL);
                      if (!refTitle.trim()) {
                        setRefTitle('Galeri Resmi Pinterest');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Coba Embed Resmi Pinterest</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="url"
                    value={refUrl}
                    onChange={(e) => setRefUrl(e.target.value)}
                    placeholder="https://pin.it/... atau https://www.pinterest.com/pin/..."
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    required
                  />
                  <input
                    type="text"
                    value={refTitle}
                    onChange={(e) => setRefTitle(e.target.value)}
                    placeholder="Judul referensi (misal: Poster Kopi Hangat)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    required
                  />
                </div>

                <input
                  type="text"
                  value={refNotes}
                  onChange={(e) => setRefNotes(e.target.value)}
                  placeholder="Catatan warna, tipografi, atau komposisi yang disukai (opsional)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />

                {/* Live Official Visual Embed Preview */}
                {refUrl.trim() && (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                      <span>Pratinjau Visual Langsung (Embed Resmi Pinterest)</span>
                      {resolvingPinIt ? (
                        <span className="text-slate-500">Mengurai tautan singkat pin.it…</span>
                      ) : parsedDraftEmbed ? (
                        <span className="text-teal-700">
                          {parsedDraftEmbed.kind === 'pin'
                            ? `Mode Embed Pin (${parsedDraftEmbed.pinId})`
                            : parsedDraftEmbed.kind === 'board'
                            ? 'Mode Embed Board'
                            : parsedDraftEmbed.kind === 'user'
                            ? 'Mode Embed Profil'
                            : 'Mode Tautan Resmi'}
                        </span>
                      ) : null}
                    </div>
                    {resolvingPinIt ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-[11px] text-slate-500">
                        Menghubungkan tautan pin.it ke ID Pin resmi Pinterest…
                      </div>
                    ) : (
                      <PinterestEmbedCard
                        url={effectivePreviewUrl}
                        title={refTitle || `Referensi ${category}`}
                        boardHeight={300}
                      />
                    )}
                  </div>
                )}

                {onUploadImageToCanvas && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">Ingin masukkan gambar ke kanvas?</strong>{' '}
                      Sesuai aturan resmi Pinterest, gambar tidak disalin/di-scrape otomatis. Jika
                      Anda sudah memiliki file gambar yang berizin pakai, unggah langsung ke kanvas
                      di sini.
                    </div>
                    <input
                      ref={uploadInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onUploadImageToCanvas(file);
                        }
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Gambar ke Kanvas</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {parsedDraftEmbed ? (
                    <button
                      type="button"
                      onClick={() => {
                        onAskAssistantTip(
                          `Terapkan arah visual dari referensi "${refTitle || parsedDraftEmbed.label}" (${category}): gunakan 1 judul tegas di sepertiga atas, 1 foto produk utama di tengah, dan kontras teks tinggi.`
                        );
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      <span>Minta Saran Asisten</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Pratinjau visual muncul otomatis setelah tautan ditempel.
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan ke Referensi Proyek'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: CURATED OFFICIAL PINTEREST GALLERY */}
          {activeTab === 'curated' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {['Semua', ...PINTEREST_CATEGORIES].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCuratedFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                        curatedFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {loadingCurated ? (
                <div className="rounded-xl border border-slate-200 p-8 text-center text-slate-500">
                  Memuat galeri kurasi Pinterest…
                </div>
              ) : filteredCurated.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 space-y-4 text-center">
                  <div className="space-y-1">
                    <div className="font-bold text-slate-900">
                      Belum ada Board atau Pin kurasi untuk kategori ini
                    </div>
                    <p className="text-slate-500 max-w-md mx-auto leading-relaxed">
                      Super Admin dapat menambahkan daftar tautan Board atau Pin resmi Pinterest
                      (misalnya board moodboard brand Anda) di menu{' '}
                      <strong className="text-slate-700">Control Center → Settings</strong> agar
                      langsung tampil visual di sini.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRefUrl(SAMPLE_OFFICIAL_PINTEREST_URL);
                        setRefTitle('Galeri Resmi Pinterest');
                        setActiveTab('explore');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                    >
                      Coba Pratinjau Embed Sekarang
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCurated.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{item.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {item.category}
                              {item.notes ? ` · ${item.notes}` : ''}
                            </div>
                          </div>
                        </div>
                        <PinterestEmbedCard url={item.url} title={item.title} compact />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            onAskAssistantTip(
                              `Berdasarkan inspirasi "${item.title}" (${item.category}): terapkan hierarki judul utama yang bersih, fokus objek produk dominan, dan ruang kosong seimbang di tepi kanvas.`
                            );
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          Saran Asisten
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickSaveCurated(item)}
                          className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                        >
                          Simpan ke Proyek
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SAVED PROJECT REFERENCES (Visual Embed Grid + List Toggle) */}
          {activeTab === 'saved' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-slate-900">
                  Referensi Tersimpan di Proyek ({refs.length})
                </div>
                {refs.length > 0 && (
                  <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setSavedViewMode('embed')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        savedViewMode === 'embed'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Embed Visual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedViewMode('list')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        savedViewMode === 'list'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <List className="w-3 h-3" />
                      <span>Daftar Ringkas</span>
                    </button>
                  </div>
                )}
              </div>

              {refs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500 space-y-2">
                  <div>Belum ada tautan Pinterest tersimpan di proyek ini.</div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Tambah Pin atau Board Pertama
                  </button>
                </div>
              ) : savedViewMode === 'embed' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {refs.map((ref) => (
                    <div
                      key={ref.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{ref.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {ref.category || 'Referensi'}
                              {ref.notes ? ` · ${ref.notes}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRef(ref.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            title="Hapus referensi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <PinterestEmbedCard url={ref.url} title={ref.title} compact />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-700 hover:underline font-semibold text-[11px]"
                        >
                          <span>Buka Tautan Asli</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onAskAssistantTip(
                              `Berdasarkan referensi "${ref.title}" (${ref.category || 'Desain'}): gunakan hierarki 1 judul kuat, 1 fokus foto produk utama, dan ruang bernapas minimal 20% di tepi kanvas.`
                            );
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          Saran Asisten
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {refs.map((ref) => (
                    <div key={ref.id} className="p-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">{ref.title}</div>
                        <div className="text-slate-500 mt-0.5">
                          {ref.category || 'Referensi'} {ref.notes ? `· ${ref.notes}` : ''}
                        </div>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-700 hover:underline font-mono text-[11px] mt-1 break-all"
                        >
                          <span>{ref.url}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onAskAssistantTip(
                              `Berdasarkan referensi "${ref.title}" (${ref.category || 'Desain'}): gunakan hierarki 1 judul kuat, 1 fokus foto produk utama, dan ruang bernapas minimal 20% di tepi kanvas.`
                            );
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          Saran Asisten
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRef(ref.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Hapus referensi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 2. REMOVE BACKGROUND MODAL (Hybrid Local + Cloud, True Alpha — Section 12)
// ============================================================

export const RemoveBackgroundModal: React.FC<{
  sourceUrl: string;
  onApply: (alphaPngDataUrl: string) => void;
  onClose: () => void;
}> = ({ sourceUrl, onApply, onClose }) => {
  const [mode, setMode] = useState<'local' | 'cloud'>('local');
  const [tolerance, setTolerance] = useState(40);
  const [feather, setFeather] = useState(14);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const runProcess = async (tol = tolerance, feath = feather) => {
    setProcessing(true);
    setNotice(null);
    try {
      if (mode === 'cloud') {
        const res = await checkRemoveBackgroundMode('cloud').catch((err) => {
          setNotice(
            err instanceof Error
              ? `${err.message} Diproses otomatis dengan mode Local Alpha Transparansi.`
              : 'Mode Cloud membutuhkan paket IDEA Plus Setting API; diproses dengan mode Local Alpha Transparansi.'
          );
          return null;
        });
        if (res?.message) {
          setNotice(res.message);
        }
      }
      const pngDataUrl = await removeBackgroundLocalAlpha(sourceUrl, tol, feath);
      setPreviewUrl(pngDataUrl);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memproses hapus latar.');
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    void runProcess(tolerance, feather);
  }, [sourceUrl, mode]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Hapus Latar Belakang</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Menghasilkan PNG alpha transparency asli (pola kotak hanya pratinjau UI).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('local')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  mode === 'local' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Local (Cepat & Offline)
              </button>
              <button
                type="button"
                onClick={() => setMode('cloud')}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                  mode === 'cloud' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Hybrid Cloud
              </button>
            </div>
            <button
              type="button"
              onClick={() => void runProcess(tolerance, feather)}
              disabled={processing}
              className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {processing ? 'Memproses...' : 'Perbarui Preview'}
            </button>
          </div>

          {/* Preview Stage (checkerboard is CSS-only, NEVER part of exported PNG) */}
          <div
            className="h-64 rounded-xl border border-slate-200 flex items-center justify-center p-4 overflow-hidden"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #E2E8F0 25%, transparent 25%), linear-gradient(-45deg, #E2E8F0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E2E8F0 75%), linear-gradient(-45deg, transparent 75%, #E2E8F0 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              backgroundColor: '#F8FAFC',
            }}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Pratinjau hapus latar"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-slate-500">Memproses transparansi alpha...</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>Toleransi Warna Latar</span>
                <span className="font-mono tabular-nums">{tolerance}</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                onMouseUp={() => void runProcess(tolerance, feather)}
                onTouchEnd={() => void runProcess(tolerance, feather)}
                className="w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>Haluskan Tepi (Feather)</span>
                <span className="font-mono tabular-nums">{feather}</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                onMouseUp={() => void runProcess(tolerance, feather)}
                onTouchEnd={() => void runProcess(tolerance, feather)}
                className="w-full"
              />
            </label>
          </div>

          {notice && <p className="text-amber-700 text-[11px]">{notice}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!previewUrl || processing}
              onClick={() => previewUrl && onApply(previewUrl)}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              Terapkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 3. BYO AI & API SETTINGS + EXECUTION MODAL (Section 13 & 14)
// ============================================================

export const DesignAiSettingsModal: React.FC<{
  effectivePackage: EffectiveDesignPackage | null;
  projectId?: string;
  onInsertAiText: (text: string) => void;
  onInsertAiImage: (dataUrl: string) => void;
  onClose: () => void;
}> = ({ effectivePackage, projectId, onInsertAiText, onInsertAiImage, onClose }) => {
  const [keys, setKeys] = useState<UserDesignAiKeyRecord[]>([]);
  const [allowed, setAllowed] = useState(Boolean(effectivePackage?.features.byoApiEnabled));
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  // New key form
  const [providerType, setProviderType] = useState<AiProviderType>('gemini');
  const [label, setLabel] = useState('Kunci Gemini Pribadi');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  // Execute AI creative action
  const [selectedKeyId, setSelectedKeyId] = useState('');
  const [action, setAction] = useState<DesignAiActionType>('assistant_copy');
  const [prompt, setPrompt] = useState('');
  const [runningAi, setRunningAi] = useState(false);
  const [aiResult, setAiResult] = useState<{ text?: string; image?: string } | null>(null);

  const loadKeys = async () => {
    setLoading(true);
    try {
      const res = await fetchDesignAiKeys();
      setKeys(res.keys);
      setAllowed(res.byoApiEnabled);
      const activeKey = res.keys.find((k) => k.enabled);
      if (activeKey) setSelectedKeyId(activeKey.id);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal memuat pengaturan AI API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadKeys();
  }, []);

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await createDesignAiKey({
        providerType,
        label,
        model,
        apiKey: apiKey.trim(),
      });
      setApiKey('');
      setMsg('API key disimpan terenkripsi di server. Jalankan Test Koneksi untuk mengaktifkan.');
      await loadKeys();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal menyimpan API key.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (keyId: string) => {
    setTestingId(keyId);
    setMsg(null);
    try {
      const res = await testDesignAiKey(keyId);
      setMsg(res.message || 'Koneksi valid dan provider diaktifkan.');
      await loadKeys();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Test koneksi gagal.');
    } finally {
      setTestingId(null);
    }
  };

  const handleToggle = async (k: UserDesignAiKeyRecord) => {
    try {
      await updateDesignAiKey(k.id, { enabled: !k.enabled });
      await loadKeys();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal mengubah status key.');
    }
  };

  const handleDelete = async (keyId: string) => {
    try {
      await deleteDesignAiKey(keyId);
      setMsg('API key dihapus dari server.');
      await loadKeys();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal menghapus key.');
    }
  };

  const handleRunAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKeyId || !prompt.trim()) return;
    setRunningAi(true);
    setMsg(null);
    setAiResult(null);
    try {
      const res = await executeDesignAiAction({
        keyId: selectedKeyId,
        action,
        prompt: prompt.trim(),
        context: projectId ? { projectId } : undefined,
      });
      setAiResult({
        text: res.textOutput || res.text || res.output || res.message,
        image: res.imageDataUrl,
      });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal menjalankan asisten AI.');
    } finally {
      setRunningAi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">AI & API Milik Pengguna</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              API key dienkripsi di server dan tidak pernah disimpan di localStorage browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {!loading && !allowed ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2 text-center">
              <Lock className="w-6 h-6 text-slate-500 mx-auto" />
              <div className="text-sm font-bold text-slate-900">
                Khusus Paket IDEA Plus Setting API (Rp477.000 / 3 bulan)
              </div>
              <p className="text-slate-600 leading-relaxed max-w-md mx-auto">
                Paket aktif Anda saat ini ({effectivePackage?.name || 'IDEA Basic'}) tetap memiliki
                akses penuh ke editor manual Fabric.js. Upgrade ke{' '}
                <strong>IDEA Plus Setting API</strong> melalui Control Center untuk menghubungkan AI
                API pribadi Anda.
              </p>
            </div>
          ) : (
            <>
              {msg && (
                <div className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-teal-800 font-medium">
                  {msg}
                </div>
              )}

              {/* Add key form */}
              <form onSubmit={handleSaveKey} className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="font-bold text-slate-900">Hubungkan AI API Baru</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={providerType}
                    onChange={(e) => setProviderType(e.target.value as AiProviderType)}
                    className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="gemini">Google Gemini</option>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="openrouter">OpenRouter</option>
                  </select>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Label kunci"
                    className="rounded-lg border border-slate-300 px-3 py-2"
                    required
                  />
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Model (cth: gemini-2.5-flash)"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Tempel API key Anda (tersimpan terenkripsi di server)"
                      className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 font-mono"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Key'}
                  </button>
                </div>
              </form>

              {/* Saved Keys */}
              <div className="space-y-2">
                <div className="font-bold text-slate-900">Daftar API Key Tersimpan ({keys.length})</div>
                {keys.length === 0 ? (
                  <div className="text-slate-500">Belum ada API key terdaftar.</div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {keys.map((k) => (
                      <div key={k.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">
                            {k.label} · {k.providerType}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                            {k.maskedApiKey} · {k.model} · {k.lastTestStatus}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={testingId === k.id}
                            onClick={() => void handleTest(k.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {testingId === k.id ? 'Menguji...' : 'Test Koneksi'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggle(k)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {k.enabled ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(k.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Hapus key"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Execute AI Action */}
              {keys.some((k) => k.enabled) && (
                <form onSubmit={handleRunAi} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    <span>Jalankan Bantuan AI Kreatif</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={selectedKeyId}
                      onChange={(e) => setSelectedKeyId(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
                    >
                      {keys
                        .filter((k) => k.enabled)
                        .map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.label} ({k.model})
                          </option>
                        ))}
                    </select>
                    <select
                      value={action}
                      onChange={(e) => setAction(e.target.value as DesignAiActionType)}
                      className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
                    >
                      <option value="assistant_copy">Bantu Tulis Headline / Copy</option>
                      <option value="generate_image">Generate Image</option>
                      <option value="generate_background">Generate Background</option>
                      <option value="edit_image">AI Image Editing</option>
                      <option value="enhance_image">Image Enhancement</option>
                      <option value="image_variations">Image Variations</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Tulis arahan kreatif untuk asisten AI..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    required
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={runningAi}
                      className="px-4 py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
                    >
                      {runningAi ? 'Memproses AI...' : 'Jalankan'}
                    </button>
                  </div>
                  {aiResult?.text && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
                      <p className="text-slate-800 whitespace-pre-wrap">{aiResult.text}</p>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertAiText(aiResult.text!);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                      >
                        Masukkan ke Kanvas
                      </button>
                    </div>
                  )}
                  {aiResult?.image && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
                      <img src={aiResult.image} alt="Hasil AI" className="max-h-48 rounded-lg mx-auto" />
                      <button
                        type="button"
                        onClick={() => {
                          onInsertAiImage(aiResult.image!);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                      >
                        Tambahkan Gambar ke Kanvas
                      </button>
                    </div>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
