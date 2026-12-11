import type { BlockType, BuilderBlock } from '../types/builder.ts';
import { MULTI_ITEM_CONTENT_KEYS } from './treeHelpers.ts';

/**
 * Protokol Drag & Drop Terpadu (Fix Drag + 350ms Long-Press + 2-Zone Drop)
 * Dipakai bersama oleh LeftSidebar ↔ MobileCanvas ↔ HomePageSettings (Panel Layer)
 * agar semua alat, blok, bagian, dan template item saling terhubung 100%.
 */
export const DRAG_MIME = {
  EXISTING_BLOCK: 'application/lynk-existing-block',
  NEW_BLOCK_TYPE: 'application/lynk-block-type',
  NEW_BLOCK_PRESET: 'application/lynk-block-preset',
  SECTION_ID: 'application/lynk-section-id',
  ITEM_TEMPLATE_ID: 'application/lynk-item-template-id',
  LAYER_FALLBACK: 'text/plain',
} as const;

/** Durasi tahan (long-press) untuk mengaktifkan mode seret di Kanvas */
export const LONG_PRESS_DRAG_MS = 180;
/** Toleransi gerak jari/mouse (px) sebelum timer long-press dibatalkan (agar scroll mulus) */
export const LONG_PRESS_MOVE_TOLERANCE_PX = 8;

export type DropPosition = 'before' | 'after' | 'inside' | 'inside_top' | 'inside_item';

export type ToolBlockPreset = 'png' | 'png_plain' | 'section_header' | 'order_button';

export function isToolBlockPreset(val: string | undefined | null): val is ToolBlockPreset {
  return val === 'png' || val === 'png_plain' || val === 'section_header' || val === 'order_button';
}

export interface UnifiedDragPayload {
  existingBlockId?: string;
  newBlockType?: BlockType;
  blockPreset?: ToolBlockPreset | '';
  sectionId?: string;
  itemTemplateId?: string;
}

/** Cek apakah target interaksi adalah input/kontrol yang tidak boleh memicu long-press drag */
export function isInteractiveDragTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  if (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [data-no-longpress="true"]'
    )
  ) {
    return true;
  }
  return false;
}

/** Module-level active drag mirror so `dragover` can always read the dragged block ID safely (browsers restrict `dataTransfer.getData` during dragover). */
let activeDraggedBlockId: string | null = null;
let activeDragLabel: string = '';

export function setActiveDragSession(blockId: string | null, label = '') {
  activeDraggedBlockId = blockId;
  activeDragLabel = label;
}

export function getActiveDragSession(): { blockId: string | null; label: string } {
  return { blockId: activeDraggedBlockId, label: activeDragLabel };
}

export function clearActiveDragSession() {
  activeDraggedBlockId = null;
  activeDragLabel = '';
}

export function writeExistingBlockDrag(
  dt: DataTransfer,
  blockId: string,
  label: string
) {
  dt.effectAllowed = 'move';
  dt.setData(DRAG_MIME.EXISTING_BLOCK, blockId);
  dt.setData(DRAG_MIME.LAYER_FALLBACK, `idea-block:${blockId}`);
  setActiveDragSession(blockId, label);
  attachCompactDragGhost(dt, label || 'Blok', 'move');
}

export function writeNewToolDrag(
  dt: DataTransfer,
  opts: {
    blockType?: BlockType;
    preset?: ToolBlockPreset | '';
    sectionId?: string;
    itemTemplateId?: string;
    label: string;
  }
) {
  dt.effectAllowed = 'copy';
  if (opts.itemTemplateId) {
    dt.setData(DRAG_MIME.ITEM_TEMPLATE_ID, opts.itemTemplateId);
  } else if (opts.sectionId) {
    dt.setData(DRAG_MIME.SECTION_ID, opts.sectionId);
  } else if (opts.blockType) {
    dt.setData(DRAG_MIME.NEW_BLOCK_TYPE, opts.blockType);
    if (opts.preset) {
      dt.setData(DRAG_MIME.NEW_BLOCK_PRESET, opts.preset);
    }
  }
  setActiveDragSession(null, opts.label);
  attachCompactDragGhost(dt, opts.label || 'Alat Baru', 'copy');
}

export function readUnifiedDragPayload(dt: DataTransfer): UnifiedDragPayload {
  let existingBlockId = dt.getData(DRAG_MIME.EXISTING_BLOCK) || '';
  if (!existingBlockId) {
    const plain = dt.getData(DRAG_MIME.LAYER_FALLBACK) || '';
    if (plain.startsWith('idea-block:')) {
      existingBlockId = plain.slice('idea-block:'.length);
    }
  }
  if (!existingBlockId && activeDraggedBlockId) {
    existingBlockId = activeDraggedBlockId;
  }

  const newBlockType = (dt.getData(DRAG_MIME.NEW_BLOCK_TYPE) || '') as BlockType | '';
  const rawPreset = dt.getData(DRAG_MIME.NEW_BLOCK_PRESET) || '';
  const blockPreset: ToolBlockPreset | '' = isToolBlockPreset(rawPreset) ? rawPreset : '';
  const sectionId = dt.getData(DRAG_MIME.SECTION_ID) || '';
  const itemTemplateId = dt.getData(DRAG_MIME.ITEM_TEMPLATE_ID) || '';

  return {
    existingBlockId: existingBlockId || undefined,
    newBlockType: (newBlockType || undefined) as BlockType | undefined,
    blockPreset: blockPreset || undefined,
    sectionId: sectionId || undefined,
    itemTemplateId: itemTemplateId || undefined,
  };
}

export function hasUnifiedDragData(dt: DataTransfer | null | undefined): boolean {
  if (!dt) return false;
  if (activeDraggedBlockId || activeDragLabel) return true;
  const types = Array.from(dt.types ?? []);
  return (
    types.includes(DRAG_MIME.EXISTING_BLOCK) ||
    types.includes(DRAG_MIME.NEW_BLOCK_TYPE) ||
    types.includes(DRAG_MIME.SECTION_ID) ||
    types.includes(DRAG_MIME.ITEM_TEMPLATE_ID)
  );
}

/**
 * Ghost chip ringkas saat menyeret blok/alat agar tangkapan layar bawaan browser
 * yang besar tidak menutupi garis target drop.
 */
export function attachCompactDragGhost(
  dt: DataTransfer,
  label: string,
  mode: 'move' | 'copy' = 'move'
) {
  if (typeof document === 'undefined' || !dt.setDragImage) return;
  try {
    const ghost = document.createElement('div');
    ghost.style.position = 'fixed';
    ghost.style.top = '-9999px';
    ghost.style.left = '-9999px';
    ghost.style.zIndex = '99999';
    ghost.style.pointerEvents = 'none';
    ghost.style.display = 'inline-flex';
    ghost.style.alignItems = 'center';
    ghost.style.gap = '6px';
    ghost.style.padding = '6px 12px';
    ghost.style.borderRadius = '10px';
    ghost.style.backgroundColor = '#17243D';
    ghost.style.color = '#FFFFFF';
    ghost.style.fontSize = '11px';
    ghost.style.fontWeight = '700';
    ghost.style.fontFamily = 'Plus Jakarta Sans, system-ui, sans-serif';
    ghost.style.boxShadow = '0 10px 24px rgba(15, 23, 42, 0.28)';
    ghost.style.border = '1px solid rgba(0, 201, 138, 0.7)';
    ghost.style.maxWidth = '210px';
    ghost.style.whiteSpace = 'nowrap';
    ghost.style.overflow = 'hidden';
    ghost.style.textOverflow = 'ellipsis';

    const dot = document.createElement('span');
    dot.style.width = '7px';
    dot.style.height = '7px';
    dot.style.borderRadius = '9999px';
    dot.style.backgroundColor = mode === 'copy' ? '#00C98A' : '#38BDF8';
    dot.style.flexShrink = '0';

    const txt = document.createElement('span');
    txt.textContent = label.trim().slice(0, 28) || (mode === 'copy' ? 'Alat Baru' : 'Blok');

    ghost.appendChild(dot);
    ghost.appendChild(txt);
    document.body.appendChild(ghost);
    dt.setDragImage(ghost, 14, 14);
    window.setTimeout(() => {
      ghost.remove();
    }, 60);
  } catch {
    // Abaikan jika browser membatasi setDragImage
  }
}

/**
 * Hitung zona drop cerdas (vertikal untuk tumpukan normal, horizontal untuk di dalam baris `row`).
 * Jika `allowDualZones` aktif (semua blok non-wadah & multi-item), area tengah dibagi menjadi:
 * - `inside_top` (Zona A: Atas Visual / Panggung)
 * - `inside_item` (Zona B: Bawah Foto / Dalam Kartu)
 */
export function computeSmartDropPosition(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  options?: {
    isHorizontalParent?: boolean;
    allowInside?: boolean;
    allowDualZones?: boolean;
    insideRatio?: number;
  }
): DropPosition {
  const isHorizontal = Boolean(options?.isHorizontalParent);
  const allowInside = options?.allowInside !== false;
  const allowDualZones = Boolean(options?.allowDualZones);
  const edgeRatio = options?.insideRatio ?? (allowDualZones ? 0.18 : allowInside ? 0.24 : 0.5);

  if (isHorizontal) {
    const relX = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
    if (allowInside && relX > edgeRatio && relX < 1 - edgeRatio) {
      if (allowDualZones) {
        const relY = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
        return relY < 0.45 ? 'inside_top' : 'inside_item';
      }
      return 'inside';
    }
    return relX < 0.5 ? 'before' : 'after';
  }

  const relY = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
  if (allowInside && relY > edgeRatio && relY < 1 - edgeRatio) {
    if (allowDualZones) {
      return relY < 0.46 ? 'inside_top' : 'inside_item';
    }
    return 'inside';
  }
  return relY < 0.5 ? 'before' : 'after';
}

/**
 * Label kontekstual untuk garis/bingkai indikator drop.
 */
export function formatDropIndicatorLabel(
  position: DropPosition,
  targetLabel: string,
  isHorizontalParent = false,
  isMultiItemTarget = false
): string {
  const clean = targetLabel.trim().slice(0, 24) || 'Blok';
  if (position === 'inside_top') {
    return `+ Atas Visual (${clean})`;
  }
  if (position === 'inside_item') {
    return isMultiItemTarget ? `+ Bawah Foto (${clean})` : `+ Dalam ${clean}`;
  }
  if (position === 'inside') {
    return `Masuk ke dalam ${clean}`;
  }
  if (isHorizontalParent) {
    return position === 'before' ? `Sisipkan di kiri ${clean}` : `Sisipkan di kanan ${clean}`;
  }
  return position === 'before' ? `Sisipkan di atas ${clean}` : `Sisipkan di bawah ${clean}`;
}

/**
 * Auto-scroll halus saat pointer drag mendekati tepi atas atau bawah kontainer scroll.
 */
export function autoScrollEdgeContainer(
  container: HTMLElement | null,
  clientY: number,
  thresholdPx = 56,
  maxSpeedPx = 14
) {
  if (!container) return;
  const rect = container.getBoundingClientRect();
  if (clientY < rect.top + thresholdPx) {
    const ratio = Math.max(0, Math.min(1, (rect.top + thresholdPx - clientY) / thresholdPx));
    container.scrollTop -= Math.ceil(ratio * maxSpeedPx);
  } else if (clientY > rect.bottom - thresholdPx) {
    const ratio = Math.max(0, Math.min(1, (clientY - (rect.bottom - thresholdPx)) / thresholdPx));
    container.scrollTop += Math.ceil(ratio * maxSpeedPx);
  }
}

export interface SnapResult {
  x: number;
  y: number;
  snappedX: number | null;
  snappedY: number | null;
}

const SNAP_TARGETS = [10, 50, 90];

/**
 * Hitung koordinat persen (0–100) + garis bantu snap (tengah 50% & margin tepi 10%/90%)
 * untuk mode Bebas X/Y di dalam kartu/blok.
 */
export function computeSnapPercentage(
  rawX: number,
  rawY: number,
  tolerance = 2.6
): SnapResult {
  let x = Math.max(4, Math.min(96, rawX));
  let y = Math.max(4, Math.min(96, rawY));
  let snappedX: number | null = null;
  let snappedY: number | null = null;

  for (const target of SNAP_TARGETS) {
    if (Math.abs(x - target) <= tolerance) {
      x = target;
      snappedX = target;
      break;
    }
  }
  for (const target of SNAP_TARGETS) {
    if (Math.abs(y - target) <= tolerance) {
      y = target;
      snappedY = target;
      break;
    }
  }

  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    snappedX,
    snappedY,
  };
}

/**
 * Helper aman untuk mengecek apakah blok adalah keturunan blok lain
 * (termasuk children, topSlotBlocks, cardFooterBlocks, actionSheetBlocks, dan item.extraBlocks).
 */
export function isTargetInsideDragged(
  blocks: BuilderBlock[],
  draggedId: string | null,
  targetId: string
): boolean {
  if (!draggedId) return false;
  if (draggedId === targetId) return true;

  const getItemExtras = (node: BuilderBlock): BuilderBlock[] => {
    const out: BuilderBlock[] = [];
    const rec = node.content as Record<string, unknown> | undefined;
    if (!rec) return out;
    for (const key of MULTI_ITEM_CONTENT_KEYS) {
      const arr = rec[key];
      if (!Array.isArray(arr)) continue;
      for (const it of arr as { extraBlocks?: BuilderBlock[] }[]) {
        if (Array.isArray(it?.extraBlocks) && it.extraBlocks.length > 0) {
          out.push(...it.extraBlocks);
        }
      }
    }
    return out;
  };

  const find = (list: BuilderBlock[]): BuilderBlock | null => {
    for (const b of list) {
      if (b.id === draggedId) return b;
      const inCh = b.children ? find(b.children) : null;
      if (inCh) return inCh;
      const inTop = b.content?.topSlotBlocks ? find(b.content.topSlotBlocks) : null;
      if (inTop) return inTop;
      const inFooter = b.content?.cardFooterBlocks ? find(b.content.cardFooterBlocks) : null;
      if (inFooter) return inFooter;
      const inSheet = b.content?.actionSheetBlocks ? find(b.content.actionSheetBlocks) : null;
      if (inSheet) return inSheet;
      const extras = getItemExtras(b);
      if (extras.length > 0) {
        const inItem = find(extras);
        if (inItem) return inItem;
      }
    }
    return null;
  };

  const contains = (node: BuilderBlock, id: string): boolean => {
    if (node.id === id) return true;
    if (node.children?.some((c) => contains(c, id))) return true;
    if (node.content?.topSlotBlocks?.some((c) => contains(c, id))) return true;
    if (node.content?.cardFooterBlocks?.some((c) => contains(c, id))) return true;
    if (node.content?.actionSheetBlocks?.some((c) => contains(c, id))) return true;
    if (getItemExtras(node).some((c) => contains(c, id))) return true;
    return false;
  };

  const draggedNode = find(blocks);
  return draggedNode ? contains(draggedNode, targetId) : false;
}
