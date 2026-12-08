import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Canvas as FabricCanvas,
  Circle as FabricCircle,
  FabricImage,
  FabricObject,
  Rect as FabricRect,
  Textbox as FabricTextbox,
} from 'fabric';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Layers,
  Lock,
  Redo2,
  RotateCw,
  Save,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DesignProjectRecord } from '../../types/ecosystem';
import {
  autosaveDesignProject,
  fetchDesignProjectDetail,
  restoreDesignProject,
  updateDesignProject,
  uploadDesignAsset,
  type DesignRevisionSummary,
  type EffectiveDesignPackage,
} from '../../utils/ecosystemClient';
import {
  listLocalDesignSnapshots,
  saveLocalDesignProject,
  saveLocalDesignSnapshot,
  type LocalDesignSnapshot,
} from '../../utils/designLocalStore';
import {
  adjustHexBrightness,
  convertImageFileToWebP,
  parseAssistantCommand,
  type ActionCardKind,
  type AssistantChatEntry,
} from './designAssistantEngine';
import {
  DesignAiSettingsModal,
  PinterestExploreModal,
  RemoveBackgroundModal,
} from './DesignUtilityModals';

interface LayerMeta {
  index: number;
  id: string;
  label: string;
  kind: 'text' | 'image' | 'shape';
  visible: boolean;
  locked: boolean;
  isActive: boolean;
}

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Outfit',
  'Bricolage Grotesque',
  'Playfair Display',
  'DM Sans',
  'Oswald',
  'Lora',
  'JetBrains Mono',
];

function getObjectKind(obj: FabricObject): 'text' | 'image' | 'shape' {
  const t = String(obj.type || '').toLowerCase();
  if (t.includes('text')) return 'text';
  if (t.includes('image')) return 'image';
  return 'shape';
}

function getObjectLabel(obj: FabricObject, idx: number): string {
  const custom = (obj as unknown as { ideaLabel?: string }).ideaLabel;
  if (custom) return custom;
  const kind = getObjectKind(obj);
  if (kind === 'text') {
    const txt = String((obj as FabricTextbox).text || '').trim().slice(0, 22);
    return txt || `Teks ${idx + 1}`;
  }
  if (kind === 'image') return `Gambar ${idx + 1}`;
  return `Bentuk ${idx + 1}`;
}

export const DesignWorkspaceView: React.FC<{
  project: DesignProjectRecord;
  effectivePackage: EffectiveDesignPackage | null;
  readOnly?: boolean;
  onBack: () => void;
  onProjectUpdated: (updated: DesignProjectRecord) => void;
}> = ({ project, effectivePackage, readOnly = false, onBack, onProjectUpdated }) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);

  // Undo / Redo history (JSON string snapshots)
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const suppressHistoryRef = useRef<boolean>(false);
  const clipboardRef = useRef<FabricObject | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef<number>(0);
  const handleImageFileSelectedRef = useRef<((file: File, replaceActive?: boolean) => Promise<void>) | null>(null);

  const initialBg =
    typeof project.fabricJson?.background === 'string' && project.fabricJson.background
      ? project.fabricJson.background
      : '#FFFFFF';

  const [title, setTitle] = useState(project.title);
  const [canvasBg, setCanvasBg] = useState(initialBg);
  const [viewportZoom, setViewportZoom] = useState(1);
  const [fitScale, setFitScale] = useState(0.5);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);

  const [layers, setLayers] = useState<LayerMeta[]>([]);
  const [selectedObj, setSelectedObj] = useState<FabricObject | null>(null);
  const [selectedKind, setSelectedKind] = useState<'text' | 'image' | 'shape' | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'konten' | 'desain'>('konten');
  const [rightPanelMode, setRightPanelMode] = useState<'inspector' | 'layers'>('inspector');
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [, setPropTick] = useState(0);

  // Assistant + Action Cards
  const assistantUnlocked = Boolean(effectivePackage?.features.conversationalAssistant);
  const [assistantExpanded, setAssistantExpanded] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<AssistantChatEntry[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: assistantUnlocked
        ? 'Halo kak! Kanvas siap dipakai. Ketik perintah seperti "Besarkan foto produk", "Geser gambar ke kanan", "Perbesar judul", "Ganti warna tulisan menjadi putih", atau "Cerahkan background".'
        : 'Halo kak! Kanvas siap diedit penuh lewat kontrol manual. Upgrade ke IDEA Plus Asisten untuk mengaktifkan perintah percakapan asisten penuh.',
      createdAt: Date.now(),
    },
  ]);
  const [activeCard, setActiveCard] = useState<ActionCardKind | null>(null);
  const [cardZoomPct, setCardZoomPct] = useState(100);
  const [cardBaseScale, setCardBaseScale] = useState<{ x: number; y: number } | null>(null);
  const [cardAngle, setCardAngle] = useState(0);
  const [cardCropPct, setCardCropPct] = useState(0);

  // Modals & Revisions
  const [pinterestOpen, setPinterestOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [removeBgSource, setRemoveBgSource] = useState<string | null>(null);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [cloudRevisions, setCloudRevisions] = useState<DesignRevisionSummary[]>([]);
  const [localSnapshots, setLocalSnapshots] = useState<LocalDesignSnapshot[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const syncLayersAndSelection = useCallback(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    const active = fc.getActiveObject() || null;
    setSelectedObj(active);
    setSelectedKind(active ? getObjectKind(active) : null);

    const objs = fc.getObjects();
    const list: LayerMeta[] = objs
      .map((obj, idx) => ({
        index: idx,
        id: `${idx}_${String(obj.type || 'obj')}`,
        label: getObjectLabel(obj, idx),
        kind: getObjectKind(obj),
        visible: obj.visible !== false,
        locked: Boolean(obj.lockMovementX && obj.lockMovementY),
        isActive: obj === active,
      }))
      .reverse();
    setLayers(list);
    setPropTick((t) => t + 1);
  }, []);

  const pushHistory = useCallback(() => {
    const fc = fabricRef.current;
    if (!fc || suppressHistoryRef.current) return;
    const snap = JSON.stringify(fc.toJSON());
    const list = historyRef.current.slice(0, historyIndexRef.current + 1);
    if (list[list.length - 1] === snap) return;
    list.push(snap);
    if (list.length > 40) list.shift();
    historyRef.current = list;
    historyIndexRef.current = list.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const performAutosave = useCallback(async () => {
    const fc = fabricRef.current;
    if (!fc || readOnly) return;
    const fabricJson = fc.toJSON() as unknown as Record<string, unknown>;
    fabricJson.background = canvasBg;
    let thumbnailDataUrl: string | undefined;
    try {
      thumbnailDataUrl = fc.toDataURL({
        format: 'jpeg',
        quality: 0.6,
        multiplier: Math.min(0.35, 320 / Math.max(project.dimensions.width, project.dimensions.height)),
      });
    } catch {
      thumbnailDataUrl = undefined;
    }

    setSaveStatus('saving');
    const updatedLocal: DesignProjectRecord = {
      ...project,
      title,
      fabricJson,
      thumbnailDataUrl: thumbnailDataUrl || project.thumbnailDataUrl,
      updatedAt: Date.now(),
    };
    await saveLocalDesignProject(updatedLocal);
    await saveLocalDesignSnapshot(project.id, fabricJson, thumbnailDataUrl);

    if (navigator.onLine) {
      try {
        const res = await autosaveDesignProject(project.id, {
          fabricJson,
          thumbnailDataUrl,
          assistantHistory: chatHistory.slice(-20).map((c) => ({
            id: c.id,
            role: c.role,
            text: c.text,
            createdAt: c.createdAt,
          })),
        });
        onProjectUpdated({
          ...updatedLocal,
          revision: res.revision,
          lastAutosavedAt: res.lastAutosavedAt,
        });
        setSaveStatus('saved');
        return;
      } catch {
        // Fallback to local saved state
      }
    }
    onProjectUpdated(updatedLocal);
    setSaveStatus('local');
  }, [project, title, canvasBg, chatHistory, readOnly, onProjectUpdated]);

  const scheduleAutosave = useCallback(() => {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      void performAutosave();
    }, 1400);
  }, [performAutosave]);

  // Compute responsive display scale for canvas
  useEffect(() => {
    const recalcScale = () => {
      const host = canvasHostRef.current;
      if (!host) return;
      const availW = Math.max(240, host.clientWidth - 32);
      const availH = Math.max(220, host.clientHeight - 32);
      const s = Math.min(availW / project.dimensions.width, availH / project.dimensions.height, 0.9);
      setFitScale(Math.max(0.18, Number(s.toFixed(3))));
    };
    recalcScale();
    window.addEventListener('resize', recalcScale);
    return () => window.removeEventListener('resize', recalcScale);
  }, [project.dimensions.width, project.dimensions.height, assistantExpanded]);

  // Initialize Fabric.js Canvas
  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;

    const fc = new FabricCanvas(el, {
      width: project.dimensions.width,
      height: project.dimensions.height,
      backgroundColor: initialBg,
      preserveObjectStacking: true,
      selection: !readOnly,
    });
    fabricRef.current = fc;

    const handleChange = () => {
      syncLayersAndSelection();
      pushHistory();
      scheduleAutosave();
    };

    fc.on('selection:created', syncLayersAndSelection);
    fc.on('selection:updated', syncLayersAndSelection);
    fc.on('selection:cleared', syncLayersAndSelection);
    fc.on('object:modified', handleChange);
    fc.on('object:added', () => {
      syncLayersAndSelection();
      pushHistory();
      scheduleAutosave();
    });
    fc.on('object:removed', () => {
      syncLayersAndSelection();
      pushHistory();
      scheduleAutosave();
    });

    const loadInitial = async () => {
      suppressHistoryRef.current = true;
      try {
        const objs = (project.fabricJson as { objects?: unknown[] } | undefined)?.objects;
        if (project.fabricJson && Array.isArray(objs) && objs.length > 0) {
          await fc.loadFromJSON(project.fabricJson);
          if (initialBg && !fc.backgroundColor) {
            fc.backgroundColor = initialBg;
          }
          fc.requestRenderAll();
        } else {
          // Friendly starter elements if brand-new blank canvas
          const heading = new FabricTextbox('Judul Desain Kamu', {
            left: Math.round(project.dimensions.width * 0.1),
            top: Math.round(project.dimensions.height * 0.16),
            width: Math.round(project.dimensions.width * 0.8),
            fontSize: Math.round(project.dimensions.width * 0.068),
            fontWeight: '700',
            fontFamily: 'Plus Jakarta Sans',
            fill: initialBg === '#0F172A' || initialBg === '#1E293B' ? '#FFFFFF' : '#0F172A',
            textAlign: 'center',
          });
          (heading as unknown as { ideaLabel?: string }).ideaLabel = 'Judul Utama';
          fc.add(heading);
          fc.setActiveObject(heading);
          fc.requestRenderAll();
        }
      } catch {
        fc.requestRenderAll();
      } finally {
        suppressHistoryRef.current = false;
        const bg = typeof fc.backgroundColor === 'string' ? fc.backgroundColor : '#FFFFFF';
        setCanvasBg(bg);
        syncLayersAndSelection();
        historyRef.current = [JSON.stringify(fc.toJSON())];
        historyIndexRef.current = 0;
        setCanUndo(false);
        setCanRedo(false);
      }
    };

    void loadInitial();

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
      void fc.dispose();
      fabricRef.current = null;
    };
  }, [project.id]);

  // Undo / Redo
  const applyHistoryAt = useCallback(
    async (nextIdx: number) => {
      const fc = fabricRef.current;
      const snap = historyRef.current[nextIdx];
      if (!fc || !snap) return;
      suppressHistoryRef.current = true;
      try {
        await fc.loadFromJSON(JSON.parse(snap));
        fc.requestRenderAll();
        historyIndexRef.current = nextIdx;
        setCanUndo(nextIdx > 0);
        setCanRedo(nextIdx < historyRef.current.length - 1);
        syncLayersAndSelection();
        scheduleAutosave();
      } finally {
        suppressHistoryRef.current = false;
      }
    },
    [syncLayersAndSelection, scheduleAutosave]
  );

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      void applyHistoryAt(historyIndexRef.current - 1);
    }
  }, [applyHistoryAt]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      void applyHistoryAt(historyIndexRef.current + 1);
    }
  }, [applyHistoryAt]);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const fc = fabricRef.current;
      if (!fc) return;
      const active = fc.getActiveObject();
      if (active && (active as unknown as { isEditing?: boolean }).isEditing) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && active) {
        e.preventDefault();
        void active.clone().then((cl) => {
          clipboardRef.current = cl;
          showToast('Elemen disalin.');
        });
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && active && !readOnly) {
        e.preventDefault();
        fc.remove(active);
        fc.discardActiveObject();
        fc.requestRenderAll();
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (readOnly) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || activeEl?.isContentEditable) {
        return;
      }
      const fc = fabricRef.current;
      if (!fc) return;
      const active = fc.getActiveObject();
      if (active && (active as unknown as { isEditing?: boolean }).isEditing) return;

      // 1. Check OS clipboard for pasted images (Copy Image / Screenshot -> Ctrl+V)
      const imageFiles: File[] = [];
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }
      }
      if (imageFiles.length === 0 && e.clipboardData?.files?.length) {
        for (let i = 0; i < e.clipboardData.files.length; i++) {
          const f = e.clipboardData.files[i];
          if (f && f.type.startsWith('image/')) imageFiles.push(f);
        }
      }

      if (imageFiles.length > 0 && handleImageFileSelectedRef.current) {
        e.preventDefault();
        const runner = handleImageFileSelectedRef.current;
        void (async () => {
          for (const imgFile of imageFiles) {
            await runner(imgFile, false);
          }
        })();
        return;
      }

      // 2. Fallback: paste internal Fabric.js element copied with Ctrl+C
      if (clipboardRef.current) {
        e.preventDefault();
        void clipboardRef.current.clone().then((cl) => {
          cl.set({ left: (cl.left || 80) + 28, top: (cl.top || 80) + 28 });
          fc.add(cl);
          fc.setActiveObject(cl);
          fc.requestRenderAll();
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [handleUndo, handleRedo, readOnly, showToast]);

  // Add elements
  const addTextLayer = useCallback((initialText = 'Teks Baru') => {
    const fc = fabricRef.current;
    if (!fc) return;
    const tb = new FabricTextbox(initialText, {
      left: Math.round(project.dimensions.width * 0.15),
      top: Math.round(project.dimensions.height * 0.42),
      width: Math.round(project.dimensions.width * 0.7),
      fontSize: Math.max(32, Math.round(project.dimensions.width * 0.052)),
      fontWeight: '700',
      fontFamily: 'Plus Jakarta Sans',
      fill: '#0F172A',
      textAlign: 'center',
    });
    (tb as unknown as { ideaLabel?: string }).ideaLabel = initialText.slice(0, 20);
    fc.add(tb);
    fc.setActiveObject(tb);
    fc.requestRenderAll();
  }, [project.dimensions.width, project.dimensions.height]);

  const addShapeLayer = useCallback((shapeType: 'rect' | 'circle' = 'rect') => {
    const fc = fabricRef.current;
    if (!fc) return;
    const size = Math.round(Math.min(project.dimensions.width, project.dimensions.height) * 0.28);
    const obj =
      shapeType === 'circle'
        ? new FabricCircle({
            left: Math.round((project.dimensions.width - size) / 2),
            top: Math.round((project.dimensions.height - size) / 2),
            radius: Math.round(size / 2),
            fill: '#0D9488',
          })
        : new FabricRect({
            left: Math.round((project.dimensions.width - size) / 2),
            top: Math.round((project.dimensions.height - size) / 2),
            width: size,
            height: Math.round(size * 0.62),
            rx: 24,
            ry: 24,
            fill: '#0D9488',
          });
    (obj as unknown as { ideaLabel?: string }).ideaLabel =
      shapeType === 'circle' ? 'Lingkaran' : 'Kartu Bentuk';
    fc.add(obj);
    fc.setActiveObject(obj);
    fc.requestRenderAll();
  }, [project.dimensions.width, project.dimensions.height]);

  // Master Prompt V2 Section 9.3: Button composed of separated Wadah + Icon + Teks layers!
  const addSeparatedButtonLayers = useCallback(
    (labelText = 'Pesan Sekarang') => {
      const fc = fabricRef.current;
      if (!fc) return;
      const btnW = Math.round(project.dimensions.width * 0.56);
      const btnH = Math.max(76, Math.round(project.dimensions.height * 0.095));
      const left = Math.round((project.dimensions.width - btnW) / 2);
      const top = Math.round(project.dimensions.height * 0.76);

      const container = new FabricRect({
        left,
        top,
        width: btnW,
        height: btnH,
        rx: Math.round(btnH / 2),
        ry: Math.round(btnH / 2),
        fill: '#0D9488',
      });
      (container as unknown as { ideaLabel?: string }).ideaLabel = 'Tombol · Wadah';

      const iconTxt = new FabricTextbox('→', {
        left: left + 28,
        top: top + Math.round(btnH * 0.22),
        width: 48,
        fontSize: Math.round(btnH * 0.44),
        fontWeight: '700',
        fontFamily: 'Plus Jakarta Sans',
        fill: '#FFFFFF',
      });
      (iconTxt as unknown as { ideaLabel?: string }).ideaLabel = 'Tombol · Ikon';

      const labelTxt = new FabricTextbox(labelText, {
        left: left + 76,
        top: top + Math.round(btnH * 0.25),
        width: btnW - 104,
        fontSize: Math.round(btnH * 0.36),
        fontWeight: '700',
        fontFamily: 'Plus Jakarta Sans',
        fill: '#FFFFFF',
        textAlign: 'center',
      });
      (labelTxt as unknown as { ideaLabel?: string }).ideaLabel = 'Tombol · Teks';

      fc.add(container, iconTxt, labelTxt);
      fc.setActiveObject(labelTxt);
      fc.requestRenderAll();
    },
    [project.dimensions.width, project.dimensions.height]
  );

  const insertImageFromDataUrl = useCallback(
    async (dataUrl: string, label = 'Foto Produk', replaceActive = false) => {
      const fc = fabricRef.current;
      if (!fc) return;
      try {
        const img = await FabricImage.fromURL(dataUrl, { crossOrigin: 'anonymous' });
        const maxW = project.dimensions.width * 0.65;
        const maxH = project.dimensions.height * 0.65;
        const s = Math.min(maxW / (img.width || 1), maxH / (img.height || 1), 1);

        const active = fc.getActiveObject();
        if (replaceActive && active && getObjectKind(active) === 'image') {
          img.set({
            left: active.left,
            top: active.top,
            scaleX: active.scaleX || s,
            scaleY: active.scaleY || s,
            angle: active.angle || 0,
            opacity: active.opacity ?? 1,
          });
          (img as unknown as { ideaLabel?: string }).ideaLabel = label;
          fc.remove(active);
          fc.add(img);
          fc.setActiveObject(img);
        } else {
          img.set({
            left: Math.round((project.dimensions.width - (img.width || 300) * s) / 2),
            top: Math.round((project.dimensions.height - (img.height || 300) * s) / 2),
            scaleX: s,
            scaleY: s,
          });
          (img as unknown as { ideaLabel?: string }).ideaLabel = label;
          fc.add(img);
          fc.setActiveObject(img);
        }
        fc.requestRenderAll();
      } catch {
        showToast('Gagal memuat gambar ke kanvas.');
      }
    },
    [project.dimensions.width, project.dimensions.height, showToast]
  );

  // WebP Upload Pipeline (Master Prompt V2 Section 8.3)
  const handleImageFileSelected = async (file: File, replaceActive = false) => {
    try {
      showToast('Mengonversi gambar ke WebP...');
      const converted = await convertImageFileToWebP(file);
      let finalUrl = converted.dataUrl;
      if (navigator.onLine) {
        try {
          const uploaded = await uploadDesignAsset({
            dataUrl: converted.dataUrl,
            filename: converted.filename,
            projectId: project.id,
          });
          if (uploaded.asset?.url) {
            finalUrl = converted.dataUrl; // Keep immediate crisp data URL on canvas while cloud asset is saved
          }
        } catch {
          // Offline or quota fallback keeps local image usable on canvas
        }
      }
      await insertImageFromDataUrl(finalUrl, converted.filename.slice(0, 22), replaceActive);
      showToast(replaceActive ? 'Foto berhasil diganti (WebP).' : 'Foto produk ditambahkan (WebP).');
      setChatHistory((prev) => [
        ...prev,
        {
          id: `img_${Date.now()}`,
          role: 'assistant',
          text: 'Foto produk sudah ditambahkan. Mau disesuaikan, kak?',
          createdAt: Date.now(),
          actionCard: 'zoom',
        },
      ]);
      setActiveCard('zoom');
      setCardZoomPct(100);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  handleImageFileSelectedRef.current = handleImageFileSelected;

  const handleCanvasDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const hasFiles = Array.from(e.dataTransfer?.types || []).includes('Files');
    if (!hasFiles) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOverCanvas(true);
  };

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const hasFiles = Array.from(e.dataTransfer?.types || []).includes('Files');
    if (!hasFiles) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverCanvas) setIsDragOverCanvas(true);
  };

  const handleCanvasDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOverCanvas(false);
    }
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOverCanvas(false);
    if (readOnly) return;

    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    const imageFiles = droppedFiles.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      if (droppedFiles.length > 0) {
        showToast('Format tidak didukung. Seret file gambar (PNG, JPG, WebP, GIF).');
      }
      return;
    }

    void (async () => {
      for (const imgFile of imageFiles) {
        await handleImageFileSelected(imgFile, false);
      }
    })();
  };

  // Resolve target object for Assistant Engine commands
  const pickTargetObject = (hint?: 'image' | 'text' | 'active'): FabricObject | null => {
    const fc = fabricRef.current;
    if (!fc) return null;
    const active = fc.getActiveObject();
    if (active && (!hint || hint === 'active' || getObjectKind(active) === hint)) {
      return active;
    }
    const objs = fc.getObjects();
    if (hint === 'image') {
      const img = [...objs].reverse().find((o) => getObjectKind(o) === 'image');
      if (img) {
        fc.setActiveObject(img);
        return img;
      }
    }
    if (hint === 'text') {
      const txt = [...objs].reverse().find((o) => getObjectKind(o) === 'text');
      if (txt) {
        fc.setActiveObject(txt);
        return txt;
      }
    }
    return active || objs[objs.length - 1] || null;
  };

  // Execute real Fabric.js command from Assistant Engine (Section 7.5)
  const executeAssistantMessage = (rawMessage: string) => {
    const text = rawMessage.trim();
    if (!text) return;

    const userEntry: AssistantChatEntry = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      createdAt: Date.now(),
    };

    if (!assistantUnlocked) {
      setChatHistory((prev) => [
        ...prev,
        userEntry,
        {
          id: `a_${Date.now() + 1}`,
          role: 'assistant',
          text: 'Perintah chat asisten tersedia pada paket IDEA Plus Asisten & IDEA Plus Setting API. Semua kontrol manual di toolbar & inspector tetap dapat digunakan penuh.',
          createdAt: Date.now() + 1,
        },
      ]);
      return;
    }

    const cmd = parseAssistantCommand(text);
    const fc = fabricRef.current;
    let reply = '';
    let card: ActionCardKind | undefined;

    if (!fc) return;

    switch (cmd.type) {
      case 'undo':
        handleUndo();
        reply = 'Perubahan terakhir sudah dibatalkan (Undo), kak.';
        break;
      case 'redo':
        handleRedo();
        reply = 'Perubahan sudah diulangi kembali (Redo), kak.';
        break;
      case 'scale': {
        const target = pickTargetObject(cmd.targetHint);
        if (!target) {
          reply = 'Belum ada elemen di kanvas untuk diubah ukurannya, kak. Tambahkan foto atau teks dulu ya.';
        } else {
          const nextX = Math.max(0.1, Number(((target.scaleX || 1) * cmd.factor).toFixed(3)));
          const nextY = Math.max(0.1, Number(((target.scaleY || 1) * cmd.factor).toFixed(3)));
          target.set({ scaleX: nextX, scaleY: nextY });
          target.setCoords();
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          setCardBaseScale({ x: nextX, y: nextY });
          setCardZoomPct(100);
          card = 'zoom';
          reply = `Ukuran ${getObjectLabel(target, 0)} sudah disesuaikan (${Math.round(cmd.factor * 100)}%). Kamu juga bisa atur halus lewat slider di bawah.`;
        }
        break;
      }
      case 'move': {
        const target = pickTargetObject(cmd.targetHint);
        if (!target) {
          reply = 'Pilih atau tambahkan elemen dulu sebelum menggesernya, kak.';
        } else {
          target.set({
            left: Math.round((target.left || 0) + cmd.dx),
            top: Math.round((target.top || 0) + cmd.dy),
          });
          target.setCoords();
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          card = 'move';
          reply = `${getObjectLabel(target, 0)} sudah digeser di kanvas, kak.`;
        }
        break;
      }
      case 'rotate': {
        const target = pickTargetObject('active');
        if (!target) {
          reply = 'Pilih elemen yang ingin diputar dulu, kak.';
        } else {
          const nextAngle = Math.round((target.angle || 0) + cmd.deltaDeg);
          target.set({ angle: nextAngle });
          target.setCoords();
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          setCardAngle(nextAngle);
          card = 'rotate';
          reply = `${getObjectLabel(target, 0)} sudah diputar ke ${nextAngle}°.`;
        }
        break;
      }
      case 'text_size': {
        const target = pickTargetObject('text');
        if (!target || getObjectKind(target) !== 'text') {
          reply = 'Belum ada layer teks di kanvas, kak. Ketik "Tambah teks Judul Promo" untuk membuatnya.';
        } else {
          const tb = target as FabricTextbox;
          const nextSize = Math.max(14, Math.min(220, Math.round((tb.fontSize || 48) + cmd.deltaPx)));
          tb.set({ fontSize: nextSize });
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          card = 'text_style';
          reply = `Ukuran huruf "${getObjectLabel(tb, 0)}" sudah diubah menjadi ${nextSize}px.`;
        }
        break;
      }
      case 'text_color': {
        const target = pickTargetObject('text');
        if (!target || getObjectKind(target) !== 'text') {
          reply = 'Belum ada layer teks yang bisa diganti warnanya, kak.';
        } else {
          target.set({ fill: cmd.color });
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          card = 'text_style';
          reply = `Warna tulisan sudah diganti menjadi ${cmd.colorLabel} (${cmd.color}).`;
        }
        break;
      }
      case 'bg_brightness': {
        const current = typeof fc.backgroundColor === 'string' ? fc.backgroundColor : canvasBg;
        const nextBg = adjustHexBrightness(current, cmd.delta);
        fc.backgroundColor = nextBg;
        fc.requestRenderAll();
        setCanvasBg(nextBg);
        pushHistory();
        scheduleAutosave();
        card = 'background';
        reply = `Background kanvas sudah ${cmd.delta > 0 ? 'dicerahkan' : 'digelapkan'} menjadi ${nextBg}.`;
        break;
      }
      case 'bg_color': {
        fc.backgroundColor = cmd.color;
        fc.requestRenderAll();
        setCanvasBg(cmd.color);
        pushHistory();
        scheduleAutosave();
        card = 'background';
        reply = `Warna background sudah diganti menjadi ${cmd.colorLabel} (${cmd.color}).`;
        break;
      }
      case 'add_text':
        addTextLayer(cmd.text);
        reply = `Teks "${cmd.text}" sudah ditambahkan ke kanvas, kak.`;
        break;
      case 'add_button':
        addSeparatedButtonLayers(cmd.text);
        reply = `Tombol "${cmd.text}" (Wadah, Ikon, dan Teks terpisah) sudah ditambahkan ke kanvas.`;
        break;
      case 'center': {
        const target = pickTargetObject('active');
        if (!target) {
          reply = 'Pilih elemen dulu untuk dipusatkan ke tengah kanvas, kak.';
        } else {
          fc.centerObject(target);
          target.setCoords();
          fc.requestRenderAll();
          pushHistory();
          scheduleAutosave();
          syncLayersAndSelection();
          reply = `${getObjectLabel(target, 0)} sudah diposisikan tepat di tengah kanvas.`;
        }
        break;
      }
      case 'open_crop': {
        const target = pickTargetObject('image');
        if (!target || getObjectKind(target) !== 'image') {
          reply = 'Pilih foto atau upload gambar dulu untuk memotong (crop), kak.';
        } else {
          setCardCropPct(0);
          card = 'crop';
          reply = 'Kontrol potong (Crop) sudah dibuka di bawah, kak.';
        }
        break;
      }
      case 'open_remove_bg': {
        const target = pickTargetObject('image');
        if (!target || getObjectKind(target) !== 'image') {
          reply = 'Pilih gambar pada kanvas terlebih dahulu untuk menghapus latar belakangnya, kak.';
        } else {
          const src = (target as FabricImage).getSrc();
          setRemoveBgSource(src);
          reply = 'Membuka editor Hapus Latar Belakang dengan alpha transparency asli...';
        }
        break;
      }
      case 'open_pinterest':
        setPinterestOpen(true);
        reply = 'Membuka Pinterest Explore agar kamu bisa cari inspirasi desain resmi.';
        break;
      case 'delete_active': {
        const target = pickTargetObject('active');
        if (!target) {
          reply = 'Tidak ada elemen yang sedang dipilih untuk dihapus.';
        } else {
          fc.remove(target);
          fc.discardActiveObject();
          fc.requestRenderAll();
          reply = 'Elemen terpilih sudah dihapus dari kanvas.';
        }
        break;
      }
      case 'guidance':
        reply = cmd.reply;
        card = cmd.card;
        break;
    }

    if (card) setActiveCard(card);
    setChatHistory((prev) => [
      ...prev,
      userEntry,
      {
        id: `a_${Date.now() + 1}`,
        role: 'assistant',
        text: reply,
        createdAt: Date.now() + 1,
        actionCard: card,
      },
    ]);
  };

  // Interactive Action Card handlers (Section 7.7 & 18.4)
  const openActionCard = (kind: ActionCardKind) => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (kind === 'zoom' && active) {
      setCardBaseScale({ x: active.scaleX || 1, y: active.scaleY || 1 });
      setCardZoomPct(100);
    }
    if (kind === 'rotate' && active) {
      setCardAngle(Math.round(active.angle || 0));
    }
    if (kind === 'crop') {
      setCardCropPct(0);
    }
    setActiveCard(kind);
    setAssistantExpanded(true);
  };

  const applyZoomCardPreview = (pct: number) => {
    setCardZoomPct(pct);
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active) return;
    const base = cardBaseScale || { x: active.scaleX || 1, y: active.scaleY || 1 };
    if (!cardBaseScale) setCardBaseScale(base);
    active.set({
      scaleX: Number((base.x * (pct / 100)).toFixed(3)),
      scaleY: Number((base.y * (pct / 100)).toFixed(3)),
    });
    active.setCoords();
    fc.requestRenderAll();
  };

  const cancelZoomCard = () => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (fc && active && cardBaseScale) {
      active.set({ scaleX: cardBaseScale.x, scaleY: cardBaseScale.y });
      active.setCoords();
      fc.requestRenderAll();
    }
    setCardBaseScale(null);
    setActiveCard(null);
  };

  const commitCardAction = () => {
    pushHistory();
    scheduleAutosave();
    syncLayersAndSelection();
    setCardBaseScale(null);
    setActiveCard(null);
    showToast('Perubahan diterapkan.');
  };

  const applyCropInset = (pct: number) => {
    setCardCropPct(pct);
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active || getObjectKind(active) !== 'image') return;
    const img = active as FabricImage;
    const origW = img.width || 100;
    const origH = img.height || 100;
    const insetX = Math.round((origW * pct) / 200);
    const insetY = Math.round((origH * pct) / 200);
    img.set({
      cropX: insetX,
      cropY: insetY,
      width: Math.max(20, origW - insetX * 2),
      height: Math.max(20, origH - insetY * 2),
    });
    fc.requestRenderAll();
  };

  // Property setter for Contextual Inspector
  const updateSelectedProp = (patch: Record<string, unknown>) => {
    const fc = fabricRef.current;
    const active = fc?.getActiveObject();
    if (!fc || !active || readOnly) return;
    active.set(patch as Partial<FabricObject>);
    active.setCoords();
    fc.requestRenderAll();
    syncLayersAndSelection();
    pushHistory();
    scheduleAutosave();
  };

  // Export PNG / JPG (Section 8.5)
  const handleExport = (format: 'png' | 'jpeg') => {
    const fc = fabricRef.current;
    if (!fc) return;
    fc.discardActiveObject();
    fc.requestRenderAll();
    const dataUrl = fc.toDataURL({
      format,
      quality: format === 'jpeg' ? 0.94 : 1,
      multiplier: 1,
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'idea-design';
    link.download = `${safeName}.${format === 'jpeg' ? 'jpg' : 'png'}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast(`Berhasil export ${format.toUpperCase()}.`);
  };

  // Revisions & Restore (Section 8.5 & 15)
  const openRevisionsModal = async () => {
    setRevisionsOpen(true);
    const locals = await listLocalDesignSnapshots(project.id);
    setLocalSnapshots(locals);
    if (navigator.onLine) {
      try {
        const res = await fetchDesignProjectDetail(project.id);
        setCloudRevisions(res.revisions);
      } catch {
        // offline fallback
      }
    }
  };

  const restoreFromFabricJson = async (json: Record<string, unknown>, label: string) => {
    const fc = fabricRef.current;
    if (!fc) return;
    suppressHistoryRef.current = true;
    try {
      await fc.loadFromJSON(json);
      fc.requestRenderAll();
      syncLayersAndSelection();
      setRevisionsOpen(false);
      showToast(`Berhasil dipulihkan dari ${label}.`);
    } finally {
      suppressHistoryRef.current = false;
      pushHistory();
    }
  };

  const handleRestoreCloudRevision = async (rev: number) => {
    try {
      const res = await restoreDesignProject(project.id, rev);
      onProjectUpdated(res.project);
      await restoreFromFabricJson(res.project.fabricJson, `Revisi Cloud v${rev}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulihkan revisi cloud.');
    }
  };

  const handleTitleBlur = async () => {
    const trimmed = title.trim() || 'Desain Tanpa Judul';
    setTitle(trimmed);
    if (trimmed !== project.title && !readOnly) {
      try {
        const res = await updateDesignProject(project.id, { title: trimmed });
        onProjectUpdated(res.project);
      } catch {
        // keep local title
      }
    }
  };

  const effectiveDisplayScale = Number((fitScale * viewportZoom).toFixed(3));

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F1F5F9] text-slate-900 overflow-hidden">
      {/* Hidden WebP upload inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImageFileSelected(f, false);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImageFileSelected(f, true);
          e.target.value = '';
        }}
      />

      {/* Top Bar (Compact 52px mobile-friendly per Section 7.6 & 10_mobile_touch_apps.md) */}
      <header className="h-13 shrink-0 bg-white border-b border-slate-200 px-3 lg:px-4 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke beranda IDEA Design"
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => void handleTitleBlur()}
            disabled={readOnly}
            aria-label="Nama Desain"
            className="text-xs sm:text-sm font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 rounded-lg px-2 py-1 truncate max-w-[160px] sm:max-w-[240px] outline-none"
          />
          <span className="hidden md:inline text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {project.dimensions.width}×{project.dimensions.height}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo || readOnly}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo || readOnly}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => void performAutosave()}
            disabled={readOnly}
            title="Simpan & Autosave"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-teal-600" />
            <span>
              {saveStatus === 'saving'
                ? 'Menyimpan...'
                : saveStatus === 'saved'
                ? 'Tersimpan'
                : saveStatus === 'local'
                ? 'Lokal'
                : 'Simpan'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void openRevisionsModal()}
            title="Riwayat & Restore Proyek"
            aria-label="Riwayat & Restore"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setPinterestOpen(true)}
            title="Pinterest Explore"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-rose-600" />
            <span>Pinterest</span>
          </button>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            title="AI & API Settings"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>AI API</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileInspectorOpen(true)}
            title="Buka Inspector & Layer"
            aria-label="Inspector"
            className="lg:hidden w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <div className="relative group">
            <button
              type="button"
              onClick={() => handleExport('png')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PNG</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleExport('jpeg')}
            className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            JPG
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Compact Manual Toolbar (Desktop) */}
        <aside className="hidden sm:flex w-16 shrink-0 bg-white border-r border-slate-200 flex-col items-center py-3 gap-2">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => addTextLayer('Judul Baru')}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Type className="w-4 h-4" />
            <span>Teks</span>
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => fileInputRef.current?.click()}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Foto</span>
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => addShapeLayer('rect')}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Square className="w-4 h-4" />
            <span>Bentuk</span>
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => addSeparatedButtonLayers('Pesan Sekarang')}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Tombol</span>
          </button>
          <button
            type="button"
            onClick={() => setPinterestOpen(true)}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-rose-600" />
            <span>Inspirasi</span>
          </button>
          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-teal-600" />
            <span>AI API</span>
          </button>
        </aside>

        {/* Center Stage: Canvas + Bottom Expandable Assistant */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Quick Mobile Add Strip */}
          <div className="sm:hidden bg-white border-b border-slate-200 px-3 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
            <button
              type="button"
              disabled={readOnly}
              onClick={() => addTextLayer('Judul Baru')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-slate-800 whitespace-nowrap"
            >
              + Teks
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-slate-800 whitespace-nowrap"
            >
              + Foto WebP
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => addShapeLayer('rect')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-slate-800 whitespace-nowrap"
            >
              + Bentuk
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => addSeparatedButtonLayers('Pesan Sekarang')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-slate-800 whitespace-nowrap"
            >
              + Tombol
            </button>
            <button
              type="button"
              onClick={() => setPinterestOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-rose-700 whitespace-nowrap"
            >
              Pinterest
            </button>
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 font-semibold text-teal-700 whitespace-nowrap"
            >
              AI API
            </button>
          </div>

          {/* Fabric.js Canvas Viewport (supports Drag & Drop + Ctrl+V image paste) */}
          <div
            ref={canvasHostRef}
            onDragEnter={handleCanvasDragEnter}
            onDragOver={handleCanvasDragOver}
            onDragLeave={handleCanvasDragLeave}
            onDrop={handleCanvasDrop}
            className="flex-1 min-h-0 relative flex items-center justify-center overflow-auto p-4"
          >
            <div
              className="shadow-md border border-slate-300 bg-white origin-center"
              style={{
                width: Math.round(project.dimensions.width * effectiveDisplayScale),
                height: Math.round(project.dimensions.height * effectiveDisplayScale),
              }}
            >
              <div
                style={{
                  transform: `scale(${effectiveDisplayScale})`,
                  transformOrigin: 'top left',
                  width: project.dimensions.width,
                  height: project.dimensions.height,
                }}
              >
                <canvas ref={canvasElRef} />
              </div>
            </div>

            {isDragOverCanvas && !readOnly && (
              <div className="pointer-events-none absolute inset-3 z-30 rounded-2xl border-2 border-dashed border-teal-600 bg-teal-50/90 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-center px-6">
                <Upload className="w-8 h-8 text-teal-700" />
                <div className="text-sm font-bold text-slate-900">
                  Lepaskan gambar di sini untuk masuk ke kanvas
                </div>
                <div className="text-xs text-slate-600">
                  Mendukung PNG, JPG, WebP, dan GIF — otomatis dioptimalkan ke WebP
                </div>
              </div>
            )}

            {/* Quiet Drag & Paste discovery hint (desktop) */}
            {!readOnly && (
              <div className="hidden sm:block absolute bottom-3 left-3 text-[11px] text-slate-500 select-none pointer-events-none">
                Seret file gambar ke kanvas atau tekan Ctrl+V
              </div>
            )}

            {/* Canvas Zoom Mini Controls */}
            <div className="absolute bottom-3 right-3 bg-white/95 border border-slate-200 rounded-lg px-2 py-1 flex items-center gap-1.5 text-xs shadow-xs">
              <button
                type="button"
                onClick={() => setViewportZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                aria-label="Perkecil tampilan kanvas"
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums text-[11px] w-10 text-center">
                {Math.round(viewportZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setViewportZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                aria-label="Perbesar tampilan kanvas"
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom Expandable IDEA Assistant + Interactive Action Cards (Section 7.6, 7.7, 18.3, 18.4) */}
          <section className="shrink-0 bg-white border-t border-slate-200 z-20">
            <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold text-slate-900">IDEA Assistant</span>
                <span className="text-[11px] text-slate-500 truncate">
                  {assistantUnlocked
                    ? 'Perintah langsung dieksekusi ke kanvas'
                    : 'Mode Editor Manual (Upgrade untuk Chat Asisten)'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedObj && (
                  <div className="hidden sm:flex items-center gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => openActionCard('zoom')}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 cursor-pointer"
                    >
                      Perbesar
                    </button>
                    {selectedKind === 'image' && (
                      <button
                        type="button"
                        onClick={() => openActionCard('crop')}
                        className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 cursor-pointer"
                      >
                        Potong
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openActionCard('rotate')}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 cursor-pointer"
                    >
                      Putar
                    </button>
                    <button
                      type="button"
                      onClick={() => openActionCard('move')}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 cursor-pointer"
                    >
                      Geser
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setAssistantExpanded((v) => !v)}
                  aria-label={assistantExpanded ? 'Perkecil panel asisten' : 'Perluas panel asisten'}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {assistantExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {assistantExpanded && (
              <div className="px-4 py-3 space-y-2.5 max-h-56 overflow-y-auto">
                {/* Interactive Action Card */}
                {activeCard && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {activeCard === 'zoom' && 'Perbesar / Perkecil Elemen'}
                        {activeCard === 'rotate' && 'Putar Elemen'}
                        {activeCard === 'move' && 'Geser Posisi Elemen'}
                        {activeCard === 'crop' && 'Potong Gambar (Crop)'}
                        {activeCard === 'text_style' && 'Gaya Teks Cepat'}
                        {activeCard === 'background' && 'Latar Belakang Kanvas'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveCard(null)}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {activeCard === 'zoom' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] text-slate-500">50%</span>
                          <input
                            type="range"
                            min={50}
                            max={220}
                            value={cardZoomPct}
                            onChange={(e) => applyZoomCardPreview(Number(e.target.value))}
                            className="flex-1"
                          />
                          <span className="font-mono tabular-nums font-bold text-slate-900 w-10 text-right">
                            {cardZoomPct}%
                          </span>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelZoomCard}
                            className="px-3 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={commitCardAction}
                            className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                          >
                            Terapkan
                          </button>
                        </div>
                      </div>
                    )}

                    {activeCard === 'rotate' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <RotateCw className="w-3.5 h-3.5 text-slate-500" />
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={cardAngle}
                            onChange={(e) => {
                              const deg = Number(e.target.value);
                              setCardAngle(deg);
                              updateSelectedProp({ angle: deg });
                            }}
                            className="flex-1"
                          />
                          <span className="font-mono tabular-nums font-bold w-10 text-right">
                            {cardAngle}°
                          </span>
                        </div>
                      </div>
                    )}

                    {activeCard === 'move' && (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('geser kiri')}
                          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                          aria-label="Geser Kiri"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('geser atas')}
                          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                          aria-label="Geser Atas"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('geser bawah')}
                          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                          aria-label="Geser Bawah"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('geser kanan')}
                          className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                          aria-label="Geser Kanan"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('tengah')}
                          className="px-3 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                        >
                          Tengah
                        </button>
                      </div>
                    )}

                    {activeCard === 'crop' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-slate-600">Potong Tepi</span>
                          <input
                            type="range"
                            min={0}
                            max={60}
                            value={cardCropPct}
                            onChange={(e) => applyCropInset(Number(e.target.value))}
                            className="flex-1"
                          />
                          <span className="font-mono tabular-nums font-bold w-10 text-right">
                            {cardCropPct}%
                          </span>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={commitCardAction}
                            className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                          >
                            Terapkan Crop
                          </button>
                        </div>
                      </div>
                    )}

                    {activeCard === 'text_style' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {['#FFFFFF', '#0F172A', '#0D9488', '#DC2626', '#FACC15', '#2563EB'].map(
                          (col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateSelectedProp({ fill: col })}
                              className="w-6 h-6 rounded-full border border-slate-300 cursor-pointer"
                              style={{ backgroundColor: col }}
                              aria-label={`Warna teks ${col}`}
                            />
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('perbesar judul')}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold cursor-pointer"
                        >
                          A+
                        </button>
                        <button
                          type="button"
                          onClick={() => executeAssistantMessage('kecilkan judul')}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold cursor-pointer"
                        >
                          A-
                        </button>
                      </div>
                    )}

                    {activeCard === 'background' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {['#FFFFFF', '#F8FAFC', '#0F172A', '#0D9488', '#FEF3C7', '#1E1B4B'].map(
                          (col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => {
                                const fc = fabricRef.current;
                                if (!fc) return;
                                fc.backgroundColor = col;
                                fc.requestRenderAll();
                                setCanvasBg(col);
                                pushHistory();
                                scheduleAutosave();
                              }}
                              className="w-6 h-6 rounded-full border border-slate-300 cursor-pointer"
                              style={{ backgroundColor: col }}
                              aria-label={`Warna latar ${col}`}
                            />
                          )
                        )}
                        <input
                          type="color"
                          value={canvasBg}
                          onChange={(e) => {
                            const fc = fabricRef.current;
                            if (!fc) return;
                            fc.backgroundColor = e.target.value;
                            fc.requestRenderAll();
                            setCanvasBg(e.target.value);
                            scheduleAutosave();
                          }}
                          className="h-7 w-10 rounded border border-slate-300 cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Recent Assistant Messages */}
                <div className="space-y-1.5">
                  {chatHistory.slice(-3).map((entry) => (
                    <div
                      key={entry.id}
                      className={`text-xs leading-relaxed px-3 py-2 rounded-xl ${
                        entry.role === 'user'
                          ? 'bg-slate-900 text-white ml-auto max-w-[85%]'
                          : 'bg-slate-100 text-slate-800 max-w-[92%]'
                      }`}
                    >
                      {entry.text}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Command Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                executeAssistantMessage(chatInput);
                setChatInput('');
                setAssistantExpanded(true);
              }}
              className="px-4 py-2.5 border-t border-slate-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={readOnly}
                placeholder='Tulis perintah desain... (cth: "Besarkan foto produk", "Cerahkan background")'
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-teal-600"
              />
              <button
                type="submit"
                disabled={readOnly || !chatInput.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Contextual Inspector & Layer Manager (Desktop) */}
        <aside className="hidden lg:flex w-76 shrink-0 bg-white border-l border-slate-200 flex-col overflow-hidden">
          <div className="p-2 border-b border-slate-200 flex items-center gap-1 bg-slate-50">
            <button
              type="button"
              onClick={() => setRightPanelMode('inspector')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                rightPanelMode === 'inspector'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Inspector
            </button>
            <button
              type="button"
              onClick={() => setRightPanelMode('layers')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                rightPanelMode === 'layers'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Layer ({layers.length})</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-xs">
            {renderInspectorOrLayers()}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Sheet for Contextual Inspector & Layers */}
      {mobileInspectorOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-slate-950/45">
          <div className="bg-white rounded-t-3xl max-h-[78vh] flex flex-col overflow-hidden">
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="px-4 py-2 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setRightPanelMode('inspector')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    rightPanelMode === 'inspector' ? 'bg-white text-slate-900' : 'text-slate-600'
                  }`}
                >
                  Inspector
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelMode('layers')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold ${
                    rightPanelMode === 'layers' ? 'bg-white text-slate-900' : 'text-slate-600'
                  }`}
                >
                  Layer ({layers.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 text-xs">{renderInspectorOrLayers()}</div>
          </div>
        </div>
      )}

      {/* Modals */}
      {pinterestOpen && (
        <PinterestExploreModal
          projectId={project.id}
          onClose={() => setPinterestOpen(false)}
          onUploadImageToCanvas={(file) => {
            void handleImageFileSelected(file, false);
            setPinterestOpen(false);
          }}
          onAskAssistantTip={(tip) => {
            setChatHistory((prev) => [
              ...prev,
              { id: `pin_${Date.now()}`, role: 'assistant', text: tip, createdAt: Date.now() },
            ]);
            setAssistantExpanded(true);
          }}
        />
      )}

      {removeBgSource && (
        <RemoveBackgroundModal
          sourceUrl={removeBgSource}
          onClose={() => setRemoveBgSource(null)}
          onApply={(alphaPng) => {
            void insertImageFromDataUrl(alphaPng, 'Foto Tanpa Latar', true);
            setRemoveBgSource(null);
            showToast('Latar belakang dihapus dengan transparansi alpha asli.');
          }}
        />
      )}

      {aiModalOpen && (
        <DesignAiSettingsModal
          effectivePackage={effectivePackage}
          projectId={project.id}
          onClose={() => setAiModalOpen(false)}
          onInsertAiText={(txt) => addTextLayer(txt)}
          onInsertAiImage={(imgUrl) => void insertImageFromDataUrl(imgUrl, 'Aset AI')}
        />
      )}

      {revisionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Riwayat Autosave & Restore</h3>
              <button
                type="button"
                onClick={() => setRevisionsOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-800">Snapshot Lokal Perangkat (IndexedDB)</div>
              {localSnapshots.length === 0 ? (
                <div className="text-slate-500">Belum ada snapshot lokal.</div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {localSnapshots.map((snap) => (
                    <div key={snap.id} className="px-3 py-2.5 flex items-center justify-between">
                      <span className="font-mono tabular-nums text-slate-700">
                        {new Date(snap.savedAt).toLocaleString('id-ID')}
                      </span>
                      <button
                        type="button"
                        onClick={() => void restoreFromFabricJson(snap.fabricJson, 'Snapshot Lokal')}
                        className="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-800">Revisi Cloud Server</div>
              {cloudRevisions.length === 0 ? (
                <div className="text-slate-500">Belum ada revisi cloud.</div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {cloudRevisions.map((rev) => (
                    <div key={rev.revision} className="px-3 py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">Revisi v{rev.revision}</div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {new Date(rev.savedAt).toLocaleString('id-ID')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRestoreCloudRevision(rev.revision)}
                        className="px-3 py-1 rounded-lg bg-teal-600 text-white font-semibold cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );

  // Helper rendering Contextual Inspector (Section 9) & Layer Panel (Section 8.4)
  function renderInspectorOrLayers() {
    const fc = fabricRef.current;

    if (rightPanelMode === 'layers') {
      if (layers.length === 0) {
        return (
          <div className="text-center py-8 text-slate-500">
            Belum ada layer di kanvas. Tambahkan teks, gambar, atau bentuk.
          </div>
        );
      }
      return (
        <div className="space-y-1.5">
          {layers.map((layer) => {
            const target = fc?.getObjects()[layer.index];
            return (
              <div
                key={layer.id}
                onClick={() => {
                  if (!fc || !target) return;
                  fc.setActiveObject(target);
                  fc.requestRenderAll();
                  syncLayersAndSelection();
                }}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                  layer.isActive
                    ? 'border-teal-600 bg-teal-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{layer.label}</div>
                  <div className="text-[11px] text-slate-500 capitalize">{layer.kind}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    title="Naikkan layer"
                    onClick={() => {
                      if (!fc || !target) return;
                      fc.bringObjectForward(target);
                      fc.requestRenderAll();
                      syncLayersAndSelection();
                      pushHistory();
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Turunkan layer"
                    onClick={() => {
                      if (!fc || !target) return;
                      fc.sendObjectBackwards(target);
                      fc.requestRenderAll();
                      syncLayersAndSelection();
                      pushHistory();
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={layer.visible ? 'Sembunyikan' : 'Tampilkan'}
                    onClick={() => {
                      if (!fc || !target) return;
                      target.set({ visible: !layer.visible });
                      fc.requestRenderAll();
                      syncLayersAndSelection();
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    title={layer.locked ? 'Buka kunci' : 'Kunci layer'}
                    onClick={() => {
                      if (!fc || !target) return;
                      const nextLock = !layer.locked;
                      target.set({
                        lockMovementX: nextLock,
                        lockMovementY: nextLock,
                        lockScalingX: nextLock,
                        lockScalingY: nextLock,
                        lockRotation: nextLock,
                      });
                      fc.requestRenderAll();
                      syncLayersAndSelection();
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    title="Duplikat"
                    onClick={() => {
                      if (!fc || !target) return;
                      void target.clone().then((cl) => {
                        cl.set({ left: (cl.left || 40) + 24, top: (cl.top || 40) + 24 });
                        fc.add(cl);
                        fc.setActiveObject(cl);
                        fc.requestRenderAll();
                      });
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Hapus"
                    onClick={() => {
                      if (!fc || !target) return;
                      fc.remove(target);
                      fc.discardActiveObject();
                      fc.requestRenderAll();
                    }}
                    className="p-1 rounded hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Contextual Inspector when no object is selected -> Canvas Background Settings
    if (!selectedObj) {
      return (
        <div className="space-y-4">
          <div className="font-bold text-slate-900">Pengaturan Kanvas</div>
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Warna Latar Kanvas</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={canvasBg}
                  onChange={(e) => {
                    if (!fc) return;
                    fc.backgroundColor = e.target.value;
                    fc.requestRenderAll();
                    setCanvasBg(e.target.value);
                    scheduleAutosave();
                  }}
                  className="h-9 w-12 rounded-lg border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={canvasBg}
                  onChange={(e) => {
                    if (!fc) return;
                    fc.backgroundColor = e.target.value;
                    fc.requestRenderAll();
                    setCanvasBg(e.target.value);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </div>
            </label>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Ketuk salah satu teks, gambar, atau bentuk di kanvas untuk membuka Inspector kontekstualnya.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-900">
            {selectedKind === 'text'
              ? 'Text Inspector'
              : selectedKind === 'image'
              ? 'Image Inspector'
              : 'Shape / Button Inspector'}
          </span>
          <button
            type="button"
            onClick={() => {
              if (!fc || !selectedObj) return;
              fc.remove(selectedObj);
              fc.discardActiveObject();
              fc.requestRenderAll();
            }}
            className="text-rose-600 font-semibold hover:underline cursor-pointer"
          >
            Hapus
          </button>
        </div>

        {/* Konten / Desain Tabs (Master Prompt V2 Section 9.1 & 9.2) */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setInspectorTab('konten')}
            className={`py-1.5 rounded-md font-semibold cursor-pointer ${
              inspectorTab === 'konten' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Konten
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('desain')}
            className={`py-1.5 rounded-md font-semibold cursor-pointer ${
              inspectorTab === 'desain' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Desain
          </button>
        </div>

        {/* TEXT INSPECTOR */}
        {selectedKind === 'text' && inspectorTab === 'konten' && (() => {
          const tb = selectedObj as FabricTextbox;
          return (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Isi Teks</span>
                <textarea
                  rows={3}
                  value={tb.text || ''}
                  onChange={(e) => updateSelectedProp({ text: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Jenis Font</span>
                <select
                  value={tb.fontFamily || 'Plus Jakarta Sans'}
                  onChange={(e) => updateSelectedProp({ fontFamily: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Ukuran Huruf</span>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={Math.round(tb.fontSize || 40)}
                    onChange={(e) => updateSelectedProp({ fontSize: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Ketebalan</span>
                  <select
                    value={String(tb.fontWeight || '700')}
                    onChange={(e) => updateSelectedProp({ fontWeight: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                  >
                    <option value="400">Regular (400)</option>
                    <option value="600">SemiBold (600)</option>
                    <option value="700">Bold (700)</option>
                    <option value="800">ExtraBold (800)</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Warna Teks</span>
                <input
                  type="color"
                  value={typeof tb.fill === 'string' ? tb.fill : '#0F172A'}
                  onChange={(e) => updateSelectedProp({ fill: e.target.value })}
                  className="w-full h-9 rounded-lg border border-slate-300 p-1 cursor-pointer"
                />
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => updateSelectedProp({ textAlign: al })}
                    className={`py-1.5 rounded-lg border font-semibold capitalize cursor-pointer ${
                      tb.textAlign === al
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedProp({ fontStyle: tb.fontStyle === 'italic' ? 'normal' : 'italic' })
                  }
                  className={`flex-1 py-1.5 rounded-lg border font-semibold italic cursor-pointer ${
                    tb.fontStyle === 'italic'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Italic
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedProp({ underline: !tb.underline })}
                  className={`flex-1 py-1.5 rounded-lg border font-semibold underline cursor-pointer ${
                    tb.underline
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Underline
                </button>
              </div>
            </div>
          );
        })()}

        {/* IMAGE INSPECTOR */}
        {selectedKind === 'image' && inspectorTab === 'konten' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => replaceImageInputRef.current?.click()}
              className="w-full py-2 rounded-lg border border-slate-300 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Ganti Foto (Konversi WebP)
            </button>
            <button
              type="button"
              onClick={() => {
                const src = (selectedObj as FabricImage).getSrc();
                setRemoveBgSource(src);
              }}
              className="w-full py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Hapus Latar Belakang</span>
            </button>
            <button
              type="button"
              onClick={() => openActionCard('crop')}
              className="w-full py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Potong (Crop)
            </button>
          </div>
        )}

        {/* SHAPE / BUTTON INSPECTOR */}
        {selectedKind === 'shape' && inspectorTab === 'konten' && (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Warna Isi (Fill)</span>
              <input
                type="color"
                value={typeof selectedObj.fill === 'string' ? selectedObj.fill : '#0D9488'}
                onChange={(e) => updateSelectedProp({ fill: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-300 p-1 cursor-pointer"
              />
            </label>
            {'rx' in selectedObj && (
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Border Radius</span>
                <input
                  type="range"
                  min={0}
                  max={120}
                  value={Math.round((selectedObj as FabricRect).rx || 0)}
                  onChange={(e) => {
                    const r = Number(e.target.value);
                    updateSelectedProp({ rx: r, ry: r });
                  }}
                  className="w-full"
                />
              </label>
            )}
          </div>
        )}

        {/* COMMON TAB DESAIN (Position, Scale, Rotation, Opacity, Spacing) */}
        {inspectorTab === 'desain' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Posisi X</span>
                <input
                  type="number"
                  value={Math.round(selectedObj.left || 0)}
                  onChange={(e) => updateSelectedProp({ left: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Posisi Y</span>
                <input
                  type="number"
                  value={Math.round(selectedObj.top || 0)}
                  onChange={(e) => updateSelectedProp({ top: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Skala (%)</span>
                <input
                  type="number"
                  min={10}
                  max={400}
                  value={Math.round((selectedObj.scaleX || 1) * 100)}
                  onChange={(e) => {
                    const s = Math.max(0.1, Number(e.target.value) / 100);
                    updateSelectedProp({ scaleX: s, scaleY: s });
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Rotasi (°)</span>
                <input
                  type="number"
                  value={Math.round(selectedObj.angle || 0)}
                  onChange={(e) => updateSelectedProp({ angle: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>Transparansi</span>
                <span className="font-mono tabular-nums">
                  {Math.round((selectedObj.opacity ?? 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={Math.round((selectedObj.opacity ?? 1) * 100)}
                onChange={(e) => updateSelectedProp({ opacity: Number(e.target.value) / 100 })}
                className="w-full"
              />
            </label>
            {selectedKind === 'text' && (() => {
              const tb = selectedObj as FabricTextbox;
              return (
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">Line Height</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.8}
                      max={3}
                      value={tb.lineHeight || 1.2}
                      onChange={(e) => updateSelectedProp({ lineHeight: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">Letter Spacing</span>
                    <input
                      type="number"
                      step={10}
                      value={tb.charSpacing || 0}
                      onChange={(e) => updateSelectedProp({ charSpacing: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                </div>
              );
            })()}
            <button
              type="button"
              onClick={() => executeAssistantMessage('tengah')}
              className="w-full py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Pusatkan di Tengah Kanvas
            </button>
          </div>
        )}
      </div>
    );
  }
};
