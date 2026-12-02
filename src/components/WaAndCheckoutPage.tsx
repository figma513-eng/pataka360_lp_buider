import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bold,
  CalendarCheck,
  Check,
  Code,
  Copy,
  CornerDownLeft,
  Download,
  ExternalLink,
  FileText,
  Italic,
  Layers,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Smile,
  StickyNote,
  Strikethrough,
  Trash2,
  Truck,
  UserCheck,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import type {
  BlockContent,
  BuilderProject,
  CatalogCustomerField,
  CatalogShippingOptionConfig,
  CheckoutActionMode,
  CheckoutTrackId,
  FloatingCartPosition,
  GlobalCartCheckoutConfig,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
  ShippingNoteGroup,
  WhatsappCenterConfig,
  WhatsappLinkItem,
  WhatsappTemplate,
  WhatsappTemplateType,
} from '../types/builder';
import {
  buildWhatsappOrderMessage,
  cloneDefaultCatalogShippingOptions,
  formatRupiah,
  normalizeWhatsappNumber,
  resolveShippingOptionChecklistItems,
  resolveShippingOptionNotes,
} from '../utils/cartHelpers';
import { copyTextToClipboard } from '../utils/clipboardHelpers';
import {
  WHATSAPP_EMOJI_SHORTCUTS,
  WHATSAPP_TEMPLATE_TYPE_LABELS,
  WHATSAPP_VARIABLE_GROUPS,
  WhatsappFormatAction,
  applyWhatsappFormat,
  buildWhatsappSampleContext,
  renderWhatsappTemplate,
  resolveWhatsappCenter,
} from '../utils/whatsappBuilder';
import {
  CHECKOUT_TRACKS,
  CanvasWaItemEntry,
  applyBlockWaPatch,
  applyCheckoutTrackPreset,
  applySocialWaPatch,
  buildPreviewWaMessageForItem,
  buildWaMeUrl,
  extractCanvasWaItems,
  extractSampleCartItems,
  getCheckoutTrackMeta,
  resolveCheckoutTrack,
  resolveGlobalCartCheckout,
  resolveGlobalCombinedCenter,
  resolveGlobalConsultCenter,
  resolveTrackPrimaryButtonDefaults,
  syncAllWaNumbersToMain,
  syncConsultationWaNumbers,
  syncShoppingWaNumbers,
} from '../utils/cartCheckoutCenter';
import { ToggleSwitch } from './inspector/InspectorPrimitives';
import {
  CombinedCenterSettingsPanel,
  ConsultCenterSettingsPanel,
} from './WaConsultCombinedPanels';
import {
  CombinedFloatingCapsule,
  CombinedFullPageView,
  ConsultFloatingCapsule,
  ConsultFullPageView,
} from './ConsultFloatingWidget';

export type WaCheckoutHubTab =
  | 'jalur'
  | 'kapsul'
  | 'terhubung'
  | 'checkout'
  | 'wa'
  | 'kombinasi';
type CanonicalHubTab = 'jalur' | 'kapsul' | 'terhubung';
type HubSubTab = 'pengaturan' | 'tautan' | 'templat';
type LivePreviewMode = 'capsule' | 'checkout' | 'wa';

function normalizeHubTab(tab?: WaCheckoutHubTab): CanonicalHubTab {
  if (tab === 'kapsul') return 'kapsul';
  if (tab === 'terhubung') return 'terhubung';
  if (tab === 'wa' || tab === 'kombinasi') return 'kapsul';
  return 'jalur';
}

function inferWaPurpose(
  purpose?: 'belanja' | 'konsultasi',
  fnType?: WhatsappTemplateType
): 'belanja' | 'konsultasi' {
  if (purpose === 'belanja' || purpose === 'konsultasi') return purpose;
  if (fnType === 'pesanan_baru' || fnType === 'checkout_keranjang') return 'belanja';
  return 'konsultasi';
}

const TEMPLATE_TYPES: WhatsappTemplateType[] = [
  'pesanan_baru',
  'pendaftaran',
  'booking',
  'konsultasi',
  'templat_khusus',
];

const DEFAULT_MAPPING_TYPES: WhatsappTemplateType[] = [
  'pesanan_baru',
  'pendaftaran',
  'booking',
  'konsultasi',
];

interface WaAndCheckoutPageProps {
  project: BuilderProject;
  initialTab?: WaCheckoutHubTab;
  onUpdateProject: (updater: (prev: BuilderProject) => BuilderProject) => void;
  onBackToEditor?: () => void;
  onJumpToBlock: (blockId: string) => void;
}

type CanvasEntryFilter = 'all' | 'belanja' | 'konsultasi' | 'form';

function makeLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function TrackIcon({ trackId, className = 'w-4 h-4' }: { trackId: CheckoutTrackId; className?: string }) {
  switch (trackId) {
    case 'belanja_fisik':
      return <ShoppingBag className={className} />;
    case 'kuliner_fnb':
      return <Utensils className={className} />;
    case 'produk_digital':
      return <Download className={className} />;
    case 'booking_reservasi':
      return <CalendarCheck className={className} />;
    case 'konsultasi_admin':
      return <MessageCircle className={className} />;
    case 'kombinasi':
      return <Layers className={className} />;
  }
}

export function WaAndCheckoutPage({
  project,
  initialTab = 'jalur',
  onUpdateProject,
  onJumpToBlock,
}: WaAndCheckoutPageProps) {
  const [activeTab, setActiveTab] = useState<CanonicalHubTab>(() => normalizeHubTab(initialTab));
  const [subTab, setSubTab] = useState<HubSubTab>('pengaturan');
  const [previewMode, setPreviewMode] = useState<LivePreviewMode>('capsule');
  const [searchQuery, setSearchQuery] = useState('');
  const [canvasFilter, setCanvasFilter] = useState<CanvasEntryFilter>('all');
  const [selectedWaEntryId, setSelectedWaEntryId] = useState<string | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedVarGroup, setSelectedVarGroup] = useState<string>(
    WHATSAPP_VARIABLE_GROUPS[0].id
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [trackNotice, setTrackNotice] = useState<string | null>(null);
  const [previewShipIdx, setPreviewShipIdx] = useState(0);
  const [previewCheckedMap, setPreviewCheckedMap] = useState<Record<string, boolean>>({});
  const [sampleQtyMap, setSampleQtyMap] = useState<Record<string, number>>({});
  const templateTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setActiveTab(normalizeHubTab(initialTab));
  }, [initialTab]);

  const waCenter = useMemo(() => resolveWhatsappCenter(project), [project]);
  const checkout = useMemo(() => resolveGlobalCartCheckout(project), [project]);
  const consultCenter = useMemo(() => resolveGlobalConsultCenter(project), [project]);
  const combinedCenter = useMemo(() => resolveGlobalCombinedCenter(project), [project]);
  const sampleContext = useMemo(() => buildWhatsappSampleContext(waCenter), [waCenter]);

  const activeTrack: CheckoutTrackId = useMemo(() => resolveCheckoutTrack(checkout), [checkout]);
  const activeTrackMeta = useMemo(() => getCheckoutTrackMeta(activeTrack), [activeTrack]);
  const trackBtnDefaults = useMemo(() => resolveTrackPrimaryButtonDefaults(checkout), [checkout]);
  const isConsultOnly = activeTrack === 'konsultasi_admin';
  const isCombinedTrack = activeTrack === 'kombinasi';

  const currentPurpose: 'belanja' | 'konsultasi' = isConsultOnly ? 'konsultasi' : 'belanja';

  const shoppingLinks = useMemo(
    () =>
      waCenter.links.filter((l) => inferWaPurpose(l.purpose, l.functionType) === 'belanja'),
    [waCenter.links]
  );
  const consultLinks = useMemo(
    () =>
      waCenter.links.filter((l) => inferWaPurpose(l.purpose, l.functionType) === 'konsultasi'),
    [waCenter.links]
  );
  const scopedLinks = waCenter.links;

  const shoppingTemplates = useMemo(
    () =>
      waCenter.templates.filter((t) => inferWaPurpose(t.purpose, t.type) === 'belanja'),
    [waCenter.templates]
  );
  const consultTemplates = useMemo(
    () =>
      waCenter.templates.filter((t) => inferWaPurpose(t.purpose, t.type) === 'konsultasi'),
    [waCenter.templates]
  );
  const scopedTemplates = waCenter.templates;

  useEffect(() => {
    if (!scopedTemplates.some((t) => t.id === selectedTemplateId)) {
      setSelectedTemplateId(scopedTemplates[0]?.id || '');
    }
  }, [scopedTemplates, selectedTemplateId]);

  useEffect(() => {
    if (selectedLinkId && !scopedLinks.some((l) => l.id === selectedLinkId)) {
      setSelectedLinkId(scopedLinks[0]?.id || null);
    }
  }, [scopedLinks, selectedLinkId]);

  const allWaEntries = useMemo(() => extractCanvasWaItems(project), [project]);
  const consultationEntries = useMemo(
    () => allWaEntries.filter((e) => e.waCategory === 'konsultasi'),
    [allWaEntries]
  );
  const shoppingEntries = useMemo(
    () => allWaEntries.filter((e) => e.waCategory === 'belanja'),
    [allWaEntries]
  );
  const sampleItems = useMemo(() => extractSampleCartItems(project), [project]);

  const filteredCanvasEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWaEntries.filter((entry) => {
      if (canvasFilter === 'belanja' && entry.waCategory !== 'belanja') return false;
      if (canvasFilter === 'konsultasi' && entry.waCategory !== 'konsultasi') return false;
      if (canvasFilter === 'form' && entry.waKind !== 'form') return false;
      if (!q) return true;
      return (
        entry.itemName.toLowerCase().includes(q) ||
        entry.blockTypeLabel.toLowerCase().includes(q) ||
        entry.waKindLabel.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q) ||
        entry.locationLabel.toLowerCase().includes(q)
      );
    });
  }, [allWaEntries, searchQuery, canvasFilter]);

  const activePreviewWaEntry = useMemo(() => {
    if (selectedWaEntryId) {
      const found = allWaEntries.find((e) => e.entryId === selectedWaEntryId);
      if (found) return found;
    }
    return filteredCanvasEntries[0] ?? consultationEntries[0] ?? null;
  }, [selectedWaEntryId, allWaEntries, filteredCanvasEntries, consultationEntries]);

  const updateCheckout = (patch: Partial<GlobalCartCheckoutConfig>) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      return {
        ...prev,
        cartCheckout: {
          ...current,
          enabled: patch.enabled !== undefined ? patch.enabled : current.enabled,
          ...patch,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateConsultCenter = (patch: Partial<GlobalConsultCenterConfig>) => {
    onUpdateProject((prev) => {
      const currentCart = resolveGlobalCartCheckout(prev);
      const currentConsult = resolveGlobalConsultCenter(prev);
      return {
        ...prev,
        cartCheckout: {
          ...currentCart,
          consultCenter: {
            ...currentConsult,
            ...patch,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateCombinedCenter = (patch: Partial<GlobalCombinedCenterConfig>) => {
    onUpdateProject((prev) => {
      const currentCart = resolveGlobalCartCheckout(prev);
      const currentCombined = resolveGlobalCombinedCenter(prev);
      return {
        ...prev,
        cartCheckout: {
          ...currentCart,
          combinedCenter: {
            ...currentCombined,
            ...patch,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateWaCenter = (
    updater: (prev: WhatsappCenterConfig) => WhatsappCenterConfig
  ) => {
    onUpdateProject((prev) => {
      const current = resolveWhatsappCenter(prev);
      return {
        ...prev,
        whatsappCenter: {
          ...updater(current),
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateWaMain = (patch: {
    mainPhone?: string;
    businessName?: string;
    businessInfo?: string;
  }) => {
    updateWaCenter((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  // --- Daftar Tautan WA CRUD (dipisah fungsi Belanja vs Konsultasi) ---
  const handleAddWaLink = (purpose: 'belanja' | 'konsultasi' = currentPurpose) => {
    const id = makeLocalId('wa_link');
    const isShop = purpose === 'belanja';
    const fnType: WhatsappTemplateType = isShop ? 'pesanan_baru' : 'konsultasi';
    const nextItem: WhatsappLinkItem = {
      id,
      name: isShop
        ? `Tautan Order Belanja ${shoppingLinks.length + 1}`
        : `Tautan Konsultasi ${consultLinks.length + 1}`,
      functionType: fnType,
      purpose,
      phone: isShop ? checkout.whatsappNumber || waCenter.mainPhone || '' : waCenter.mainPhone || '',
      templateId:
        waCenter.defaultTemplateByType[fnType] ||
        (isShop ? shoppingTemplates[0]?.id : consultTemplates[0]?.id) ||
        waCenter.templates[0]?.id,
      active: true,
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      links: [...prev.links, nextItem],
    }));
    setSelectedLinkId(id);
  };

  const handleUpdateWaLink = (id: string, patch: Partial<WhatsappLinkItem>) => {
    updateWaCenter((prev) => ({
      ...prev,
      links: prev.links.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item
      ),
    }));
  };

  const handleDuplicateWaLink = (link: WhatsappLinkItem) => {
    const id = makeLocalId('wa_link');
    updateWaCenter((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        {
          ...link,
          id,
          name: `${link.name} (Salinan)`,
          updatedAt: Date.now(),
        },
      ],
    }));
    setSelectedLinkId(id);
  };

  const handleDeleteWaLink = (id: string) => {
    updateWaCenter((prev) => ({
      ...prev,
      links: prev.links.filter((l) => l.id !== id),
    }));
  };

  const handleCopyWaLinkUrl = async (id: string, url: string) => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedLinkId(id);
      window.setTimeout(() => setCopiedLinkId((cur) => (cur === id ? null : cur)), 1800);
    }
  };

  // --- Pembuat Templat CRUD (dipisah fungsi Belanja vs Konsultasi) ---
  const activeTemplate = useMemo(
    () =>
      scopedTemplates.find((t) => t.id === selectedTemplateId) ||
      scopedTemplates[0] ||
      null,
    [scopedTemplates, selectedTemplateId]
  );

  const activeVarGroupObj = useMemo(
    () =>
      WHATSAPP_VARIABLE_GROUPS.find((g) => g.id === selectedVarGroup) ||
      WHATSAPP_VARIABLE_GROUPS[0],
    [selectedVarGroup]
  );

  const activePreviewLink = useMemo(() => {
    if (selectedLinkId) {
      const found = scopedLinks.find((l) => l.id === selectedLinkId);
      if (found) return found;
    }
    return scopedLinks[0] || null;
  }, [selectedLinkId, scopedLinks]);

  const activeLinkPreviewData = useMemo(() => {
    if (!activePreviewLink) return null;
    const tpl =
      waCenter.templates.find((t) => t.id === activePreviewLink.templateId) ||
      waCenter.templates.find(
        (t) => t.id === waCenter.defaultTemplateByType[activePreviewLink.functionType]
      );
    const message = renderWhatsappTemplate(
      activePreviewLink.customMessage?.trim() || tpl?.body || '',
      sampleContext,
      { useSampleFallback: true }
    );
    const phone = normalizeWhatsappNumber(activePreviewLink.phone || waCenter.mainPhone);
    return {
      link: activePreviewLink,
      phone,
      message,
      url: buildWaMeUrl(activePreviewLink.phone || waCenter.mainPhone, message),
    };
  }, [activePreviewLink, waCenter, sampleContext]);

  const renderedActiveTemplatePreview = useMemo(() => {
    if (!activeTemplate) return '';
    return renderWhatsappTemplate(activeTemplate.body, sampleContext, {
      useSampleFallback: true,
    });
  }, [activeTemplate, sampleContext]);

  const handleAddTemplate = (purpose: 'belanja' | 'konsultasi' = currentPurpose) => {
    const id = makeLocalId('wa_tpl');
    const isShop = purpose === 'belanja';
    const nextTpl: WhatsappTemplate = {
      id,
      name: isShop
        ? `Templat Order Belanja ${shoppingTemplates.length + 1}`
        : `Templat Konsultasi ${consultTemplates.length + 1}`,
      type: isShop ? 'pesanan_baru' : 'konsultasi',
      purpose,
      body: isShop
        ? 'Halo *{{nama_usaha}}* 🛍️\nSaya ingin memesan:\n• Produk: *{{nama_produk}}*\n• Harga: {{harga_produk}}\nMohon info total dan pembayaran.'
        : 'Halo Admin *{{nama_usaha}}* 👋\nSaya ingin berkonsultasi mengenai *{{nama_produk}}*.\nMohon dibantu ya.',
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      templates: [...prev.templates, nextTpl],
    }));
    setSelectedTemplateId(id);
  };

  const handleDuplicateTemplate = (tpl: WhatsappTemplate) => {
    const id = makeLocalId('wa_tpl');
    const copy: WhatsappTemplate = {
      ...tpl,
      id,
      name: `${tpl.name} (Salinan)`,
      isDefault: false,
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      templates: [...prev.templates, copy],
    }));
    setSelectedTemplateId(id);
  };

  const handleUpdateTemplate = (id: string, patch: Partial<WhatsappTemplate>) => {
    updateWaCenter((prev) => ({
      ...prev,
      templates: prev.templates.map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t
      ),
    }));
  };

  const handleDeleteTemplate = (id: string) => {
    if (waCenter.templates.length <= 1) return;
    updateWaCenter((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== id),
    }));
  };

  const applyFormatToActiveTemplate = (action: WhatsappFormatAction) => {
    if (!activeTemplate) return;
    const el = templateTextareaRef.current;
    const start = el ? el.selectionStart : activeTemplate.body.length;
    const end = el ? el.selectionEnd : activeTemplate.body.length;
    const { nextText, nextCursor } = applyWhatsappFormat(activeTemplate.body, start, end, action);
    handleUpdateTemplate(activeTemplate.id, { body: nextText });
    window.requestAnimationFrame(() => {
      if (templateTextareaRef.current) {
        templateTextareaRef.current.focus();
        templateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const insertSnippetIntoActiveTemplate = (snippet: string) => {
    if (!activeTemplate) return;
    const el = templateTextareaRef.current;
    const start = el ? el.selectionStart : activeTemplate.body.length;
    const end = el ? el.selectionEnd : activeTemplate.body.length;
    const before = activeTemplate.body.slice(0, start);
    const after = activeTemplate.body.slice(end);
    const nextText = `${before}${snippet}${after}`;
    const nextCursor = before.length + snippet.length;
    handleUpdateTemplate(activeTemplate.id, { body: nextText });
    window.requestAnimationFrame(() => {
      if (templateTextareaRef.current) {
        templateTextareaRef.current.focus();
        templateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleSelectTrack = (trackId: CheckoutTrackId) => {
    const meta = getCheckoutTrackMeta(trackId);
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const next = applyCheckoutTrackPreset(current, trackId, prev);
      return {
        ...prev,
        cartCheckout: next,
      };
    });
    setPreviewShipIdx(0);
    setTrackNotice(
      `Jalur aktif diubah ke "${meta.title}". Nomor WA dan nama toko Anda tetap terjaga.`
    );
    window.setTimeout(() => setTrackNotice(null), 3600);
  };

  const handleSyncAllWaToCenter = () => {
    const target = (checkout.whatsappNumber || '').trim() || waCenter.mainPhone.trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Utama terlebih dahulu sebelum menyamakan semua komponen.');
      return;
    }
    onUpdateProject((prev) => {
      const synced = syncAllWaNumbersToMain(prev, target);
      const curCart = resolveGlobalCartCheckout(synced);
      const curConsult = resolveGlobalConsultCenter(synced);
      const curWa = resolveWhatsappCenter(synced);
      return {
        ...synced,
        whatsappCenter: {
          ...curWa,
          mainPhone: curWa.mainPhone?.trim() ? curWa.mainPhone : target,
          updatedAt: Date.now(),
        },
        cartCheckout: {
          ...curCart,
          whatsappNumber: curCart.whatsappNumber?.trim() ? curCart.whatsappNumber : target,
          consultCenter: {
            ...curConsult,
            whatsappNumber: curConsult.whatsappNumber?.trim() ? curConsult.whatsappNumber : target,
          },
          updatedAt: Date.now(),
        },
      };
    });
    setSyncNotice(`Semua tombol & item WA di kanvas disamakan ke +${normalizeWhatsappNumber(target)}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleSyncConsultationWa = () => {
    const target = waCenter.mainPhone.trim() || (checkout.whatsappNumber || '').trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Konsultasi terlebih dahulu.');
      return;
    }
    onUpdateProject((prev) => syncConsultationWaNumbers(prev, target));
    setSyncNotice(`Semua item konsultasi & ikon WA disamakan ke +${normalizeWhatsappNumber(target)}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleSyncShoppingWa = () => {
    const target = (checkout.whatsappNumber || '').trim() || waCenter.mainPhone.trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Tujuan Belanja terlebih dahulu.');
      return;
    }
    onUpdateProject((prev) => syncShoppingWaNumbers(prev, target));
    setSyncNotice(`Semua komponen belanja disamakan ke +${normalizeWhatsappNumber(target)}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const updateWaEntry = (entry: CanvasWaItemEntry, patch: Partial<BlockContent>) => {
    onUpdateProject((prev) => applyBlockWaPatch(prev, entry.blockId, patch));
  };

  const updateRawWaUrlEntry = (entry: CanvasWaItemEntry, nextPhone: string, nextMsg: string) => {
    const url = buildWaMeUrl(nextPhone || waCenter.mainPhone, nextMsg);
    if (entry.socialLinkId) {
      onUpdateProject((prev) => applySocialWaPatch(prev, entry.blockId, entry.socialLinkId!, url));
      return;
    }
    const targetField = entry.phoneField === 'actionUrl' ? 'actionUrl' : 'url';
    updateWaEntry(entry, { [targetField]: url });
  };

  const customerFields = checkout.customerFields ?? [];
  const shippingOptions = checkout.shippingOptions ?? cloneDefaultCatalogShippingOptions();
  const shippingSectionTitle = checkout.shippingSectionTitle ?? 'Opsi Pengiriman / Layanan';
  const enabledShippingOpts = shippingOptions.filter((o) => o.enabled !== false);
  const safeShipIdx = Math.min(previewShipIdx, Math.max(0, enabledShippingOpts.length - 1));
  const activePreviewShipOpt = enabledShippingOpts[safeShipIdx] ?? null;

  const previewCartLines = sampleItems.map((it) => {
    const qty = sampleQtyMap[it.id] ?? 1;
    return { ...it, qty };
  });
  const previewTotalCount = previewCartLines.reduce((s, it) => s + it.qty, 0);
  const previewTotalAmount = previewCartLines.reduce((s, it) => s + it.unitPrice * it.qty, 0);

  const checkoutEffectivePhone =
    checkout.whatsappNumber?.trim() || waCenter.mainPhone?.trim() || '6281234567890';

  const activePreviewNotes = useMemo(() => {
    if (!activePreviewShipOpt) return [];
    return resolveShippingOptionNotes(activePreviewShipOpt)
      .map((n) => ({
        ...n,
        items: n.items.map((it) => it.trim()).filter(Boolean),
      }))
      .filter((n) => n.items.length > 0);
  }, [activePreviewShipOpt]);

  const checkoutPreviewWaMessage = useMemo(() => {
    const activeChecks = activePreviewShipOpt
      ? resolveShippingOptionChecklistItems(activePreviewShipOpt)
      : [];
    return buildWhatsappOrderMessage({
      storeName: checkout.storeName?.trim() || project.title,
      intro: checkout.whatsappIntro,
      items: previewCartLines
        .filter((it) => it.qty > 0)
        .map((it) => ({
          title: it.title,
          priceText: it.price,
          unitPrice: it.unitPrice,
          qty: it.qty,
        })),
      customer: {
        ...(checkout.askCustomerInfo !== false
          ? {
              customFields: customerFields.map((f) => ({
                label: f.label,
                value: f.placeholder?.replace(/^Contoh:\s*/i, '') || `Contoh ${f.label}`,
              })),
            }
          : {}),
        ...(checkout.shippingEnabled !== false && activePreviewShipOpt
          ? {
              shippingMethod: activePreviewShipOpt.id,
              shippingOptionNumber: safeShipIdx + 1,
              shippingOptionLabel: activePreviewShipOpt.label,
              arrivalTimeLabel: activePreviewShipOpt.askArrivalTime
                ? activePreviewShipOpt.arrivalTimeLabel || 'Waktu'
                : undefined,
              arrivalTime: activePreviewShipOpt.askArrivalTime ? '18:30 WIB' : undefined,
              guestCountLabel: activePreviewShipOpt.askGuestCount
                ? activePreviewShipOpt.guestCountLabel || 'Jumlah Orang'
                : undefined,
              guestCount: activePreviewShipOpt.askGuestCount ? '2 orang' : undefined,
              checklistCheckedItems:
                activePreviewShipOpt.checklistEnabled && activeChecks.length > 0
                  ? activeChecks
                  : undefined,
              shippingNotes: activePreviewNotes,
            }
          : {}),
      },
    });
  }, [
    checkout.storeName,
    checkout.whatsappIntro,
    checkout.askCustomerInfo,
    checkout.shippingEnabled,
    project.title,
    previewCartLines,
    customerFields,
    activePreviewShipOpt,
    activePreviewNotes,
    safeShipIdx,
  ]);

  const itemWaPreview = useMemo(() => {
    if (!activePreviewWaEntry) return null;
    return buildPreviewWaMessageForItem(activePreviewWaEntry, waCenter.mainPhone);
  }, [activePreviewWaEntry, waCenter.mainPhone]);

  const handleTabSwitch = (next: CanonicalHubTab) => {
    setActiveTab(next);
    setSubTab('pengaturan');
    if (next === 'jalur') setPreviewMode('capsule');
    else if (next === 'kapsul') setPreviewMode('checkout');
    else setPreviewMode('wa');
  };

  // Helper to sync both structured notes array and legacy noteTitle/noteText on a shipping option
  const updateOptionNotes = (
    optIdx: number,
    nextNotes: ShippingNoteGroup[]
  ) => {
    const first = nextNotes[0];
    const nextList = shippingOptions.map((o, i) =>
      i === optIdx
        ? {
            ...o,
            notes: nextNotes,
            noteTitle: first ? first.title : '',
            noteText: first ? first.items.map((x) => x.trim()).filter(Boolean).join('\n') : '',
          }
        : o
    );
    updateCheckout({ shippingOptions: nextList });
  };

  const handleAddShippingOption = () => {
    const newOpt: CatalogShippingOptionConfig = {
      id: makeLocalId('opsi'),
      enabled: true,
      label: `Pilihan Layanan ${shippingOptions.length + 1}`,
      askArrivalTime: false,
      arrivalTimeLabel: 'Waktu',
      arrivalTimePlaceholder: 'Contoh: 18:00 WIB',
      askGuestCount: false,
      guestCountLabel: 'Jumlah Orang',
      guestCountPlaceholder: 'Contoh: 2 orang',
      checklistEnabled: false,
      checklistItems: [],
      checklistText: '',
      noteTitle: 'Catatan:',
      noteText: '',
      notes: [
        {
          id: makeLocalId('note'),
          title: 'Catatan:',
          items: [''],
        },
      ],
    };
    updateCheckout({ shippingOptions: [...shippingOptions, newOpt] });
  };

  const handleDeleteShippingOption = (optIdx: number) => {
    const next = shippingOptions.filter((_, i) => i !== optIdx);
    updateCheckout({ shippingOptions: next });
    if (previewShipIdx >= next.length) {
      setPreviewShipIdx(Math.max(0, next.length - 1));
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F0F5FA] overflow-hidden min-h-0">
      {/* Main 2-column workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* LEFT COLUMN — IDEA-style settings stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-w-0">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* Page Header Card — Clean 3-Tab Pusat Pesanan & WA */}
            <div className="bg-white rounded-2xl border border-[#DCE5EF] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#17243D] text-white flex items-center justify-center shrink-0">
                    <TrackIcon trackId={activeTrack} className="w-5 h-5 text-[#00C98A]" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-base font-bold text-[#17243D] tracking-tight truncate">
                      Pusat Pesanan &amp; WhatsApp
                    </h1>
                    <p className="text-xs text-[#8FA4BF] mt-0.5 truncate">
                      Jalur aktif: <span className="font-semibold text-[#17243D]">{activeTrackMeta.title}</span>
                      {' · '}
                      {allWaEntries.length} titik terhubung di kanvas
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSyncAllWaToCenter}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECFDF6] hover:bg-[#D1FAE5] border border-[#00C98A]/40 text-[#059669] text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Samakan Semua WA</span>
                </button>
              </div>

              {/* Single Flow Ribbon */}
              <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FBFE] border border-[#DCE5EF] text-[11px] font-medium text-[#51637D]">
                <span className="font-bold text-[#17243D]">Alur:</span>
                <span>Pusat WA &amp; Keranjang</span>
                <ArrowRight className="w-3 h-3 text-[#8FA4BF]" />
                <span>Tombol di Kanvas</span>
                <ArrowRight className="w-3 h-3 text-[#8FA4BF]" />
                <span className="font-semibold text-[#00A873]">Kapsul Melayang</span>
                <ArrowRight className="w-3 h-3 text-[#8FA4BF]" />
                <span>Halaman Checkout</span>
                <ArrowRight className="w-3 h-3 text-[#8FA4BF]" />
                <span className="font-semibold text-[#17243D]">Pesan WA</span>
              </div>

              {syncNotice && (
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#ECFDF6] border border-[#00C98A]/40 text-[#17243D] text-xs font-medium">
                  <Check className="w-4 h-4 text-[#00A873] shrink-0" />
                  <span>{syncNotice}</span>
                </div>
              )}

              {/* 3 Main Tabs */}
              <div className="pt-3 border-t border-[#DCE5EF] flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] gap-1">
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('jalur')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'jalur'
                        ? 'bg-[#17243D] text-white shadow-2xs'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    <Zap
                      className={`w-3.5 h-3.5 ${
                        activeTab === 'jalur' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                      }`}
                    />
                    <span>Jalur Checkout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('kapsul')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'kapsul'
                        ? 'bg-[#17243D] text-white shadow-2xs'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    <ShoppingCart
                      className={`w-3.5 h-3.5 ${
                        activeTab === 'kapsul' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                      }`}
                    />
                    <span>Kapsul &amp; Checkout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('terhubung')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'terhubung'
                        ? 'bg-[#17243D] text-white shadow-2xs'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    <Layers
                      className={`w-3.5 h-3.5 ${
                        activeTab === 'terhubung' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                      }`}
                    />
                    <span>Terhubung di Kanvas ({allWaEntries.length})</span>
                  </button>
                </div>

                <div className="text-[11px] text-[#8FA4BF] font-medium">
                  {activeTrackMeta.supportsActionMode
                    ? trackBtnDefaults.actionMode === 'direct_checkout'
                      ? 'Mode: Langsung Checkout'
                      : 'Mode: Keranjang Mengambang'
                    : 'Mode: Tanya Admin WA'}
                </div>
              </div>

              {/* Sub-tab khusus Tab 2 (Kapsul & Checkout): Pengaturan | Daftar Tautan WA | Templat Pesan WA */}
              {activeTab === 'kapsul' && (
                <div className="pt-2 border-t border-[#EFF4F9] flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubTab('pengaturan');
                      setPreviewMode('checkout');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      subTab === 'pengaturan'
                        ? 'bg-[#ECFDF6] text-[#059669] border border-[#00C98A]/40'
                        : 'bg-[#F8FBFE] text-[#51637D] border border-[#DCE5EF] hover:text-[#17243D]'
                    }`}
                  >
                    <span>Kapsul &amp; Form Checkout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubTab('tautan');
                      setPreviewMode('wa');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      subTab === 'tautan'
                        ? 'bg-[#ECFDF6] text-[#059669] border border-[#00C98A]/40'
                        : 'bg-[#F8FBFE] text-[#51637D] border border-[#DCE5EF] hover:text-[#17243D]'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Daftar Tautan WA ({scopedLinks.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubTab('templat');
                      setPreviewMode('wa');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      subTab === 'templat'
                        ? 'bg-[#ECFDF6] text-[#059669] border border-[#00C98A]/40'
                        : 'bg-[#F8FBFE] text-[#51637D] border border-[#DCE5EF] hover:text-[#17243D]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Templat Pesan WA ({scopedTemplates.length})</span>
                  </button>
                </div>
              )}
            </div>

            {activeTab === 'jalur' ? (
              <>
                {/* 6 Universal Checkout Tracks */}
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                  <div className="pb-3 border-b border-[#DCE5EF]">
                    <h2 className="text-sm font-bold text-[#17243D]">
                      Pilih Jalur Checkout Usaha Anda (6 Jalur Universal)
                    </h2>
                    <p className="text-xs text-[#8FA4BF] mt-0.5 leading-relaxed">
                      Satu klik langsung menyesuaikan Kapsul Melayang, kolom form, opsi pengiriman/layanan, dan label tombol otomatis di semua kartu produk. Nomor WA dan nama toko tetap aman.
                    </p>
                  </div>

                  {trackNotice && (
                    <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#ECFDF6] border border-[#00C98A]/40 text-[#17243D] text-xs font-medium">
                      <Check className="w-4 h-4 text-[#00A873] shrink-0" />
                      <span>{trackNotice}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CHECKOUT_TRACKS.map((track) => {
                      const isActive = activeTrack === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handleSelectTrack(track.id)}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                            isActive
                              ? 'border-[#00C98A] bg-[#ECFDF6]/60 ring-2 ring-[#00C98A]/20'
                              : 'border-[#DCE5EF] bg-white hover:border-[#8FA4BF] hover:bg-[#F8FBFE]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isActive
                                    ? 'bg-[#17243D] text-[#00C98A]'
                                    : 'bg-[#F0F5FA] text-[#51637D]'
                                }`}
                              >
                                <TrackIcon trackId={track.id} className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#17243D] truncate">
                                  {track.title}
                                </div>
                                <div className="text-[10.5px] font-medium text-[#00A873]">
                                  {track.capsuleKind === 'combined'
                                    ? 'Kapsul Ganda (Keranjang + WA)'
                                    : track.capsuleKind === 'consult'
                                    ? 'Kapsul Tanya Admin WA'
                                    : 'Kapsul Keranjang Mengambang'}
                                </div>
                              </div>
                            </div>
                            {isActive && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00C98A] text-white text-[10px] font-bold shrink-0">
                                <Check className="w-3 h-3" />
                                Aktif
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#51637D] leading-relaxed">
                            {track.description}
                          </p>
                          <div className="text-[10.5px] text-[#8FA4BF] pt-1 border-t border-[#EFF4F9]">
                            Cocok untuk: {track.suitableFor}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Action Mode Selector (Cart vs Direct Checkout) */}
                {activeTrackMeta.supportsActionMode && (
                  <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-3.5">
                    <div className="pb-3 border-b border-[#DCE5EF]">
                      <h3 className="text-sm font-bold text-[#17243D]">
                        Perilaku Tombol Utama di Kartu Produk
                      </h3>
                      <p className="text-xs text-[#8FA4BF] mt-0.5">
                        Atur apa yang terjadi saat pengunjung menekan tombol utama pada kartu produk atau katalog.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          {
                            id: 'cart' as CheckoutActionMode,
                            title: 'Masuk Keranjang Mengambang',
                            desc: 'Pembeli bisa kumpulkan beberapa item di Kapsul Melayang, lalu checkout sekaligus.',
                            sampleBtn: activeTrackMeta.primaryButtonLabelCart,
                          },
                          {
                            id: 'direct_checkout' as CheckoutActionMode,
                            title: 'Langsung Buka Halaman Checkout',
                            desc: 'Klik tombol pada kartu langsung membuka halaman isi data & kirim WA tanpa langkah tambahan.',
                            sampleBtn: activeTrackMeta.primaryButtonLabelDirect,
                          },
                        ] as const
                      ).map((opt) => {
                        const selected = trackBtnDefaults.actionMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateCheckout({ checkoutActionMode: opt.id })}
                            className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                              selected
                                ? 'border-[#00C98A] bg-[#ECFDF6]/60'
                                : 'border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#8FA4BF]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#17243D]">{opt.title}</span>
                              {selected && <Check className="w-4 h-4 text-[#00A873] shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#51637D] leading-relaxed">{opt.desc}</p>
                            <div className="text-[10.5px] font-semibold text-[#00A873]">
                              Label otomatis: &ldquo;{opt.sampleBtn}&rdquo;
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Identitas Toko & Nomor WA Pusat */}
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                  <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#17243D]">
                        Identitas Usaha &amp; Nomor WhatsApp Pusat
                      </h3>
                      <p className="text-xs text-[#8FA4BF] mt-0.5">
                        Dipakai otomatis oleh semua kartu produk, keranjang mengambang, halaman checkout, dan tombol WA.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabSwitch('kapsul')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17243D] hover:bg-[#223557] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <span>Atur Kapsul &amp; Form</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#00C98A]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                        Nama Toko / Usaha
                      </label>
                      <input
                        type="text"
                        value={checkout.storeName ?? project.title}
                        onChange={(e) => {
                          updateCheckout({ storeName: e.target.value });
                          updateWaMain({ businessName: e.target.value });
                        }}
                        placeholder={project.title}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                        Nomor WhatsApp Utama (Checkout &amp; Order)
                      </label>
                      <input
                        type="text"
                        value={checkout.whatsappNumber ?? ''}
                        placeholder={
                          waCenter.mainPhone
                            ? `Kosong = ikut WA CS (${waCenter.mainPhone})`
                            : '6281234567890'
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCheckout({ whatsappNumber: val });
                          if (!waCenter.mainPhone.trim()) {
                            updateWaMain({ mainPhone: val });
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                        Nomor WA Konsultasi / Admin CS (Opsional Terpisah)
                      </label>
                      <input
                        type="text"
                        value={waCenter.mainPhone}
                        placeholder="6281234567890"
                        onChange={(e) => updateWaMain({ mainPhone: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                        Jam Operasional / Info Singkat Usaha
                      </label>
                      <input
                        type="text"
                        value={waCenter.businessInfo || ''}
                        onChange={(e) => updateWaMain({ businessInfo: e.target.value })}
                        placeholder="Contoh: Buka Senin–Minggu 08.00–21.00 WIB"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                  </div>
                </section>
              </>
            ) : activeTab === 'terhubung' ? (
              <>
                {/* TAB 3: TERHUBUNG DI KANVAS (Unified Shopping + Consult + Forms + Fix Klik) */}
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                  <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#17243D]">
                        Semua Komponen Terhubung di Kanvas ({allWaEntries.length})
                      </h2>
                      <p className="text-xs text-[#8FA4BF] mt-0.5">
                        {shoppingEntries.length} komponen belanja/kartu · {consultationEntries.length} tombol konsultasi, ikon WA &amp; formulir.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {shoppingEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSyncShoppingWa}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#ECFDF6] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3 text-[#00A873]" />
                          <span>Samakan WA Belanja</span>
                        </button>
                      )}
                      {consultationEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSyncConsultationWa}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#ECFDF6] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3 text-[#00A873]" />
                          <span>Samakan WA Konsultasi</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Search & Filter */}
                  {allWaEntries.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari kartu produk, katalog, tombol WA, atau formulir..."
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A] focus:bg-white"
                        />
                      </div>
                      <div className="inline-flex items-center gap-1 bg-[#F0F5FA] p-1 rounded-xl border border-[#DCE5EF]">
                        {(
                          [
                            { id: 'all', label: `Semua (${allWaEntries.length})` },
                            { id: 'belanja', label: `Belanja (${shoppingEntries.length})` },
                            { id: 'konsultasi', label: `Konsultasi (${consultationEntries.length})` },
                            { id: 'form', label: 'Formulir' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setCanvasFilter(f.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              canvasFilter === f.id
                                ? 'bg-[#17243D] text-white'
                                : 'text-[#51637D] hover:bg-white'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredCanvasEntries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-8 text-center space-y-2">
                      <Layers className="w-7 h-7 text-[#8FA4BF] mx-auto" />
                      <div className="text-sm font-bold text-[#17243D]">
                        {allWaEntries.length === 0
                          ? 'Belum ada kartu produk, tombol WA, atau formulir di kanvas'
                          : 'Tidak ada komponen yang cocok dengan pencarian'}
                      </div>
                      <p className="text-xs text-[#8FA4BF] max-w-md mx-auto leading-relaxed">
                        {allWaEntries.length === 0
                          ? 'Tambahkan Kartu Produk, Katalog, Slider, Tombol WA, atau Formulir di Editor agar otomatis terhubung dan bisa dikelola dari sini.'
                          : 'Coba ubah kata kunci pencarian atau pilih filter Semua.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredCanvasEntries.map((entry) => {
                        const isSelectedPreview = activePreviewWaEntry?.entryId === entry.entryId;
                        const isShopping = entry.waCategory === 'belanja';
                        const refPhone = isShopping
                          ? checkoutEffectivePhone
                          : waCenter.mainPhone || checkoutEffectivePhone;
                        const followsMain =
                          !entry.phone.trim() ||
                          (refPhone.trim() !== '' &&
                            normalizeWhatsappNumber(entry.phone) ===
                              normalizeWhatsappNumber(refPhone));
                        const usesGlobalTrack =
                          isShopping && entry.waKind !== 'mix_wa' && checkout.enabled;

                        return (
                          <div
                            key={entry.entryId}
                            onClick={() => {
                              setSelectedWaEntryId(entry.entryId);
                              setPreviewMode('wa');
                            }}
                            className={`rounded-xl border p-4 transition-colors space-y-3 cursor-pointer ${
                              isSelectedPreview
                                ? 'border-[#00C98A] bg-[#ECFDF6]/30 ring-2 ring-[#00C98A]/15'
                                : 'border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#8FA4BF]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-bold text-[#17243D] truncate">
                                    {entry.itemName}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                      isShopping
                                        ? 'bg-[#ECFDF6] text-[#059669] border-[#00C98A]/30'
                                        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]/50'
                                    }`}
                                  >
                                    {usesGlobalTrack
                                      ? `Ikut Jalur: ${activeTrackMeta.shortTitle}`
                                      : isShopping
                                      ? 'Order Langsung'
                                      : 'Konsultasi / WA'}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#51637D] mt-0.5">
                                  <span className="font-semibold text-[#00A873]">
                                    {entry.waKindLabel}
                                  </span>
                                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                                  <span>{entry.blockTypeLabel}</span>
                                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                                  <span className="text-[#8FA4BF]">{entry.locationLabel}</span>
                                </div>
                              </div>

                              <div
                                className="flex items-center gap-2 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {entry.enabledField && (
                                  <ToggleSwitch
                                    checked={entry.enabled}
                                    onChange={(val) =>
                                      updateWaEntry(entry, { [entry.enabledField!]: val })
                                    }
                                    label={`Aktifkan ${entry.waKindLabel}`}
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => onJumpToBlock(entry.blockId)}
                                  title="Buka dan sorot komponen ini di Editor"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
                                >
                                  <span>Edit di Kanvas</span>
                                  <ExternalLink className="w-3 h-3 text-[#8FA4BF]" />
                                </button>
                              </div>
                            </div>

                            {!usesGlobalTrack && (
                              <div
                                className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#DCE5EF]/70 ${
                                  !entry.enabled ? 'opacity-50' : ''
                                }`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {entry.labelField && (
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                                      Teks Tombol
                                    </label>
                                    <input
                                      type="text"
                                      value={entry.label}
                                      onChange={(e) =>
                                        updateWaEntry(entry, {
                                          [entry.labelField!]: e.target.value,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                  </div>
                                )}

                                <div className={entry.labelField ? '' : 'sm:col-span-2'}>
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="text-[11px] font-semibold text-[#51637D]">
                                      Nomor WhatsApp Tujuan
                                    </label>
                                    <span
                                      className={`text-[10px] font-semibold ${
                                        followsMain ? 'text-[#00A873]' : 'text-amber-600'
                                      }`}
                                    >
                                      {followsMain ? 'Ikut WA Pusat' : 'Nomor Khusus'}
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    value={entry.phone}
                                    placeholder={
                                      refPhone ? `Ikut WA Pusat (${refPhone})` : '6281234567890'
                                    }
                                    onChange={(e) => {
                                      const nextPhone = e.target.value;
                                      if (entry.usesRawUrl) {
                                        updateRawWaUrlEntry(entry, nextPhone, entry.message);
                                      } else {
                                        updateWaEntry(entry, { [entry.phoneField]: nextPhone });
                                      }
                                    }}
                                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] tabular-nums"
                                  />
                                </div>

                                {entry.messageField && (
                                  <div className="sm:col-span-2">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                      <label className="text-[11px] font-semibold text-[#51637D]">
                                        Pesan WhatsApp Otomatis
                                      </label>
                                      {entry.supportsPlaceholder && (
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateWaEntry(entry, {
                                                [entry.messageField!]: `${
                                                  entry.message || entry.defaultMessage
                                                } {produk}`.trim(),
                                              })
                                            }
                                            className="px-2 py-0.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10px] font-mono font-semibold text-[#17243D] cursor-pointer"
                                          >
                                            + {'{produk}'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateWaEntry(entry, {
                                                [entry.messageField!]: `${
                                                  entry.message || entry.defaultMessage
                                                } {harga}`.trim(),
                                              })
                                            }
                                            className="px-2 py-0.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10px] font-mono font-semibold text-[#17243D] cursor-pointer"
                                          >
                                            + {'{harga}'}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={entry.message}
                                      placeholder={entry.defaultMessage}
                                      onChange={(e) => {
                                        const nextMsg = e.target.value;
                                        if (entry.usesRawUrl) {
                                          updateRawWaUrlEntry(entry, entry.phone, nextMsg);
                                        } else {
                                          updateWaEntry(entry, { [entry.messageField!]: nextMsg });
                                        }
                                      }}
                                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            ) : subTab === 'tautan' ? (
              <>
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                  <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#17243D]">
                        {currentPurpose === 'belanja'
                          ? 'Daftar Tautan WA Belanja & Pemesanan'
                          : 'Daftar Tautan WA Konsultasi & Tanya Admin'}
                      </h2>
                      <p className="text-xs text-[#8FA4BF] mt-0.5">
                        {currentPurpose === 'belanja'
                          ? 'Tautan cepat khusus untuk pemesanan produk, katalog, dan promo belanja.'
                          : 'Tautan cepat khusus untuk konsultasi, tanya admin, booking, atau pendaftaran.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddWaLink(currentPurpose)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Tambah Tautan {currentPurpose === 'belanja' ? 'Belanja' : 'Konsultasi'}
                      </span>
                    </button>
                  </div>

                  {scopedLinks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-8 text-center space-y-2">
                      <Link2 className="w-6 h-6 text-[#8FA4BF] mx-auto" />
                      <div className="text-xs font-bold text-[#17243D]">
                        Belum ada tautan {currentPurpose === 'belanja' ? 'belanja' : 'konsultasi'} tersimpan
                      </div>
                      <p className="text-[11px] text-[#8FA4BF] max-w-md mx-auto">
                        Klik tombol Tambah di atas untuk membuat tautan WA khusus {currentPurpose === 'belanja' ? 'pemesanan produk' : 'tanya admin & konsultasi'}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {scopedLinks.map((lk) => {
                        const isSelected = activePreviewLink?.id === lk.id;
                        const chosenTpl =
                          waCenter.templates.find((t) => t.id === lk.templateId) ||
                          waCenter.templates.find(
                            (t) => t.id === waCenter.defaultTemplateByType[lk.functionType]
                          );
                        const previewText = renderWhatsappTemplate(
                          lk.customMessage?.trim() || chosenTpl?.body || '',
                          sampleContext,
                          { useSampleFallback: true }
                        );
                        const previewUrl = buildWaMeUrl(lk.phone || waCenter.mainPhone, previewText);

                        return (
                          <div
                            key={lk.id}
                            onClick={() => setSelectedLinkId(lk.id)}
                            className={`p-4 rounded-xl border transition-colors space-y-3 cursor-pointer ${
                              isSelected
                                ? 'border-[#00C98A] bg-[#ECFDF6]/30 ring-2 ring-[#00C98A]/15'
                                : 'border-[#DCE5EF] bg-[#FAFBFD] hover:border-[#8FA4BF]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Link2 className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                                <span className="text-xs font-bold text-[#17243D] truncate">
                                  {lk.name}
                                </span>
                              </div>
                              <div
                                className="flex items-center gap-1.5 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => void handleCopyWaLinkUrl(lk.id, previewUrl)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                                >
                                  {copiedLinkId === lk.id ? (
                                    <Check className="w-3 h-3 text-[#00A873]" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-[#51637D]" />
                                  )}
                                  <span>{copiedLinkId === lk.id ? 'Tersalin' : 'Salin Link'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateWaLink(lk.id, { active: !lk.active })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                                    lk.active
                                      ? 'bg-[#ECFDF6] border-[#00C98A]/40 text-[#059669]'
                                      : 'bg-white border-[#DCE5EF] text-[#51637D]'
                                  }`}
                                >
                                  {lk.active ? 'Aktif' : 'Tidak Aktif'}
                                </button>
                                <button
                                  type="button"
                                  title="Duplikat tautan"
                                  onClick={() => handleDuplicateWaLink(lk)}
                                  className="p-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[#51637D] hover:text-[#17243D] cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Hapus tautan"
                                  onClick={() => handleDeleteWaLink(lk.id)}
                                  className="p-1.5 rounded-lg border border-red-200 bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div
                              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Nama Tautan
                                </label>
                                <input
                                  type="text"
                                  value={lk.name}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, { name: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Fungsi
                                </label>
                                <select
                                  value={lk.functionType}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, {
                                      functionType: e.target.value as WhatsappTemplateType,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                >
                                  {TEMPLATE_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS[t]}
                                    </option>
                                  ))}
                                  {lk.functionType === 'checkout_keranjang' && (
                                    <option value="checkout_keranjang">
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS.checkout_keranjang}
                                    </option>
                                  )}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Nomor Tujuan (WA)
                                </label>
                                <input
                                  type="text"
                                  value={lk.phone}
                                  placeholder={
                                    waCenter.mainPhone
                                      ? `Ikut WA Konsultasi (${waCenter.mainPhone})`
                                      : '6281234567890'
                                  }
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, { phone: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs font-mono text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Templat Pesan
                                </label>
                                <select
                                  value={lk.templateId || ''}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, {
                                      templateId: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                >
                                  <option value="">Ikuti Bawaan Fungsi</option>
                                  {waCenter.templates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                      {tpl.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            ) : subTab === 'templat' ? (
              <>
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                  <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#17243D]">
                        {currentPurpose === 'belanja'
                          ? 'Pembuat Templat Pesan Belanja & Order'
                          : 'Pembuat Templat Pesan Konsultasi & Tanya Admin'}
                      </h2>
                      <p className="text-xs text-[#8FA4BF] mt-0.5">
                        {currentPurpose === 'belanja'
                          ? 'Susun format pesan order otomatis dengan variabel produk, harga, dan metode pembayaran.'
                          : 'Susun format pesan konsultasi, jadwal, pendaftaran, atau tanya admin secara otomatis.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddTemplate(currentPurpose)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Templat {currentPurpose === 'belanja' ? 'Belanja' : 'Konsultasi'} Baru
                      </span>
                    </button>
                  </div>

                  {/* Template Selector Pills */}
                  {scopedTemplates.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-6 text-center space-y-2">
                      <FileText className="w-6 h-6 text-[#8FA4BF] mx-auto" />
                      <div className="text-xs font-bold text-[#17243D]">
                        Belum ada templat {currentPurpose === 'belanja' ? 'belanja' : 'konsultasi'}
                      </div>
                      <p className="text-[11px] text-[#8FA4BF]">
                        Klik tombol di kanan atas untuk membuat templat khusus {currentPurpose === 'belanja' ? 'order belanja' : 'konsultasi'}.
                      </p>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {scopedTemplates.map((tpl) => {
                      const isSel = activeTemplate?.id === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          onClick={() => setSelectedTemplateId(tpl.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                            isSel
                              ? 'border-[#00C98A] bg-[#ECFDF6]/70 ring-2 ring-[#00C98A]/15'
                              : 'border-[#DCE5EF] bg-[#FAFBFD] hover:bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#17243D] truncate">
                              {tpl.name}
                            </div>
                            <div className="text-[10.5px] text-[#51637D] mt-0.5">
                              {WHATSAPP_TEMPLATE_TYPE_LABELS[tpl.type]}
                            </div>
                          </div>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              title="Duplikat templat"
                              onClick={() => handleDuplicateTemplate(tpl)}
                              className="p-1.5 rounded-lg hover:bg-white text-[#51637D] hover:text-[#17243D] cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            {waCenter.templates.length > 1 && (
                              <button
                                type="button"
                                title="Hapus templat"
                                onClick={() => handleDeleteTemplate(tpl.id)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}

                  {activeTemplate && (
                    <div className="pt-3 border-t border-[#DCE5EF] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#17243D] mb-1">
                            Nama Templat
                          </label>
                          <input
                            type="text"
                            value={activeTemplate.name}
                            onChange={(e) =>
                              handleUpdateTemplate(activeTemplate.id, { name: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#17243D] mb-1">
                            Jenis Templat
                          </label>
                          <select
                            value={activeTemplate.type}
                            onChange={(e) =>
                              handleUpdateTemplate(activeTemplate.id, {
                                type: e.target.value as WhatsappTemplateType,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                          >
                            {TEMPLATE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {WHATSAPP_TEMPLATE_TYPE_LABELS[t]}
                              </option>
                            ))}
                            {activeTemplate.type === 'checkout_keranjang' && (
                              <option value="checkout_keranjang">
                                {WHATSAPP_TEMPLATE_TYPE_LABELS.checkout_keranjang}
                              </option>
                            )}
                          </select>
                        </div>
                      </div>

                      {/* Formatting Toolbar */}
                      <div className="rounded-xl border border-[#DCE5EF] overflow-hidden bg-white">
                        <div className="px-2.5 py-1.5 bg-[#F8FAFC] border-b border-[#DCE5EF] flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            title="Tebal (*teks*)"
                            onClick={() => applyFormatToActiveTemplate('bold')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Bold className="w-3.5 h-3.5" />
                            <span>Tebal</span>
                          </button>
                          <button
                            type="button"
                            title="Miring (_teks_)"
                            onClick={() => applyFormatToActiveTemplate('italic')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Italic className="w-3.5 h-3.5" />
                            <span>Miring</span>
                          </button>
                          <button
                            type="button"
                            title="Coret (~teks~)"
                            onClick={() => applyFormatToActiveTemplate('strike')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Strikethrough className="w-3.5 h-3.5" />
                            <span>Coret</span>
                          </button>
                          <button
                            type="button"
                            title="Monospace (```teks```)"
                            onClick={() => applyFormatToActiveTemplate('monospace')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Code className="w-3.5 h-3.5" />
                            <span>Monospace</span>
                          </button>
                          <button
                            type="button"
                            title="Daftar Poin"
                            onClick={() => applyFormatToActiveTemplate('bullet_list')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <List className="w-3.5 h-3.5" />
                            <span>Poin</span>
                          </button>
                          <button
                            type="button"
                            title="Daftar Nomor"
                            onClick={() => applyFormatToActiveTemplate('numbered_list')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <ListOrdered className="w-3.5 h-3.5" />
                            <span>Nomor</span>
                          </button>
                          <button
                            type="button"
                            title="Baris Baru"
                            onClick={() => applyFormatToActiveTemplate('newline')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <CornerDownLeft className="w-3.5 h-3.5" />
                            <span>Baris</span>
                          </button>
                          <button
                            type="button"
                            title="Garis Pemisah"
                            onClick={() => applyFormatToActiveTemplate('divider')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                            <span>Pemisah</span>
                          </button>
                          <button
                            type="button"
                            title="Sisipkan Emoji"
                            onClick={() => setShowEmojiPicker((v) => !v)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                          >
                            <Smile className="w-3.5 h-3.5" />
                            <span>Emoji</span>
                          </button>
                        </div>

                        {showEmojiPicker && (
                          <div className="px-2.5 py-2 bg-[#FAFBFD] border-b border-[#DCE5EF] flex flex-wrap gap-1.5">
                            {WHATSAPP_EMOJI_SHORTCUTS.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  insertSnippetIntoActiveTemplate(em);
                                  setShowEmojiPicker(false);
                                }}
                                className="w-7 h-7 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-sm cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        )}

                        <textarea
                          ref={templateTextareaRef}
                          rows={6}
                          value={activeTemplate.body}
                          onChange={(e) =>
                            handleUpdateTemplate(activeTemplate.id, { body: e.target.value })
                          }
                          placeholder="Tulis templat pesan WhatsApp di sini..."
                          className="w-full p-3 text-xs font-mono text-[#17243D] outline-none resize-y leading-relaxed"
                        />
                      </div>

                      {/* Dynamic Variable Picker */}
                      <div className="p-3 rounded-xl border border-[#DCE5EF] bg-[#F8FAFC] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#17243D]">
                            Sisipkan Variabel Dinamis
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {WHATSAPP_VARIABLE_GROUPS.map((grp) => (
                              <button
                                key={grp.id}
                                type="button"
                                onClick={() => setSelectedVarGroup(grp.id)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                                  selectedVarGroup === grp.id
                                    ? 'bg-[#17243D] text-white'
                                    : 'bg-white border border-[#DCE5EF] text-[#51637D] hover:text-[#17243D]'
                                }`}
                              >
                                {grp.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeVarGroupObj.items.map((item) => (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => insertSnippetIntoActiveTemplate(item.token)}
                              className="px-2 py-1 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[11px] font-medium text-[#17243D] cursor-pointer"
                              title={`Sisipkan ${item.token}`}
                            >
                              + {item.label}{' '}
                              <span className="font-mono text-[10px] text-[#059669]">
                                {item.token}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Pengaturan Templat Bawaan per Fungsi (pelengkap dari Pengaturan Global — tanpa Checkout Keranjang agar tidak bentrok) */}
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-3">
                  <div className="pb-2.5 border-b border-[#DCE5EF]">
                    <h3 className="text-sm font-bold text-[#17243D]">
                      Templat Bawaan Berdasarkan Fungsi
                    </h3>
                    <p className="text-xs text-[#8FA4BF] mt-0.5">
                      Dipakai otomatis oleh Formulir WA atau Daftar Tautan bila belum memilih templat khusus. (Pesan Checkout Keranjang diatur terpisah di tab Belanja &amp; Keranjang.)
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {DEFAULT_MAPPING_TYPES.map((fnType) => (
                      <div key={fnType}>
                        <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                          {WHATSAPP_TEMPLATE_TYPE_LABELS[fnType]}
                        </label>
                        <select
                          value={waCenter.defaultTemplateByType[fnType] || ''}
                          onChange={(e) =>
                            updateWaCenter((prev) => ({
                              ...prev,
                              defaultTemplateByType: {
                                ...prev.defaultTemplateByType,
                                [fnType]: e.target.value || undefined,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                        >
                          <option value="">Pilih Templat</option>
                          {waCenter.templates.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            ) : isConsultOnly ? (
              <ConsultCenterSettingsPanel
                consult={consultCenter}
                onChange={updateConsultCenter}
              />
            ) : (
              <>
                {isCombinedTrack && (
                  <CombinedCenterSettingsPanel
                    combined={combinedCenter}
                    shoppingCount={shoppingEntries.length}
                    consultCount={consultationEntries.length}
                    onChange={updateCombinedCenter}
                  />
                )}

                {/* Master Global Checkout Switch */}
                <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#17243D]">
                      Pengaturan Kapsul &amp; Checkout ({activeTrackMeta.shortTitle})
                    </h2>
                    <p className="text-xs text-[#8FA4BF] mt-0.5 leading-relaxed">
                      Aktifkan agar semua komponen produk di halaman bergabung dalam 1 alur keranjang &amp; checkout WA terpadu.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={checkout.enabled}
                    onChange={(val) => updateCheckout({ enabled: val })}
                    label="Aktifkan Keranjang & Checkout Global"
                  />
                </section>

                <div className={`space-y-4 ${!checkout.enabled ? 'opacity-60' : ''}`}>
                  {/* Section A: Keranjang Mengambang */}
                  <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                    <div className="pb-3 border-b border-[#DCE5EF] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ShoppingBag className="w-4 h-4 text-[#00A873] shrink-0" />
                        <div>
                          <h3 className="text-sm font-bold text-[#17243D]">
                            Keranjang Mengambang
                          </h3>
                          <p className="text-xs text-[#8FA4BF]">
                            Bar tombol cepat di halaman untuk membuka isi keranjang.
                          </p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={checkout.floatingCartEnabled !== false}
                        onChange={(val) => updateCheckout({ floatingCartEnabled: val })}
                        label="Aktifkan Keranjang Mengambang"
                      />
                    </div>

                    {checkout.floatingCartEnabled !== false && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                            Posisi Bar Keranjang
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                            {(
                              [
                                { id: 'bottom-floating', label: 'Bawah Penuh' },
                                { id: 'bottom-docked', label: 'Menempel Bawah' },
                                { id: 'bottom-left', label: 'Kiri Bawah' },
                                { id: 'bottom-right', label: 'Kanan Bawah' },
                                { id: 'top-floating', label: 'Atas Penuh' },
                                { id: 'top-left', label: 'Kiri Atas' },
                                { id: 'top-right', label: 'Kanan Atas' },
                              ] as { id: FloatingCartPosition; label: string }[]
                            ).map((pos) => (
                              <button
                                key={pos.id}
                                type="button"
                                onClick={() => updateCheckout({ floatingCartPosition: pos.id })}
                                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                  (checkout.floatingCartPosition ?? 'bottom-floating') === pos.id
                                    ? 'bg-[#17243D] text-white border-[#17243D]'
                                    : 'bg-white text-[#51637D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                                }`}
                              >
                                {pos.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                              Teks Tombol Keranjang
                            </label>
                            <input
                              type="text"
                              value={checkout.floatingCartLabel ?? 'Lihat Keranjang'}
                              onChange={(e) => updateCheckout({ floatingCartLabel: e.target.value })}
                              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                              Warna Bar
                            </label>
                            <div className="flex items-center gap-2.5 h-[34px] px-2.5 rounded-xl border border-[#DCE5EF] bg-white">
                              <input
                                type="color"
                                value={checkout.floatingCartBg || '#059669'}
                                onChange={(e) => updateCheckout({ floatingCartBg: e.target.value })}
                                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                              />
                              <span className="text-xs font-mono text-[#51637D] uppercase">
                                {checkout.floatingCartBg || '#059669'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                          <div>
                            <div className="flex items-center justify-between text-xs font-semibold text-[#17243D] mb-1.5">
                              <span>Jarak dari Tepi</span>
                              <span className="font-mono text-[#8FA4BF]">
                                {checkout.floatingCartOffsetY ?? 16}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={checkout.floatingCartOffsetY ?? 16}
                              onChange={(e) =>
                                updateCheckout({ floatingCartOffsetY: Number(e.target.value) })
                              }
                              className="w-full accent-[#00C98A]"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 bg-[#F8FBFE] border border-[#DCE5EF] rounded-xl px-3.5 py-2.5">
                            <span className="text-xs font-medium text-[#17243D]">
                              Tampil meski keranjang kosong
                            </span>
                            <ToggleSwitch
                              checked={Boolean(checkout.floatingCartAlwaysShow)}
                              onChange={(val) => updateCheckout({ floatingCartAlwaysShow: val })}
                              label="Tampil meski kosong"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Section B: Tampilan Tombol Checkout & Pesan Pembuka WA */}
                  <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                    <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ShoppingCart className="w-4 h-4 text-[#00A873] shrink-0" />
                        <div>
                          <h3 className="text-sm font-bold text-[#17243D]">
                            Tombol Checkout &amp; Pesan Pembuka WA
                          </h3>
                          <p className="text-xs text-[#8FA4BF]">
                            Atur teks tombol kirim pesanan, warna aksen, dan kalimat pembuka pesan WhatsApp.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                          Nama Toko di Keranjang
                        </label>
                        <input
                          type="text"
                          value={checkout.storeName ?? project.title}
                          onChange={(e) => updateCheckout({ storeName: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                          No. WhatsApp Tujuan Checkout
                        </label>
                        <input
                          type="text"
                          value={checkout.whatsappNumber ?? ''}
                          placeholder={
                            waCenter.mainPhone
                              ? `Kosong = ikut WA Utama (${waCenter.mainPhone})`
                              : '6281234567890'
                          }
                          onChange={(e) => updateCheckout({ whatsappNumber: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                          Teks Tombol Kirim Pesanan
                        </label>
                        <input
                          type="text"
                          value={checkout.checkoutButtonLabel ?? 'Kirim Pesanan via WhatsApp'}
                          onChange={(e) => updateCheckout({ checkoutButtonLabel: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                          Warna Tombol WA
                        </label>
                        <div className="flex items-center gap-2.5 h-[34px] px-2.5 rounded-xl border border-[#DCE5EF] bg-white">
                          <input
                            type="color"
                            value={checkout.checkoutAccentColor || '#059669'}
                            onChange={(e) => updateCheckout({ checkoutAccentColor: e.target.value })}
                            className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                          />
                          <span className="text-xs font-mono text-[#51637D] uppercase">
                            {checkout.checkoutAccentColor || '#059669'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                        Kalimat Pembuka Pesan WA Checkout
                      </label>
                      <textarea
                        rows={2}
                        value={checkout.whatsappIntro ?? 'Halo, saya ingin memesan produk berikut:'}
                        onChange={(e) => updateCheckout({ whatsappIntro: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                  </section>

                  {/* Section C: Form Data Pemesan */}
                  <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                    <div className="pb-3 border-b border-[#DCE5EF] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="w-4 h-4 text-[#00A873] shrink-0" />
                        <div>
                          <h3 className="text-sm font-bold text-[#17243D]">Form Data Pemesan</h3>
                          <p className="text-xs text-[#8FA4BF]">
                            Kolom data pembeli yang diisi sebelum mengirim pesanan ke WhatsApp.
                          </p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={checkout.askCustomerInfo !== false}
                        onChange={(val) => updateCheckout({ askCustomerInfo: val })}
                        label="Aktifkan Form Data Pemesan"
                      />
                    </div>

                    {checkout.askCustomerInfo !== false && (
                      <div className="space-y-2.5">
                        {customerFields.map((field, idx) => (
                          <div
                            key={field.id}
                            className="p-3 rounded-xl bg-[#F8FBFE] border border-[#DCE5EF]"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                value={field.label}
                                placeholder="Label kolom"
                                onChange={(e) => {
                                  const next = customerFields.map((f, i) =>
                                    i === idx ? { ...f, label: e.target.value } : f
                                  );
                                  updateCheckout({ customerFields: next });
                                }}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] font-semibold"
                              />
                              <input
                                type="text"
                                value={field.placeholder}
                                placeholder="Placeholder bantuan"
                                onChange={(e) => {
                                  const next = customerFields.map((f, i) =>
                                    i === idx ? { ...f, placeholder: e.target.value } : f
                                  );
                                  updateCheckout({ customerFields: next });
                                }}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                              />
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={field.type}
                                  onChange={(e) => {
                                    const next = customerFields.map((f, i) =>
                                      i === idx
                                        ? {
                                            ...f,
                                            type: e.target.value as CatalogCustomerField['type'],
                                          }
                                        : f
                                    );
                                    updateCheckout({ customerFields: next });
                                  }}
                                  className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none"
                                >
                                  <option value="text">Teks</option>
                                  <option value="tel">No. HP / WA</option>
                                  <option value="textarea">Paragraf</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = customerFields.map((f, i) =>
                                      i === idx ? { ...f, required: !f.required } : f
                                    );
                                    updateCheckout({ customerFields: next });
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                    field.required
                                      ? 'bg-[#17243D] text-white border-[#17243D]'
                                      : 'bg-white text-[#51637D] border-[#DCE5EF]'
                                  }`}
                                >
                                  {field.required ? 'Wajib' : 'Opsional'}
                                </button>
                                <button
                                  type="button"
                                  aria-label="Hapus kolom"
                                  onClick={() =>
                                    updateCheckout({
                                      customerFields: customerFields.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="p-1.5 rounded-lg text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() =>
                            updateCheckout({
                              customerFields: [
                                ...customerFields,
                                {
                                  id: makeLocalId('cf'),
                                  label: 'Informasi Tambahan',
                                  placeholder: 'Masukkan informasi...',
                                  type: 'text',
                                  required: false,
                                },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Kolom Pemesan</span>
                        </button>
                      </div>
                    )}
                  </section>

                  {/* Section D: Opsi Pengiriman / Layanan (Editable title, add/delete options, add/delete checklists, multiple notes & multiple note items) */}
                  <section className="bg-white rounded-2xl border border-[#DCE5EF] p-5 space-y-4">
                    <div className="pb-3 border-b border-[#DCE5EF] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
                        <Truck className="w-4 h-4 text-[#00A873] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={shippingSectionTitle}
                              onChange={(e) =>
                                updateCheckout({ shippingSectionTitle: e.target.value })
                              }
                              aria-label="Judul bagian opsi pengiriman atau layanan"
                              placeholder="Opsi Pengiriman / Layanan"
                              className="w-full max-w-[280px] px-2.5 py-1 text-sm font-bold text-[#17243D] rounded-lg border border-transparent hover:border-[#DCE5EF] focus:border-[#00C98A] focus:bg-white bg-[#F8FBFE]/80 outline-none transition-colors"
                            />
                            <Pencil className="w-3 h-3 text-[#8FA4BF] shrink-0 pointer-events-none" />
                          </div>
                          <p className="text-xs text-[#8FA4BF] mt-0.5 pl-2.5">
                            Judul bagian bisa diganti, tambah pilihan layanan, checklist, serta banyak catatan &amp; isinya.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateCheckout({
                              shippingSectionTitle: 'Opsi Pengiriman / Layanan',
                              shippingOptions: cloneDefaultCatalogShippingOptions(),
                            })
                          }
                          title="Kembalikan opsi bawaan"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[11px] font-semibold text-[#51637D] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                        <ToggleSwitch
                          checked={checkout.shippingEnabled !== false}
                          onChange={(val) => updateCheckout({ shippingEnabled: val })}
                          label="Aktifkan Opsi Pengiriman"
                        />
                      </div>
                    </div>

                    {checkout.shippingEnabled !== false && (
                      <div className="space-y-3">
                        {shippingOptions.map((opt, idx) => {
                          const patchOpt = (patch: Partial<CatalogShippingOptionConfig>) => {
                            const next = shippingOptions.map((o, i) =>
                              i === idx ? { ...o, ...patch } : o
                            );
                            updateCheckout({ shippingOptions: next });
                          };
                          const isOn = opt.enabled !== false;
                          const checklistItems = Array.isArray(opt.checklistItems)
                            ? opt.checklistItems
                            : resolveShippingOptionChecklistItems(opt);
                          const noteGroups = resolveShippingOptionNotes(opt);

                          const setChecklistItems = (nextItems: string[]) => {
                            patchOpt({
                              checklistItems: nextItems,
                              checklistText: nextItems.filter((x) => x.trim()).join('\n'),
                            });
                          };

                          return (
                            <div
                              key={opt.id}
                              className={`p-4 rounded-xl border space-y-3 transition-colors ${
                                isOn
                                  ? 'bg-[#F8FBFE] border-[#DCE5EF]'
                                  : 'bg-[#F8FBFE]/50 border-[#EFF4F9] opacity-65'
                              }`}
                            >
                              {/* Row 1: Editable option title + active switch + delete option */}
                              <div className="flex items-center gap-2">
                                <span className="w-5 text-[11px] font-bold text-[#8FA4BF] tabular-nums shrink-0">
                                  {idx + 1}.
                                </span>
                                <input
                                  type="text"
                                  value={opt.label}
                                  placeholder="Nama pilihan layanan..."
                                  onChange={(e) => patchOpt({ label: e.target.value })}
                                  className="flex-1 px-3 py-1.5 text-xs font-bold text-[#17243D] rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                                />
                                <ToggleSwitch
                                  checked={isOn}
                                  onChange={(val) => patchOpt({ enabled: val })}
                                  label={`Aktifkan ${opt.label}`}
                                />
                                <button
                                  type="button"
                                  aria-label={`Hapus pilihan ${opt.label}`}
                                  title="Hapus pilihan ini"
                                  disabled={shippingOptions.length <= 1}
                                  onClick={() => handleDeleteShippingOption(idx)}
                                  className="p-1.5 rounded-lg text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {isOn && (
                                <div className="space-y-3 pt-1 pl-0 sm:pl-7">
                                  {/* Row 2: Option toggles */}
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#51637D]">
                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(opt.askArrivalTime)}
                                        onChange={(e) =>
                                          patchOpt({ askArrivalTime: e.target.checked })
                                        }
                                        className="w-3.5 h-3.5 rounded accent-[#00C98A] cursor-pointer"
                                      />
                                      <span>Tanya Jam / Waktu</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(opt.askGuestCount)}
                                        onChange={(e) =>
                                          patchOpt({ askGuestCount: e.target.checked })
                                        }
                                        className="w-3.5 h-3.5 rounded accent-[#00C98A] cursor-pointer"
                                      />
                                      <span>Tanya Jumlah Orang</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(opt.checklistEnabled)}
                                        onChange={(e) => {
                                          const enabledNext = e.target.checked;
                                          if (enabledNext && checklistItems.length === 0) {
                                            patchOpt({
                                              checklistEnabled: true,
                                              checklistItems: [''],
                                              checklistText: '',
                                            });
                                          } else {
                                            patchOpt({ checklistEnabled: enabledNext });
                                          }
                                        }}
                                        className="w-3.5 h-3.5 rounded accent-[#00C98A] cursor-pointer"
                                      />
                                      <span>Checklist Syarat</span>
                                    </label>
                                  </div>

                                  {/* Row 3: Dynamic Checklist Editor (Add / Edit / Delete individual checklist items) */}
                                  {opt.checklistEnabled && (
                                    <div className="pt-2.5 border-t border-[#DCE5EF]/70 space-y-2">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                          <ListChecks className="w-3.5 h-3.5 text-[#00A873]" />
                                          <span>Checklist Persetujuan ({checklistItems.length})</span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => setChecklistItems([...checklistItems, ''])}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] hover:text-[#00A873] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" />
                                          <span>Tambah Checklist</span>
                                        </button>
                                      </div>

                                      {checklistItems.length === 0 ? (
                                        <div className="text-[11px] text-[#8FA4BF] italic">
                                          Belum ada item checklist. Klik &ldquo;Tambah Checklist&rdquo; di atas.
                                        </div>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {checklistItems.map((chk, chkIdx) => (
                                            <div key={chkIdx} className="flex items-center gap-1.5">
                                              <input
                                                type="text"
                                                value={chk}
                                                placeholder={`Teks checklist ${chkIdx + 1}...`}
                                                onChange={(e) => {
                                                  const next = checklistItems.map((c, ci) =>
                                                    ci === chkIdx ? e.target.value : c
                                                  );
                                                  setChecklistItems(next);
                                                }}
                                                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                              />
                                              <button
                                                type="button"
                                                aria-label="Hapus checklist"
                                                onClick={() =>
                                                  setChecklistItems(
                                                    checklistItems.filter((_, ci) => ci !== chkIdx)
                                                  )
                                                }
                                                className="p-1.5 rounded-lg text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Row 4: Multiple Notes & Multiple Note Content Lines */}
                                  <div className="pt-2.5 border-t border-[#DCE5EF]/70 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                        <StickyNote className="w-3.5 h-3.5 text-[#00A873]" />
                                        <span>Catatan Layanan ({noteGroups.length})</span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateOptionNotes(idx, [
                                            ...noteGroups,
                                            {
                                              id: makeLocalId('note'),
                                              title: 'Catatan:',
                                              items: [''],
                                            },
                                          ])
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] hover:text-[#00A873] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>Tambah Catatan</span>
                                      </button>
                                    </div>

                                    {noteGroups.length === 0 ? (
                                      <div className="text-[11px] text-[#8FA4BF] italic">
                                        Belum ada catatan. Klik &ldquo;Tambah Catatan&rdquo; untuk menambahkan info estimasi atau ketentuan.
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {noteGroups.map((noteGrp, nIdx) => (
                                          <div
                                            key={noteGrp.id}
                                            className="p-3 rounded-lg bg-white border border-[#DCE5EF] space-y-2"
                                          >
                                            {/* Note Group Title + Delete Note Group */}
                                            <div className="flex items-center gap-2">
                                              <input
                                                type="text"
                                                value={noteGrp.title}
                                                placeholder="Judul catatan (misal: Catatan:)"
                                                onChange={(e) => {
                                                  const nextNotes = noteGroups.map((ng, ni) =>
                                                    ni === nIdx
                                                      ? { ...ng, title: e.target.value }
                                                      : ng
                                                  );
                                                  updateOptionNotes(idx, nextNotes);
                                                }}
                                                className="flex-1 px-2.5 py-1.5 text-xs font-semibold text-[#17243D] rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white outline-none focus:border-[#00C98A]"
                                              />
                                              <button
                                                type="button"
                                                aria-label="Hapus blok catatan"
                                                title="Hapus catatan ini"
                                                onClick={() =>
                                                  updateOptionNotes(
                                                    idx,
                                                    noteGroups.filter((_, ni) => ni !== nIdx)
                                                  )
                                                }
                                                className="p-1.5 rounded-lg text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>

                                            {/* Note Content Lines (Add / Edit / Delete each line) */}
                                            <div className="space-y-1.5 pl-1">
                                              {noteGrp.items.map((itemText, itemIdx) => (
                                                <div
                                                  key={itemIdx}
                                                  className="flex items-center gap-1.5"
                                                >
                                                  <span className="text-[#8FA4BF] text-xs select-none">
                                                    •
                                                  </span>
                                                  <input
                                                    type="text"
                                                    value={itemText}
                                                    placeholder="Contoh: Durasi masak ± 30 menit"
                                                    onChange={(e) => {
                                                      const nextNotes = noteGroups.map((ng, ni) =>
                                                        ni === nIdx
                                                          ? {
                                                              ...ng,
                                                              items: ng.items.map((it, ii) =>
                                                                ii === itemIdx
                                                                  ? e.target.value
                                                                  : it
                                                              ),
                                                            }
                                                          : ng
                                                      );
                                                      updateOptionNotes(idx, nextNotes);
                                                    }}
                                                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                  />
                                                  <button
                                                    type="button"
                                                    aria-label="Hapus isi catatan"
                                                    title="Hapus isi catatan ini"
                                                    onClick={() => {
                                                      const nextItems = noteGrp.items.filter(
                                                        (_, ii) => ii !== itemIdx
                                                      );
                                                      const nextNotes = noteGroups.map((ng, ni) =>
                                                        ni === nIdx
                                                          ? { ...ng, items: nextItems }
                                                          : ng
                                                      );
                                                      updateOptionNotes(idx, nextNotes);
                                                    }}
                                                    className="p-1 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                                  >
                                                    <X className="w-3.5 h-3.5" />
                                                  </button>
                                                </div>
                                              ))}

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextNotes = noteGroups.map((ng, ni) =>
                                                    ni === nIdx
                                                      ? { ...ng, items: [...ng.items, ''] }
                                                      : ng
                                                  );
                                                  updateOptionNotes(idx, nextNotes);
                                                }}
                                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-[#00A873] hover:bg-[#ECFDF6] cursor-pointer"
                                              >
                                                <Plus className="w-3 h-3" />
                                                <span>Tambah Isi Catatan</span>
                                              </button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={handleAddShippingOption}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Pilihan Baru</span>
                        </button>
                      </div>
                    )}
                  </section>

                  {isCombinedTrack && (
                    <ConsultCenterSettingsPanel
                      consult={consultCenter}
                      onChange={updateConsultCenter}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN — Fixed-height Scrollable Mobile Live Preview (3 Modes: Kapsul | Checkout | Pesan WA) */}
        <aside className="w-full lg:w-[396px] xl:w-[424px] border-t lg:border-t-0 lg:border-l border-[#DCE5EF] bg-white flex flex-col shrink-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#DCE5EF] bg-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-[#17243D]">
              <Smartphone className="w-4 h-4 text-[#00A873]" />
              <span>Live Preview</span>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
              {activeTab === 'kapsul' && (subTab === 'tautan' || subTab === 'templat') ? (
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#17243D] text-white">
                  {subTab === 'tautan' ? 'Pratinjau Tautan WA' : 'Pratinjau Templat WA'}
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('capsule')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      previewMode === 'capsule'
                        ? 'bg-[#17243D] text-white'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    Kapsul
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('checkout')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      previewMode === 'checkout'
                        ? 'bg-[#17243D] text-white'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    Checkout
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('wa')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      previewMode === 'wa'
                        ? 'bg-[#17243D] text-white'
                        : 'text-[#51637D] hover:text-[#17243D]'
                    }`}
                  >
                    Pesan WA
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 p-4 bg-[#F8FBFE] flex flex-col items-center justify-center overflow-hidden">
            {/* Smartphone viewport frame with internal scrolling */}
            <div className="w-full max-w-[336px] h-[min(640px,calc(100vh-165px))] min-h-[460px] rounded-[28px] border-[5px] border-[#17243D] bg-[#F8FAFC] shadow-lg overflow-hidden flex flex-col">
              {previewMode === 'capsule' && !(activeTab === 'kapsul' && (subTab === 'tautan' || subTab === 'templat')) ? (
                /* MODE 1: Pratinjau Kapsul Melayang Adaptif di Halaman */
                <div className="flex-1 min-h-0 flex flex-col relative bg-[#F8FAFC]">
                  <div className="bg-white border-b border-[#DCE5EF] px-3.5 py-2.5 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-[#17243D] truncate">
                      {checkout.storeName?.trim() || project.title}
                    </span>
                    <span className="text-[10px] font-semibold text-[#00A873] bg-[#ECFDF6] px-2 py-0.5 rounded-md">
                      {activeTrackMeta.shortTitle}
                    </span>
                  </div>

                  {/* Mock webpage with sample product cards showing live primary button */}
                  <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 pb-24">
                    <div className="rounded-xl bg-gradient-to-br from-[#17243D] to-[#23375B] p-3.5 text-white space-y-1">
                      <div className="text-[10px] uppercase tracking-wider text-[#00C98A] font-bold">
                        Tampilan Halaman Pengunjung
                      </div>
                      <div className="text-xs font-bold">
                        {checkout.storeName?.trim() || project.title}
                      </div>
                      <p className="text-[10.5px] text-slate-300 leading-relaxed">
                        {activeTrackMeta.description}
                      </p>
                    </div>

                    {previewCartLines.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white border border-[#DCE5EF] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#17243D] truncate">
                              {item.title}
                            </div>
                            {!isConsultOnly && (
                              <div className="text-[11px] font-bold text-[#059669] tabular-nums">
                                {item.price}
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] text-[#8FA4BF] font-medium shrink-0">
                            Kartu Item
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewMode('checkout')}
                          style={{
                            backgroundColor: checkout.checkoutAccentColor || '#059669',
                          }}
                          className="w-full py-1.5 px-3 rounded-lg text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>{trackBtnDefaults.label}</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Adaptive Floating Capsule positioned inside the phone frame */}
                  <div
                    className={`absolute inset-x-3 z-20 pointer-events-auto ${
                      (checkout.floatingCartPosition || 'bottom-floating').startsWith('top')
                        ? 'top-12'
                        : 'bottom-3'
                    }`}
                  >
                    {isCombinedTrack ? (
                      <CombinedFloatingCapsule
                        cartCount={previewTotalCount}
                        cartTotal={previewTotalAmount}
                        config={combinedCenter}
                        positioning="sticky"
                        onOpenCombined={() => setPreviewMode('checkout')}
                      />
                    ) : isConsultOnly ? (
                      consultCenter.floatingEnabled !== false ? (
                        <ConsultFloatingCapsule
                          label={consultCenter.floatingTitle}
                          subtitle={consultCenter.floatingSubtitle}
                          actionLabel={consultCenter.floatingActionLabel}
                          bgColor={consultCenter.floatingBg}
                          textColor={consultCenter.floatingTextColor}
                          position="bottom-floating"
                          offsetY={0}
                          questionCount={consultCenter.questions.length}
                          positioning="sticky"
                          onClick={() => setPreviewMode('checkout')}
                        />
                      ) : (
                        <div className="text-center text-[10.5px] text-[#8FA4BF] bg-white/90 border border-[#DCE5EF] rounded-xl py-2 px-3">
                          Kapsul Tanya Admin sedang nonaktif
                        </div>
                      )
                    ) : checkout.floatingCartEnabled !== false ? (
                      <button
                        type="button"
                        onClick={() => setPreviewMode('checkout')}
                        style={{ backgroundColor: checkout.floatingCartBg || '#059669' }}
                        className="w-full rounded-xl px-3.5 py-2.5 text-white flex items-center justify-between shadow-lg cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-white/20 text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {previewTotalCount}
                          </span>
                          <span className="text-xs font-bold truncate tabular-nums">
                            {formatRupiah(previewTotalAmount)}
                          </span>
                        </div>
                        <span className="text-xs font-bold shrink-0">
                          {checkout.floatingCartLabel || 'Lihat Keranjang'} →
                        </span>
                      </button>
                    ) : (
                      <div className="text-center text-[10.5px] text-[#8FA4BF] bg-white/90 border border-[#DCE5EF] rounded-xl py-2 px-3">
                        Keranjang Mengambang sedang nonaktif
                      </div>
                    )}
                  </div>
                </div>
              ) : previewMode === 'checkout' && !(activeTab === 'kapsul' && (subTab === 'tautan' || subTab === 'templat')) && isCombinedTrack ? (
                <div className="flex-1 min-h-0 flex flex-col bg-[#F4FBF8]">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3">
                    <CombinedFullPageView
                      cartItems={previewCartLines.map((it) => ({
                        key: it.id,
                        title: it.title,
                        price: it.unitPrice,
                        qty: it.qty,
                        image: it.image,
                      }))}
                      combinedConfig={combinedCenter}
                      consultConfig={consultCenter}
                      cartCheckout={checkout}
                      fallbackWaNumber={checkoutEffectivePhone}
                      businessName={checkout.storeName?.trim() || project.title}
                      shopIntro={checkout.whatsappIntro}
                      isItemPreview
                      onBack={() => setPreviewMode('capsule')}
                    />
                  </div>
                </div>
              ) : previewMode === 'checkout' && !(activeTab === 'kapsul' && (subTab === 'tautan' || subTab === 'templat')) && isConsultOnly ? (
                <div className="flex-1 min-h-0 flex flex-col bg-[#F4FBF8]">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3">
                    <ConsultFullPageView
                      globalConsult={consultCenter}
                      fallbackWaNumber={waCenter.mainPhone || checkoutEffectivePhone}
                      businessName={checkout.storeName?.trim() || project.title}
                      onBack={() => setPreviewMode('capsule')}
                    />
                  </div>
                </div>
              ) : previewMode === 'checkout' && !(activeTab === 'kapsul' && (subTab === 'tautan' || subTab === 'templat')) ? (
                <div className="flex-1 min-h-0 flex flex-col">
                  {/* Fixed phone top bar */}
                  <div className="bg-white border-b border-[#DCE5EF] px-3.5 py-2.5 flex items-center justify-between shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('capsule')}
                      className="text-xs font-bold text-[#17243D] truncate cursor-pointer"
                    >
                      ← {checkout.storeName?.trim() || project.title}
                    </button>
                    <span className="text-[11px] font-semibold text-rose-600 shrink-0">
                      Kosongkan
                    </span>
                  </div>

                  {/* Internally scrollable cart page content */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5">
                    {/* Floating cart bar preview */}
                    {checkout.floatingCartEnabled !== false && (
                      <div>
                        <div
                          style={{ backgroundColor: checkout.floatingCartBg || '#059669' }}
                          className="rounded-xl px-3 py-2 text-white flex items-center justify-between shadow-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-white/20 text-[10px] font-bold flex items-center justify-center tabular-nums">
                              {previewTotalCount}
                            </span>
                            <span className="text-[11px] font-bold truncate tabular-nums">
                              {formatRupiah(previewTotalAmount)}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold shrink-0">
                            {checkout.floatingCartLabel || 'Lihat Keranjang'} →
                          </span>
                        </div>
                        <div className="text-[10px] text-center text-[#8FA4BF] mt-1">
                          Bar mengambang · {checkout.floatingCartPosition || 'bottom-floating'}
                        </div>
                      </div>
                    )}

                    {/* Sample cart items */}
                    <div className="bg-white rounded-xl border border-[#DCE5EF] divide-y divide-[#EFF4F9]">
                      {previewCartLines.map((item) => (
                        <div key={item.id} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#17243D] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] font-semibold text-[#059669] tabular-nums">
                              {item.price}
                            </div>
                          </div>
                          <div className="inline-flex items-center gap-1.5 bg-[#F8FBFE] border border-[#DCE5EF] rounded-full px-1.5 py-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setSampleQtyMap((prev) => ({
                                  ...prev,
                                  [item.id]: Math.max(0, (prev[item.id] ?? 1) - 1),
                                }))
                              }
                              className="w-4 h-4 rounded-full bg-white border border-[#DCE5EF] flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="text-[11px] font-bold min-w-[14px] text-center tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSampleQtyMap((prev) => ({
                                  ...prev,
                                  [item.id]: (prev[item.id] ?? 1) + 1,
                                }))
                              }
                              className="w-4 h-4 rounded-full bg-[#059669] text-white flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Customer fields preview */}
                    {checkout.askCustomerInfo !== false && customerFields.length > 0 && (
                      <div className="bg-white rounded-xl border border-[#DCE5EF] p-3 space-y-2">
                        <div className="text-[11.5px] font-bold text-[#17243D]">Data Pemesan</div>
                        {customerFields.map((f) => (
                          <div key={f.id}>
                            <div className="text-[10.5px] font-semibold text-[#51637D] mb-0.5">
                              {f.label} {f.required && <span className="text-rose-500">*</span>}
                            </div>
                            <div className="px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] text-[10.5px] text-[#8FA4BF] truncate">
                              {f.placeholder || f.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Shipping / Service options preview */}
                    {checkout.shippingEnabled !== false && enabledShippingOpts.length > 0 && (
                      <div className="bg-white rounded-xl border border-[#DCE5EF] p-3 space-y-2">
                        <div className="text-[11.5px] font-bold text-[#17243D]">
                          {shippingSectionTitle.trim() || 'Opsi Pengiriman / Layanan'}
                        </div>
                        <div className="space-y-1.5">
                          {enabledShippingOpts.map((opt, idx) => {
                            const active = idx === safeShipIdx;
                            const checks = resolveShippingOptionChecklistItems(opt);
                            return (
                              <div
                                key={opt.id}
                                className={`rounded-lg border transition-colors ${
                                  active
                                    ? 'border-[#00C98A] bg-[#ECFDF6]/60'
                                    : 'border-[#DCE5EF] bg-white hover:bg-[#F8FBFE]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setPreviewShipIdx(idx)}
                                  className="w-full text-left px-2.5 py-2 flex items-center gap-2 cursor-pointer"
                                >
                                  <span
                                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                      active
                                        ? 'border-[#00A873] bg-[#00A873]'
                                        : 'border-[#CBD5E1] bg-white'
                                    }`}
                                  >
                                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </span>
                                  <span className="text-[11px] font-bold text-[#17243D]">
                                    {idx + 1}. {opt.label}
                                  </span>
                                </button>

                                {active && (opt.askArrivalTime || opt.askGuestCount) && (
                                  <div className="px-2.5 pb-2 grid grid-cols-2 gap-1.5">
                                    {opt.askArrivalTime && (
                                      <div className="px-2 py-1 rounded border border-[#DCE5EF] bg-white text-[10px] text-[#8FA4BF] truncate">
                                        {opt.arrivalTimeLabel || 'Jam / Waktu'}
                                      </div>
                                    )}
                                    {opt.askGuestCount && (
                                      <div className="px-2 py-1 rounded border border-[#DCE5EF] bg-white text-[10px] text-[#8FA4BF] truncate">
                                        {opt.guestCountLabel || 'Jumlah Orang'}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {active && opt.checklistEnabled && checks.length > 0 && (
                                  <div className="px-2.5 pb-2 space-y-1">
                                    {checks.map((ch, ci) => {
                                      const key = `${opt.id}_${ci}`;
                                      const isChecked = previewCheckedMap[key] !== false;
                                      return (
                                        <label
                                          key={key}
                                          className="flex items-start gap-1.5 p-1.5 rounded-md bg-white border border-[#DCE5EF] text-[10px] text-[#17243D] leading-snug cursor-pointer"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={(e) =>
                                              setPreviewCheckedMap((prev) => ({
                                                ...prev,
                                                [key]: e.target.checked,
                                              }))
                                            }
                                            className="mt-0.5 accent-[#00A873] shrink-0"
                                          />
                                          <span>{ch}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Active shipping option notes preview (all note groups & items) */}
                        {activePreviewNotes.length > 0 && (
                          <div className="space-y-1.5 pt-0.5">
                            {activePreviewNotes.map((noteGrp) => (
                              <div
                                key={noteGrp.id}
                                className="rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-2 text-amber-950 space-y-1"
                              >
                                <div className="flex items-center gap-1 text-[10.5px] font-bold text-amber-900">
                                  <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                                  <span>{noteGrp.title?.trim() || 'Catatan:'}</span>
                                </div>
                                {noteGrp.items.length === 1 ? (
                                  <p className="text-[10.5px] font-semibold leading-snug text-amber-950">
                                    {noteGrp.items[0]}
                                  </p>
                                ) : (
                                  <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] font-semibold leading-snug text-amber-950">
                                    {noteGrp.items.map((it, ii) => (
                                      <li key={ii}>{it}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Sticky bottom checkout bar inside phone */}
                  <div className="bg-white border-t border-[#DCE5EF] p-3 space-y-2 shrink-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#51637D]">Total Estimasi</span>
                      <span className="font-bold text-[#17243D] tabular-nums">
                        {formatRupiah(previewTotalAmount)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('wa')}
                      style={{
                        backgroundColor: checkout.checkoutAccentColor || '#059669',
                      }}
                      className="w-full py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="truncate">
                        {checkout.checkoutButtonLabel || 'Kirim Pesanan via WhatsApp'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Scrollable WhatsApp Chat Simulator */
                <div className="flex-1 min-h-0 flex flex-col bg-[#ECE5DD]">
                  <div className="bg-[#075E54] text-white px-3.5 py-2.5 flex items-center gap-2.5 shrink-0">
                    <div className="w-8 h-8 rounded-full bg-[#128C7E] flex items-center justify-center text-xs font-bold shrink-0">
                      {(checkout.storeName || waCenter.businessName || project.title || 'ID')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {checkout.storeName?.trim() || waCenter.businessName || project.title}
                      </div>
                      <div className="text-[10.5px] text-emerald-100 font-mono truncate">
                        +
                        {activeTab === 'kapsul' && subTab === 'tautan'
                          ? activeLinkPreviewData?.phone || normalizeWhatsappNumber(checkoutEffectivePhone)
                          : activeTab === 'kapsul' && subTab === 'templat'
                          ? normalizeWhatsappNumber(checkoutEffectivePhone)
                          : activeTab === 'terhubung' && itemWaPreview
                          ? itemWaPreview.phone
                          : isConsultOnly
                          ? normalizeWhatsappNumber(consultCenter.whatsappNumber || waCenter.mainPhone || checkoutEffectivePhone)
                          : normalizeWhatsappNumber(checkoutEffectivePhone)}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 flex flex-col gap-2">
                    <div className="mt-auto self-center text-[10px] font-semibold text-[#51637D] bg-white/80 px-2.5 py-0.5 rounded-md">
                      {activeTab === 'kapsul' && subTab === 'tautan'
                        ? activeLinkPreviewData
                          ? `${activeLinkPreviewData.link.name} · ${
                              WHATSAPP_TEMPLATE_TYPE_LABELS[activeLinkPreviewData.link.functionType]
                            }`
                          : 'Simulasi Tautan WhatsApp'
                        : activeTab === 'kapsul' && subTab === 'templat'
                        ? activeTemplate
                          ? `Templat: ${activeTemplate.name}`
                          : 'Simulasi Templat WhatsApp'
                        : activeTab === 'terhubung' && activePreviewWaEntry
                        ? `${activePreviewWaEntry.itemName} · ${activePreviewWaEntry.waKindLabel}`
                        : `Simulasi Pesan WA · ${activeTrackMeta.shortTitle}`}
                    </div>
                    <div className="self-end max-w-[92%] bg-[#DCF8C6] text-[#111827] rounded-2xl rounded-tr-xs px-3 py-2.5 shadow-xs text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                      {activeTab === 'kapsul' && subTab === 'tautan'
                        ? activeLinkPreviewData?.message ||
                          'Pilih atau tambah tautan di sebelah kiri untuk melihat simulasi pesan.'
                        : activeTab === 'kapsul' && subTab === 'templat'
                        ? renderedActiveTemplatePreview ||
                          'Tulis isi templat di sebelah kiri untuk melihat pratinjau langsung.'
                        : activeTab === 'terhubung' && itemWaPreview
                        ? itemWaPreview.message
                        : isCombinedTrack
                        ? `${checkoutPreviewWaMessage}\n\n*Topik Konsultasi:*\n1. ${
                            consultCenter.questions[0]?.text || 'Tanya ketersediaan'
                          }`
                        : isConsultOnly
                        ? `${consultCenter.whatsappIntro}\n\n*Topik Pertanyaan:*\n1. ${
                            consultCenter.questions[0]?.text || 'Tanya harga & daftar paket'
                          }`
                        : checkoutPreviewWaMessage}
                      <div className="text-[9.5px] text-[#64748B] text-right mt-1">19:45 ✓✓</div>
                    </div>
                  </div>

                  <div className="bg-[#F0F0F0] px-3 py-2 border-t border-[#DCDCDC] flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[10.5px] text-[#64748B] truncate">
                      Siap dikirim ke WhatsApp
                    </span>
                    <a
                      href={
                        activeTab === 'kapsul' && subTab === 'tautan'
                          ? activeLinkPreviewData?.url || buildWaMeUrl(checkoutEffectivePhone)
                          : activeTab === 'kapsul' && subTab === 'templat'
                          ? buildWaMeUrl(checkoutEffectivePhone, renderedActiveTemplatePreview)
                          : activeTab === 'terhubung' && itemWaPreview
                          ? itemWaPreview.url
                          : isConsultOnly
                          ? buildWaMeUrl(
                              consultCenter.whatsappNumber || waCenter.mainPhone || checkoutEffectivePhone,
                              consultCenter.whatsappIntro
                            )
                          : buildWaMeUrl(checkoutEffectivePhone, checkoutPreviewWaMessage)
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-lg bg-[#075E54] text-white text-[10.5px] font-semibold shrink-0 hover:opacity-90"
                    >
                      Uji WA
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
