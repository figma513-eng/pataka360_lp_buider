import { useEffect, useState, type CSSProperties } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  ArrowUpDown,
  Info,
  Italic,
  LayoutGrid,
  LayoutTemplate,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Strikethrough,
  Type,
  Underline,
} from 'lucide-react';
import { DEFAULT_STYLE, createId } from '../../data/presets';
import {
  AdvanceOptions,
  BlockLayoutMode,
  BlockShapePreset,
  BlockStyle,
  BottomNavbarConfig,
  BottomSheetTriggerStyle,
  BuilderBlock,
  BuilderSubPage,
  CarouselAspectRatio,
  CatalogCartButtonSize,
  CategoryScrollMode,
  CategoryVisualVariant,
  FnbImageShape,
  FnbMenuItem,
  HeroProfileVariant,
  PageTheme,
  ProductElementTypoKey,
  ProductElementTypoOverride,
  ViewportBreakpoint,
} from '../../types/builder';
import {
  PRODUCT_TYPO_ELEMENT_OPTIONS,
  isProductCapableBlock,
} from '../../utils/productElements';
import { FONT_OPTIONS } from '../../utils/fontHelpers';
import {
  FNB_IMAGE_SHAPE_OPTIONS,
  findFnbItemBySubLayerKey,
  parseFnbItemSubLayerId,
  resolveFnbItemImageGeometry,
} from '../../utils/fnbHelpers';
import {
  GRADIENT_PRESETS,
  buildLinearGradientCss,
  clampGradientAngle,
} from '../../utils/gradientHelpers';
import { resolveShadowSizePx } from '../../utils/htmlExporter';
import { resolveButtonIcon } from '../../utils/buttonIcons';
import { resolveSocialMetrics } from '../../utils/socialIcons';
import { ThemeOverrideTokenKey, withLocalThemeTokenPatch } from '../../utils/blockThemeHelpers';
import { DesignSectionKey, ExtractedSubLayer } from '../../utils/layerStructure';
import { getBlockDesignCapabilities } from '../../utils/inspectorCapabilities';
import { IconPicker } from '../IconPicker';
import { useUiLabel } from '../../contexts/UiLabelsContext';
import {
  AccordionSection,
  LayoutWireframe,
  SectionEmptyNote,
  SegmentedControl,
  SliderRow,
  ToggleSwitch,
} from './InspectorPrimitives';
import { ColorLibraryPicker, GradientLibraryBar } from './ColorLibraryPicker';
import { ContainerSliderControls } from './ContainerSliderControls';
import {
  findPrimaryMergedCardChild,
  findPrimaryMergedCardMatch,
  isContainerMergingInnerCard,
  findDeepestMergedCardContainer,
  isInnerCardBgMerged,
  isMergedCardPassthroughWrapper,
  supportsMergeInnerCardToggle,
} from '../../utils/unifiedBlockCard';

interface BlockDesignTabProps {
  selectedBlock: BuilderBlock;
  selectedSubLayer?: ExtractedSubLayer | null;
  onSelectSubLayer?: (blockId: string, subLayerId: string | null) => void;
  onClearSubLayer?: () => void;
  allBlocks?: BuilderBlock[];
  pages?: BuilderSubPage[];
  bottomNavbar?: BottomNavbarConfig;
  onSelectBlock?: (id: string) => void;
  activeViewportBreakpoint?: ViewportBreakpoint;
  onChangeViewportBreakpoint?: (bp: ViewportBreakpoint) => void;
  theme: PageTheme;
  advanceOptions: AdvanceOptions;
  onUpdateAdvanceOptions: (patch: Partial<AdvanceOptions>) => void;
  onUpdateBlock: (id: string, updater: (block: BuilderBlock) => BuilderBlock) => void;
}

type DesignSectionId = DesignSectionKey;

function rangeProgressStyle(current: number, min: number, max: number): CSSProperties {
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((current - min) / span) * 100)) : 0;
  return {
    backgroundImage: `linear-gradient(to right, #94A3B8 0%, #94A3B8 ${pct}%, #E2E8F0 ${pct}%, #E2E8F0 100%)`,
  };
}

function PhotoScaleControl({
  label,
  value,
  onChange,
  hint,
  min = 50,
  max = 250,
}: {
  label: string;
  value?: number;
  onChange: (nextScale: number) => void;
  hint?: string;
  min?: number;
  max?: number;
}) {
  const safeVal =
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(min, Math.min(max, Math.round(value)))
      : 100;
  const stepBy = (delta: number) => {
    const next = Math.max(min, Math.min(max, safeVal + delta));
    onChange(next);
  };
  return (
    <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#17243D] leading-tight">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          {safeVal !== 100 && (
            <button
              type="button"
              onClick={() => onChange(100)}
              title="Reset ke 100%"
              className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] hover:bg-[#F8FAFC] cursor-pointer"
            >
              100%
            </button>
          )}
          <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums min-w-[36px] text-right">
            {safeVal}%
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => stepBy(-5)}
          disabled={safeVal <= min}
          title="Perkecil foto (-5%)"
          className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] hover:bg-[#F8FAFC] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={5}
          value={safeVal}
          onChange={(e) => onChange(Number(e.target.value))}
          style={rangeProgressStyle(safeVal, min, max)}
          className="w-full cursor-pointer"
        />
        <button
          type="button"
          onClick={() => stepBy(5)}
          disabled={safeVal >= max}
          title="Perbesar foto (+5%)"
          className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] hover:bg-[#F8FAFC] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
      {hint && <div className="text-[11px] text-[#51637D] leading-snug">{hint}</div>}
    </div>
  );
}

export function BlockDesignTab({
  selectedBlock,
  selectedSubLayer = null,
  onSelectSubLayer,
  onClearSubLayer,
  allBlocks = [],
  pages = [],
  bottomNavbar,
  onSelectBlock,
  theme,
  advanceOptions,
  onUpdateAdvanceOptions,
  onUpdateBlock,
}: BlockDesignTabProps) {
  const { label, isVisible } = useUiLabel();
  const caps = getBlockDesignCapabilities(selectedBlock.type, selectedSubLayer?.id);

  const isShowcaseSubLayer =
    selectedBlock.type === 'showcase_card' && Boolean(selectedSubLayer?.id);
  const hasSpecificVisualControls =
    selectedBlock.type !== 'text' &&
    selectedBlock.type !== 'cart_button' &&
    selectedBlock.type !== 'consult_button';

  // Semua grup Desain default TERTUTUP agar panel tunggal Konten + Desain bersih & fokus
  const [activeOpenSection, setActiveOpenSection] = useState<DesignSectionId | null>(null);

  useEffect(() => {
    setActiveOpenSection(null);
  }, [selectedBlock.id, selectedSubLayer?.id]);

  const isDesignSectionAllowed = (sec: DesignSectionId) =>
    !selectedSubLayer || selectedSubLayer.designSections.includes(sec);

  const toggleSection = (id: DesignSectionId) => {
    setActiveOpenSection((prev) => (prev === id ? null : id));
  };

  const s = selectedBlock.style;
  const c = selectedBlock.content;

  const updateStyle = (patch: Partial<BlockStyle>) => {
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      style: { ...blk.style, ...patch },
    }));
  };

  const updateStyleWithToken = (
    patch: Partial<BlockStyle>,
    tokenKeys: ThemeOverrideTokenKey[]
  ) => {
    onUpdateBlock(selectedBlock.id, (blk) =>
      withLocalThemeTokenPatch(blk, patch, undefined, tokenKeys)
    );
  };

  const updateContent = (patch: Partial<BuilderBlock['content']>) => {
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      content: { ...blk.content, ...patch },
    }));
  };

  const updateAccentContent = (patch: Partial<BuilderBlock['content']>) => {
    onUpdateBlock(selectedBlock.id, (blk) =>
      withLocalThemeTokenPatch(blk, {}, patch, ['accentColor'])
    );
  };

  const updateSubLayerStyle = (subId: string, patch: Partial<BlockStyle>) => {
    onUpdateBlock(selectedBlock.id, (blk) => {
      if (blk.type === 'button' && subId === 'button_icon') {
        return {
          ...blk,
          content: {
            ...blk.content,
            buttonIconStyle: { ...(blk.content.buttonIconStyle ?? {}), ...patch },
          },
        };
      }
      if (blk.type === 'button' && subId === 'button_text') {
        return {
          ...blk,
          content: {
            ...blk.content,
            buttonTextStyle: { ...(blk.content.buttonTextStyle ?? {}), ...patch },
          },
        };
      }
      const prevMap = blk.content.subLayerStyles ?? {};
      return {
        ...blk,
        content: {
          ...blk.content,
          subLayerStyles: {
            ...prevMap,
            [subId]: { ...(prevMap[subId] ?? {}), ...patch },
          },
        },
      };
    });
  };

  const resetSubLayerStyle = (subId: string) => {
    onUpdateBlock(selectedBlock.id, (blk) => {
      if (blk.type === 'button' && subId === 'button_icon') {
        return {
          ...blk,
          content: {
            ...blk.content,
            buttonIconSize: undefined,
            buttonIconColor: undefined,
            buttonIconStrokeWidth: undefined,
            buttonIconStyle: undefined,
          },
        };
      }
      if (blk.type === 'button' && subId === 'button_text') {
        return {
          ...blk,
          content: {
            ...blk.content,
            buttonTextStyle: undefined,
          },
        };
      }
      const nextMap = { ...(blk.content.subLayerStyles ?? {}) };
      delete nextMap[subId];
      return {
        ...blk,
        content: {
          ...blk.content,
          subLayerStyles: Object.keys(nextMap).length > 0 ? nextMap : undefined,
        },
      };
    });
  };

  const isProfilePhoto =
    selectedBlock.type === 'image' &&
    (c.imageShape === 'circle' || selectedBlock.label.toLowerCase().includes('profil'));

  const currentShapePreset: BlockShapePreset =
    selectedBlock.type === 'menu_icon'
      ? (c.menuIconShape ?? s.shapePreset ?? 'circle')
      : s.shapePreset ??
        (selectedBlock.type === 'image' && c.imageShape === 'circle'
          ? 'circle'
          : s.borderRadius === 0
          ? 'square'
          : s.borderRadius >= 999
          ? 'pill'
          : 'rounded');

  const applyShapePreset = (nextShape: BlockShapePreset) => {
    const nextRadius =
      nextShape === 'square'
        ? 0
        : nextShape === 'pill' || nextShape === 'circle'
        ? 9999
        : nextShape === 'rounded'
        ? Math.max(8, Math.min(48, s.borderRadius === 0 || s.borderRadius >= 999 ? 16 : s.borderRadius))
        : s.borderRadius;

    onUpdateBlock(selectedBlock.id, (blk) => {
      const nextContent = { ...blk.content };
      if (blk.type === 'menu_icon') {
        nextContent.menuIconShape = nextShape;
        if (nextShape === 'rounded' && (nextContent.menuIconRadius === undefined || nextContent.menuIconRadius === 0)) {
          nextContent.menuIconRadius = 14;
        }
      } else if (blk.type === 'image') {
        nextContent.imageShape = nextShape === 'circle' ? 'circle' : 'rect';
      }
      return {
        ...blk,
        style: {
          ...blk.style,
          shapePreset: nextShape,
          borderRadius: nextRadius,
        },
        content: nextContent,
      };
    });
  };

  const renderSpecificControls = () => {
    switch (selectedBlock.type) {
      case 'hero_profile': {
        const heroVariant: HeroProfileVariant = c.heroVariant ?? 'compact';
        const isFullTop = Boolean(s.fullBleed) && (advanceOptions.pageTopPadding ?? 12) === 0;
        const coverTitleShown =
          c.heroCoverTitleEnabled !== false && c.heroCoverFontFamily !== '__none__';
        const subId = selectedSubLayer?.id;
        const showCoverPart = !subId || subId === 'hero_cover';
        const showAvatarPart = !subId || subId === 'hero_avatar' || subId === 'hero_profile_card';
        const showCardPart = !subId || subId === 'hero_profile_card';

        return (
          <div className="space-y-3">
            {showCoverPart && (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#17243D]">
                    {label('desain.field.modelHero', 'Model Profil')}
                  </label>
                  <SegmentedControl<HeroProfileVariant>
                    columns={3}
                    value={heroVariant}
                    onChange={(opt) =>
                      updateContent({
                        heroVariant: opt,
                        ...(opt === 'banner'
                          ? {
                              heroStatusEnabled: false,
                              heroCardRadius: c.heroCardRadius ?? 24,
                              heroLogoSize: c.heroLogoSize ?? 78,
                            }
                          : opt === 'brand_bar'
                          ? {
                              heroBarRole: c.heroBarRole ?? 'primary',
                              heroBrandDisplay: c.heroBrandDisplay ?? 'logo_text',
                              heroBarBg: c.heroBarBg ?? '#000000',
                              heroBarTextColor: c.heroBarTextColor ?? '#FFFFFF',
                              heroBarIconColor: c.heroBarIconColor ?? '#FFFFFF',
                              heroLogoSize: Math.min(44, c.heroLogoSize ?? 30),
                              heroTitleSize: c.heroTitleSize ?? 20,
                              heroCardRadius: c.heroCardRadius ?? 0,
                            }
                          : {
                              heroStatusEnabled: true,
                              heroLogoSize: c.heroLogoSize ?? 72,
                            }),
                      })
                    }
                    options={[
                      { id: 'compact', label: 'Kompak' },
                      { id: 'banner', label: 'Banner' },
                      { id: 'brand_bar', label: 'Brand Bar' },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#17243D]">
                    Perataan
                  </label>
                  <SegmentedControl<'left' | 'center' | 'right'>
                    columns={3}
                    value={c.heroTextAlign ?? 'left'}
                    onChange={(align) => updateContent({ heroTextAlign: align })}
                    options={[
                      { id: 'left', title: 'Rata Kiri', label: <AlignLeft className="w-3.5 h-3.5" /> },
                      { id: 'center', title: 'Tengah', label: <AlignCenter className="w-3.5 h-3.5" /> },
                      { id: 'right', title: 'Rata Kanan', label: <AlignRight className="w-3.5 h-3.5" /> },
                    ]}
                  />
                </div>

                {heroVariant === 'brand_bar' && (
                  <div className="space-y-2.5 p-2.5 rounded-xl bg-[#F0F5FA]/70 border border-[#DCE5EF]">
                    <div className="text-[11px] font-bold text-[#17243D]">
                      Warna &amp; Jarak Brand Bar
                    </div>
                    <ColorLibraryPicker
                      label="Latar Bar"
                      compact
                      value={c.heroBarBg ?? '#000000'}
                      fallback="#000000"
                      onChange={(hex) => updateContent({ heroBarBg: hex })}
                    />
                    <ColorLibraryPicker
                      label="Warna Teks"
                      compact
                      value={c.heroBarTextColor ?? '#FFFFFF'}
                      fallback="#FFFFFF"
                      onChange={(hex) => updateContent({ heroBarTextColor: hex })}
                    />
                    <ColorLibraryPicker
                      label="Warna Ikon Kanan"
                      compact
                      value={c.heroBarIconColor ?? '#FFFFFF'}
                      fallback="#FFFFFF"
                      onChange={(hex) => updateContent({ heroBarIconColor: hex })}
                    />
                    <ColorLibraryPicker
                      label="Warna Lencana Angka"
                      compact
                      value={c.heroBarBadgeBg ?? theme.accentColor ?? '#00C98A'}
                      fallback="#00C98A"
                      onChange={(hex) => updateContent({ heroBarBadgeBg: hex })}
                    />
                    <div className="pt-1.5 border-t border-[#DCE5EF] space-y-2">
                      <SliderRow
                        label="Jarak Atas & Bawah"
                        value={`${c.heroBarPaddingY ?? 12}px`}
                        min={4}
                        max={36}
                        current={c.heroBarPaddingY ?? 12}
                        onChange={(val) => updateContent({ heroBarPaddingY: val })}
                      />
                      <SliderRow
                        label="Jarak Kiri & Kanan"
                        value={`${c.heroBarPaddingX ?? 16}px`}
                        min={8}
                        max={36}
                        current={c.heroBarPaddingX ?? 16}
                        onChange={(val) => updateContent({ heroBarPaddingX: val })}
                      />
                      <SliderRow
                        label="Jarak Logo & Teks"
                        value={`${c.heroBarGap ?? 10}px`}
                        min={4}
                        max={28}
                        current={c.heroBarGap ?? 10}
                        onChange={(val) => updateContent({ heroBarGap: val })}
                      />
                      <SliderRow
                        label="Sudut Melengkung"
                        value={`${c.heroCardRadius ?? 0}px`}
                        min={0}
                        max={32}
                        current={c.heroCardRadius ?? 0}
                        onChange={(val) => updateContent({ heroCardRadius: val })}
                      />
                      {(c.heroBarRole === 'secondary' || c.heroBarSticky) && (
                        <SliderRow
                          label="Jarak dari Atas Layar"
                          value={`${c.heroBarTopOffset ?? 0}px`}
                          min={0}
                          max={24}
                          current={c.heroBarTopOffset ?? 0}
                          onChange={(val) => updateContent({ heroBarTopOffset: val })}
                        />
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                  <div>
                    <div className="text-xs font-semibold text-[#17243D]">
                      {label('desain.field.fullAtasSamping', 'Penuh')}
                    </div>
                    <div data-guide-desc="true" className="text-[11px] text-[#8FA4BF]">
                      Tempel ke atas &amp; penuh kiri-kanan
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={isFullTop}
                    onChange={(checked) => {
                      if (checked) {
                        updateStyle({ fullBleed: true, widthPercent: 100, borderRadius: 0 });
                        onUpdateAdvanceOptions({ pageTopPadding: 0 });
                      } else {
                        updateStyle({
                          fullBleed: false,
                          borderRadius: heroVariant === 'banner' ? 18 : 20,
                        });
                        onUpdateAdvanceOptions({ pageTopPadding: 12 });
                      }
                    }}
                    label="Full Atas & Samping"
                  />
                </div>

                {heroVariant === 'banner' && (
                  <div className="p-2.5 rounded-lg bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-2.5">
                    <div data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">
                      Banner Cover &amp; Teks
                    </div>
                    <SliderRow
                      label="Tinggi Banner"
                      value={`${c.heroCoverHeight ?? 170}px`}
                      min={100}
                      max={340}
                      current={c.heroCoverHeight ?? 170}
                      onChange={(val) => updateContent({ heroCoverHeight: val })}
                    />
                    <PhotoScaleControl
                      label="Scale Foto Cover (Bingkai)"
                      value={c.heroCoverZoom ?? 100}
                      onChange={(val) => updateContent({ heroCoverZoom: val })}
                    />
                    <SliderRow
                      label="Jarak Overlap Kartu"
                      value={`${c.heroOverlapPx ?? 34}px`}
                      min={0}
                      max={80}
                      current={c.heroOverlapPx ?? 34}
                      onChange={(val) => updateContent({ heroOverlapPx: val })}
                    />
                    {coverTitleShown && (
                      <>
                        <div>
                          <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                            Font Teks Cover
                          </label>
                          <select
                            value={c.heroCoverFontFamily ?? 'Pacifico'}
                            onChange={(e) =>
                              updateContent({
                                heroCoverTitleEnabled: true,
                                heroCoverFontFamily: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                          >
                            <option value="">Ikuti Font Kartu</option>
                            {(['Sans', 'Display', 'Serif', 'Script', 'Mono'] as const).map((cat) => (
                              <optgroup key={cat} label={cat}>
                                {FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.label}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-3 gap-2 items-end">
                          <div className="col-span-2">
                            <SliderRow
                              label="Ukuran Teks Banner"
                              value={`${c.heroCoverTitleSize ?? 26}px`}
                              min={12}
                              max={48}
                              current={c.heroCoverTitleSize ?? 26}
                              onChange={(val) => updateContent({ heroCoverTitleSize: val })}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                              Warna Teks
                            </label>
                            <input
                              type="color"
                              value={c.heroCoverTitleColor ?? '#FFFFFF'}
                              onChange={(e) => updateContent({ heroCoverTitleColor: e.target.value })}
                              className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}

            {showAvatarPart && (
              <>
                <SliderRow
                  label={label('desain.field.ukuranLingkaranLogo', 'Ukuran Lingkaran Logo')}
                  value={`${c.heroLogoSize ?? 72}px`}
                  min={40}
                  max={140}
                  current={c.heroLogoSize ?? 72}
                  onChange={(val) => updateContent({ heroLogoSize: val })}
                />
                <PhotoScaleControl
                  label="Scale Foto Logo (Bentuk Bulat)"
                  value={c.heroLogoZoom ?? 100}
                  onChange={(val) => updateContent({ heroLogoZoom: val })}
                />
              </>
            )}
            {showCardPart && (
              <>
                <SliderRow
                  label={label('desain.field.ukuranJudulUsaha', 'Ukuran Judul Usaha')}
                  value={`${c.heroTitleSize ?? 20}px`}
                  min={14}
                  max={38}
                  current={c.heroTitleSize ?? 20}
                  onChange={(val) => updateContent({ heroTitleSize: val })}
                />
                <SliderRow
                  label={label('desain.field.ukuranTagline', 'Ukuran Tagline')}
                  value={`${c.heroSubtitleSize ?? 13}px`}
                  min={11}
                  max={22}
                  current={c.heroSubtitleSize ?? 13}
                  onChange={(val) => updateContent({ heroSubtitleSize: val })}
                />
                <SliderRow
                  label={label('desain.field.ukuranInfoJamAlamat', 'Ukuran Info Jam & Alamat')}
                  value={`${c.heroInfoSize ?? 12}px`}
                  min={10}
                  max={18}
                  current={c.heroInfoSize ?? 12}
                  onChange={(val) => updateContent({ heroInfoSize: val })}
                />
                <SliderRow
                  label={label('desain.field.lengkungSudutKartuInfo', 'Lengkung Sudut Kartu Info')}
                  value={`${c.heroCardRadius ?? 20}px`}
                  min={0}
                  max={36}
                  current={c.heroCardRadius ?? 20}
                  onChange={(val) => updateContent({ heroCardRadius: val })}
                />

                {!showCoverPart && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#17243D]">
                      Perataan
                    </label>
                    <SegmentedControl<'left' | 'center' | 'right'>
                      columns={3}
                      value={c.heroTextAlign ?? 'left'}
                      onChange={(align) => updateContent({ heroTextAlign: align })}
                      options={[
                        { id: 'left', title: 'Rata Kiri', label: <AlignLeft className="w-3.5 h-3.5" /> },
                        { id: 'center', title: 'Tengah', label: <AlignCenter className="w-3.5 h-3.5" /> },
                        { id: 'right', title: 'Rata Kanan', label: <AlignRight className="w-3.5 h-3.5" /> },
                      ]}
                    />
                  </div>
                )}

                <div className="p-2.5 rounded-lg bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#17243D]">
                      Status Buka
                    </span>
                    <ToggleSwitch
                      checked={
                        heroVariant === 'compact'
                          ? c.heroStatusEnabled !== false
                          : Boolean(c.heroStatusEnabled)
                      }
                      onChange={(val) => updateContent({ heroStatusEnabled: val })}
                      label="Tampilkan Badge Status"
                    />
                  </div>
                  {(heroVariant === 'compact'
                    ? c.heroStatusEnabled !== false
                    : Boolean(c.heroStatusEnabled)) && (
                    <div className="space-y-2.5 pt-1 border-t border-[#DCE5EF]">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5B708B] mb-1">
                          Teks
                        </label>
                        <input
                          type="text"
                          value={c.heroStatusText ?? 'Buka sekarang'}
                          onChange={(e) => updateContent({ heroStatusText: e.target.value })}
                          placeholder="Buka sekarang"
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <SliderRow
                        label="Ukuran"
                        value={`${c.heroStatusFontSize ?? 11}px`}
                        min={9}
                        max={22}
                        current={c.heroStatusFontSize ?? 11}
                        onChange={(val) => updateContent({ heroStatusFontSize: val })}
                      />
                      <div>
                        <label className="block text-[11px] font-medium text-[#5B708B] mb-1">
                          Gaya
                        </label>
                        <SegmentedControl<'bold' | 'normal' | 'italic-bold'>
                          columns={3}
                          value={c.heroStatusFontStyle ?? 'bold'}
                          onChange={(st) => updateContent({ heroStatusFontStyle: st })}
                          options={[
                            { id: 'bold', title: 'Tebal', label: <span className="font-bold">B</span> },
                            { id: 'normal', title: 'Normal', label: <span className="font-normal">T</span> },
                            { id: 'italic-bold', title: 'Tebal Miring', label: <span className="italic font-bold">BI</span> },
                          ]}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                            Teks
                          </label>
                          <input
                            type="color"
                            value={c.heroStatusTextColor || c.heroStatusColor || '#16A34A'}
                            onChange={(e) =>
                              updateContent({ heroStatusTextColor: e.target.value })
                            }
                            className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                            Titik
                          </label>
                          <input
                            type="color"
                            value={c.heroStatusColor || '#16A34A'}
                            onChange={(e) => updateContent({ heroStatusColor: e.target.value })}
                            className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#5B708B] mb-0.5">
                            Latar
                          </label>
                          <input
                            type="color"
                            value={
                              c.heroStatusBgColor &&
                              c.heroStatusBgColor !== 'transparent' &&
                              c.heroStatusBgColor.startsWith('#')
                                ? c.heroStatusBgColor
                                : '#DCFCE7'
                            }
                            onChange={(e) => updateContent({ heroStatusBgColor: e.target.value })}
                            className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateContent({ heroStatusBgColor: '' })}
                          className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                            !c.heroStatusBgColor
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#5B708B] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                          }`}
                        >
                          Auto
                        </button>
                        <button
                          type="button"
                          onClick={() => updateContent({ heroStatusBgColor: 'transparent' })}
                          className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                            c.heroStatusBgColor === 'transparent'
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#5B708B] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                          }`}
                        >
                          Polos
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#17243D]">
                          Titik (•)
                        </span>
                        <ToggleSwitch
                          checked={c.heroStatusShowDot !== false}
                          onChange={(val) => updateContent({ heroStatusShowDot: val })}
                          label="Tampilkan titik indikator status"
                        />
                      </div>
                      <SliderRow
                        label="Sudut"
                        value={(c.heroStatusRadius ?? 9999) >= 24 ? 'Pil' : `${c.heroStatusRadius}px`}
                        min={0}
                        max={24}
                        current={Math.min(24, c.heroStatusRadius ?? 24)}
                        onChange={(val) =>
                          updateContent({ heroStatusRadius: val >= 24 ? 9999 : val })
                        }
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        );
      }

      case 'category_tabs': {
        const variant: CategoryVisualVariant = c.categoryVisualVariant ?? 'pill';
        const scrollMode: CategoryScrollMode =
          c.categoryScrollMode ??
          (variant === 'vertical_icon_card'
            ? 'horizontal'
            : variant === 'horizontal_icon_chip'
            ? 'wrap'
            : 'vertical');

        const handleVariantChange = (nextVariant: CategoryVisualVariant) => {
          if (nextVariant === 'vertical_icon_card') {
            updateContent({
              categoryVisualVariant: 'vertical_icon_card',
              categoryScrollMode: 'horizontal',
              categoryActiveBg: '#FCD35D',
              categoryActiveText: '#1F2937',
              categoryActiveBorderColor: 'transparent',
              categoryInactiveBg: '#FFFFFF',
              categoryInactiveText: '#374151',
              categoryIconBoxBg: '#FAFAFA',
              categoryActiveIconBoxBg: '#FFFFFF',
              categoryRadius: 16,
              categoryFontSize: 12,
              categoryGap: 10,
            });
          } else if (nextVariant === 'horizontal_icon_chip') {
            updateContent({
              categoryVisualVariant: 'horizontal_icon_chip',
              categoryScrollMode: 'wrap',
              categoryActiveBg: '#FFF1EB',
              categoryActiveText: '#EA580C',
              categoryActiveBorderColor: '#FB923C',
              categoryInactiveBg: '#FFFFFF',
              categoryInactiveText: '#4B5563',
              categoryIconBoxBg: '#F3F5F9',
              categoryActiveIconBoxBg: 'transparent',
              categoryRadius: 14,
              categoryFontSize: 12,
              categoryGap: 10,
            });
          } else {
            updateContent({
              categoryVisualVariant: 'pill',
              categoryActiveBg: theme.accentColor || '#EA580C',
              categoryActiveText: '#FFFFFF',
              categoryActiveBorderColor: 'transparent',
              categoryInactiveBg: '#F1F5F9',
              categoryInactiveText: '#334155',
              categoryRadius: 9999,
              categoryFontSize: 13,
              categoryGap: 8,
            });
          }
        };

        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Gaya UI Kategori
              </label>
              <SegmentedControl<CategoryVisualVariant>
                columns={3}
                value={variant}
                onChange={handleVariantChange}
                options={[
                  { id: 'pill', title: 'Tombol Pil', label: 'Pil' },
                  { id: 'vertical_icon_card', title: 'Kartu Ikon Vertikal', label: 'Kartu' },
                  { id: 'horizontal_icon_chip', title: 'Chip Ikon Horizontal', label: 'Chip' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                {label('desain.field.layoutKategori', 'Arah Geser')}
              </label>
              <SegmentedControl<CategoryScrollMode>
                columns={3}
                value={scrollMode}
                onChange={(m) => updateContent({ categoryScrollMode: m })}
                options={[
                  { id: 'horizontal', title: 'Horizontal', label: <ArrowLeftRight className="w-3.5 h-3.5" /> },
                  { id: 'vertical', title: 'Vertikal', label: <ArrowUpDown className="w-3.5 h-3.5" /> },
                  { id: 'wrap', title: 'Baris Penuh', label: <LayoutGrid className="w-3.5 h-3.5" /> },
                ]}
              />
            </div>

            {variant !== 'pill' && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Baris Teks Label
                  </label>
                  <SegmentedControl<'1' | '2'>
                    columns={2}
                    value={c.categoryLabelLines === 2 ? '2' : '1'}
                    onChange={(val) =>
                      updateContent({ categoryLabelLines: val === '2' ? 2 : 1 })
                    }
                    options={[
                      { id: '1', title: 'Satu Baris', label: '1 Baris' },
                      { id: '2', title: 'Maksimal Dua Baris', label: '2 Baris' },
                    ]}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#17243D]">
                      Samakan Ukuran Kartu
                    </div>
                    <div className="text-[10px] text-[#51637D] leading-snug">
                      Lebar semua kartu seragam mengikuti teks terpanjang
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(c.categoryEqualCardWidth)}
                    onChange={(checked) => updateContent({ categoryEqualCardWidth: checked })}
                    label="Samakan Ukuran Kartu"
                  />
                </div>
              </div>
            )}

            {scrollMode === 'vertical' && (
              <SliderRow
                label="Tinggi Area Slide Vertikal"
                value={`${c.categoryMaxHeight ?? 112}px`}
                min={48}
                max={360}
                current={c.categoryMaxHeight ?? 112}
                onChange={(val) => updateContent({ categoryMaxHeight: val })}
              />
            )}

            <SliderRow
              label="Ukuran Font Label"
              value={`${c.categoryFontSize ?? (variant === 'pill' ? 13 : 12)}px`}
              min={10}
              max={20}
              current={c.categoryFontSize ?? (variant === 'pill' ? 13 : 12)}
              onChange={(val) => updateContent({ categoryFontSize: val })}
            />
            {variant === 'pill' && (
              <>
                <SliderRow
                  label="Lebar Tombol (Padding X)"
                  value={`${c.categoryButtonPaddingX ?? 16}px`}
                  min={8}
                  max={32}
                  current={c.categoryButtonPaddingX ?? 16}
                  onChange={(val) => updateContent({ categoryButtonPaddingX: val })}
                />
                <SliderRow
                  label="Tinggi Tombol (Padding Y)"
                  value={`${c.categoryButtonPaddingY ?? 8}px`}
                  min={4}
                  max={18}
                  current={c.categoryButtonPaddingY ?? 8}
                  onChange={(val) => updateContent({ categoryButtonPaddingY: val })}
                />
              </>
            )}
            <SliderRow
              label="Lengkung Sudut"
              value={`${c.categoryRadius ?? (variant === 'vertical_icon_card' ? 16 : variant === 'horizontal_icon_chip' ? 14 : 9999)}px`}
              min={0}
              max={32}
              current={Math.min(
                32,
                c.categoryRadius ?? (variant === 'vertical_icon_card' ? 16 : variant === 'horizontal_icon_chip' ? 14 : 24)
              )}
              onChange={(val) =>
                updateContent({
                  categoryRadius: variant === 'pill' && val >= 28 ? 9999 : val,
                })
              }
            />
            <SliderRow
              label="Jarak Antar Item"
              value={`${c.categoryGap ?? (variant === 'pill' ? 8 : 10)}px`}
              min={4}
              max={20}
              current={c.categoryGap ?? (variant === 'pill' ? 8 : 10)}
              onChange={(val) => updateContent({ categoryGap: val })}
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Latar Aktif
                </label>
                <input
                  type="color"
                  value={
                    c.categoryActiveBg ??
                    (variant === 'vertical_icon_card'
                      ? '#FCD35D'
                      : variant === 'horizontal_icon_chip'
                      ? '#FFF1EB'
                      : theme.accentColor ?? '#EA580C')
                  }
                  onChange={(e) => updateAccentContent({ categoryActiveBg: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Teks Aktif
                </label>
                <input
                  type="color"
                  value={
                    c.categoryActiveText ??
                    (variant === 'vertical_icon_card'
                      ? '#1F2937'
                      : variant === 'horizontal_icon_chip'
                      ? '#EA580C'
                      : '#FFFFFF')
                  }
                  onChange={(e) => updateContent({ categoryActiveText: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Latar Normal
                </label>
                <input
                  type="color"
                  value={c.categoryInactiveBg ?? (variant === 'pill' ? '#F1F5F9' : '#FFFFFF')}
                  onChange={(e) => updateContent({ categoryInactiveBg: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Teks Normal
                </label>
                <input
                  type="color"
                  value={c.categoryInactiveText ?? (variant === 'pill' ? '#334155' : '#4B5563')}
                  onChange={(e) => updateContent({ categoryInactiveText: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              {variant !== 'pill' && (
                <>
                  <div>
                    <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                      Kotak Ikon Normal
                    </label>
                    <input
                      type="color"
                      value={
                        c.categoryIconBoxBg && c.categoryIconBoxBg !== 'transparent'
                          ? c.categoryIconBoxBg
                          : variant === 'horizontal_icon_chip'
                          ? '#F3F5F9'
                          : '#FAFAFA'
                      }
                      onChange={(e) => updateContent({ categoryIconBoxBg: e.target.value })}
                      className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-[#8FA4BF]">
                        Kotak Ikon Aktif
                      </label>
                      {c.categoryActiveIconBoxBg && c.categoryActiveIconBoxBg !== 'transparent' && (
                        <button
                          type="button"
                          onClick={() => updateContent({ categoryActiveIconBoxBg: 'transparent' })}
                          className="text-[9.5px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer"
                        >
                          Transparan
                        </button>
                      )}
                    </div>
                    <input
                      type="color"
                      value={
                        c.categoryActiveIconBoxBg && c.categoryActiveIconBoxBg !== 'transparent'
                          ? c.categoryActiveIconBoxBg
                          : '#FFFFFF'
                      }
                      onChange={(e) => updateContent({ categoryActiveIconBoxBg: e.target.value })}
                      className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-[#8FA4BF]">
                        Bingkai Aktif
                      </label>
                      {c.categoryActiveBorderColor && c.categoryActiveBorderColor !== 'transparent' && (
                        <button
                          type="button"
                          onClick={() => updateContent({ categoryActiveBorderColor: 'transparent' })}
                          className="text-[9.5px] font-semibold text-[#51637D] hover:text-[#17243D] underline cursor-pointer"
                        >
                          Tanpa Bingkai
                        </button>
                      )}
                    </div>
                    <input
                      type="color"
                      value={
                        c.categoryActiveBorderColor && c.categoryActiveBorderColor !== 'transparent'
                          ? c.categoryActiveBorderColor
                          : '#FB923C'
                      }
                      onChange={(e) => updateContent({ categoryActiveBorderColor: e.target.value })}
                      className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        );
      }

      case 'fnb_hero_slider': {
        const archHeight = c.fnbSliderArchHeight ?? 225;
        const archCurve = c.fnbSliderArchCurve ?? 100;
        const productSize = c.fnbSliderProductSize ?? 198;
        const imageZoom = c.fnbSliderImageZoom ?? 100;
        const peekScale = c.fnbSliderPeekScale ?? 74;
        const showDots = Boolean(c.fnbSliderShowDots);
        const dotsPos = c.fnbSliderDotsPosition ?? 'below';
        return (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Lengkungan Backdrop & Proporsi Produk
              </div>
              <SliderRow
                label="Tinggi Lengkungan Atas"
                value={`${archHeight}px`}
                min={140}
                max={320}
                step={2}
                current={archHeight}
                onChange={(val) => updateContent({ fnbSliderArchHeight: val })}
              />
              <SliderRow
                label="Kedalaman Lengkungan"
                value={`${archCurve}%`}
                min={30}
                max={140}
                step={2}
                current={archCurve}
                onChange={(val) => updateContent({ fnbSliderArchCurve: val })}
              />
              <SliderRow
                label="Ukuran Produk Utama (PNG)"
                value={`${productSize}px`}
                min={120}
                max={280}
                step={2}
                current={productSize}
                onChange={(val) => updateContent({ fnbSliderProductSize: val })}
              />
              <SliderRow
                label="Scale Manual Foto Produk"
                value={`${imageZoom}%`}
                min={60}
                max={180}
                step={2}
                current={imageZoom}
                onChange={(val) => updateContent({ fnbSliderImageZoom: val })}
              />
              <SliderRow
                label="Skala Produk Samping (Peek)"
                value={`${peekScale}%`}
                min={55}
                max={92}
                step={1}
                current={peekScale}
                onChange={(val) => updateContent({ fnbSliderPeekScale: val })}
              />
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-[11px] font-medium text-[#17243D]">
                  Bayangan Siluet PNG (3D)
                </span>
                <ToggleSwitch
                  checked={c.fnbSliderDropShadow !== false}
                  onChange={(val) => updateContent({ fnbSliderDropShadow: val })}
                  label="Bayangan Siluet PNG"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Warna Latar Bawah Kartu
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={c.fnbSliderCardBg ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ fnbSliderCardBg: e.target.value })}
                    className="w-10 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                  <input
                    type="text"
                    value={c.fnbSliderCardBg ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ fnbSliderCardBg: e.target.value })}
                    className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Titik Indikator Slide
                </span>
                <ToggleSwitch
                  checked={showDots}
                  onChange={(val) => updateContent({ fnbSliderShowDots: val })}
                  label="Tampilkan titik indikator slide"
                />
              </div>
              {showDots && (
                <div>
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                    Posisi Titik Slide
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'below', label: 'Di Bawah Foto' },
                        { id: 'overlay', label: 'Mengambang Atas' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ fnbSliderDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          dotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'culinary_spin_slider': {
        const plateSize = c.culinaryPlateSize ?? 220;
        const imageZoom = c.culinaryImageZoom ?? 100;
        const spinAngle = c.culinarySpinAngle ?? 58;
        const blurOpacity = c.culinaryBlurOpacity ?? 45;
        const blurAmount = c.culinaryBlurAmount ?? 12;
        const showDots = Boolean(c.culinaryShowDots);
        const dotsPos = c.culinaryDotsPosition ?? 'below';
        return (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Proporsi Piring, Putaran & Ambient Blur
              </div>
              <SliderRow
                label="Ukuran Piring Utama (PNG)"
                value={`${plateSize}px`}
                min={140}
                max={290}
                step={2}
                current={plateSize}
                onChange={(val) => updateContent({ culinaryPlateSize: val })}
              />
              <SliderRow
                label="Scale Manual Foto PNG"
                value={`${imageZoom}%`}
                min={60}
                max={180}
                step={2}
                current={imageZoom}
                onChange={(val) => updateContent({ culinaryImageZoom: val })}
              />
              <SliderRow
                label="Sudut Putar Saat Swipe"
                value={`${spinAngle}°`}
                min={0}
                max={120}
                step={2}
                current={spinAngle}
                onChange={(val) => updateContent({ culinarySpinAngle: val })}
              />
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-[11px] font-medium text-[#17243D]">
                  Latar Ambient Blur Cermin
                </span>
                <ToggleSwitch
                  checked={c.culinaryShowAmbientBlur !== false}
                  onChange={(val) => updateContent({ culinaryShowAmbientBlur: val })}
                  label="Latar Ambient Blur Cermin"
                />
              </div>
              {c.culinaryShowAmbientBlur !== false && (
                <>
                  <SliderRow
                    label="Intensitas Blur Latar"
                    value={`${blurOpacity}%`}
                    min={10}
                    max={85}
                    step={1}
                    current={blurOpacity}
                    onChange={(val) => updateContent({ culinaryBlurOpacity: val })}
                  />
                  <SliderRow
                    label="Tingkat Keburaman (Blur)"
                    value={`${blurAmount}px`}
                    min={4}
                    max={28}
                    step={1}
                    current={blurAmount}
                    onChange={(val) => updateContent({ culinaryBlurAmount: val })}
                  />
                </>
              )}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-[11px] font-medium text-[#17243D]">
                  Bayangan Siluet Piring (3D)
                </span>
                <ToggleSwitch
                  checked={c.culinaryDropShadow !== false}
                  onChange={(val) => updateContent({ culinaryDropShadow: val })}
                  label="Bayangan Siluet Piring"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                    Warna Latar Kartu
                  </label>
                  <input
                    type="color"
                    value={c.culinaryCardBg ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ culinaryCardBg: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                    Warna Aksen Tombol
                  </label>
                  <input
                    type="color"
                    value={c.culinaryAccentColor ?? '#DC2626'}
                    onChange={(e) => updateAccentContent({ culinaryAccentColor: e.target.value })}
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Titik Indikator Slide
                </span>
                <ToggleSwitch
                  checked={showDots}
                  onChange={(val) => updateContent({ culinaryShowDots: val })}
                  label="Tampilkan titik indikator slide"
                />
              </div>
              {showDots && (
                <div>
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                    Posisi Titik Slide
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'below', label: 'Di Bawah Foto' },
                        { id: 'overlay', label: 'Mengambang Atas' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ culinaryDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          dotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'floating_product_studio': {
        const productSize = c.studioProductSize ?? 224;
        const imageZoom = c.studioImageZoom ?? 100;
        const cornerSize = c.studioCornerSize ?? 86;
        const minHeight = c.studioMinHeight ?? 430;
        const showDots = Boolean(c.studioShowDots);
        const dotsPos = c.studioDotsPosition ?? 'below';
        return (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Studio Produk Melayang & Bayangan Lantai
              </div>
              <SliderRow
                label="Ukuran Produk Utama (PNG)"
                value={`${productSize}px`}
                min={140}
                max={290}
                step={2}
                current={productSize}
                onChange={(val) => updateContent({ studioProductSize: val })}
              />
              <SliderRow
                label="Scale Manual Foto PNG"
                value={`${imageZoom}%`}
                min={60}
                max={180}
                step={2}
                current={imageZoom}
                onChange={(val) => updateContent({ studioImageZoom: val })}
              />
              <SliderRow
                label="Ukuran Miniatur Sudut Bawah"
                value={`${cornerSize}px`}
                min={56}
                max={124}
                step={2}
                current={cornerSize}
                onChange={(val) => updateContent({ studioCornerSize: val })}
              />
              <SliderRow
                label="Tinggi Area Studio"
                value={`${minHeight}px`}
                min={320}
                max={580}
                step={5}
                current={minHeight}
                onChange={(val) => updateContent({ studioMinHeight: val })}
              />
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE5EF]">
                <span className="text-[11px] font-medium text-[#17243D]">
                  Animasi Produk Melayang
                </span>
                <ToggleSwitch
                  checked={c.studioLevitateEnabled !== false}
                  onChange={(val) => updateContent({ studioLevitateEnabled: val })}
                  label="Animasi Produk Melayang"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#17243D]">
                  Bayangan Lantai Oval 3D
                </span>
                <ToggleSwitch
                  checked={c.studioGroundShadow !== false}
                  onChange={(val) => updateContent({ studioGroundShadow: val })}
                  label="Bayangan Lantai Oval 3D"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Warna Teks Studio
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={c.studioTextColor ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ studioTextColor: e.target.value })}
                    className="w-10 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                  <input
                    type="text"
                    value={c.studioTextColor ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ studioTextColor: e.target.value })}
                    className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Titik Indikator Slide
                </span>
                <ToggleSwitch
                  checked={showDots}
                  onChange={(val) => updateContent({ studioShowDots: val })}
                  label="Tampilkan titik indikator slide"
                />
              </div>
              {showDots && (
                <div>
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                    Posisi Titik Slide
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'below', label: 'Di Bawah Foto' },
                        { id: 'overlay', label: 'Mengambang Atas' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ studioDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          dotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'interactive_box_showcase': {
        const boxColor = c.boxShowcaseColor || '#F46A1F';
        const slideMode = c.boxShowcaseSlideMode === 'auto' ? 'auto' : 'manual';
        const intervalSec = c.boxShowcaseAutoIntervalSec ?? 2.5;
        const stageBg = c.boxShowcaseBgColor || '#F4F4F6';
        const BOX_PRESETS = [
          { hex: '#F46A1F', label: 'Oranye Klasik' },
          { hex: '#DC2626', label: 'Merah' },
          { hex: '#2563EB', label: 'Biru' },
          { hex: '#059669', label: 'Hijau' },
          { hex: '#1F2937', label: 'Hitam' },
          { hex: '#D97706', label: 'Amber' },
        ];
        return (
          <div className="space-y-3">
            {/* Warna Box Utama */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">Warna Box Sepatu</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={boxColor}
                  onChange={(e) => updateAccentContent({ boxShowcaseColor: e.target.value })}
                  className="w-10 h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={boxColor}
                  onChange={(e) => updateAccentContent({ boxShowcaseColor: e.target.value })}
                  className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white font-mono"
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {BOX_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    title={p.label}
                    onClick={() => updateAccentContent({ boxShowcaseColor: p.hex })}
                    style={{ backgroundColor: p.hex }}
                    className={`h-6 rounded-md border-2 cursor-pointer transition-transform hover:scale-105 ${
                      boxColor.toLowerCase() === p.hex.toLowerCase()
                        ? 'border-[#17243D] scale-105'
                        : 'border-white shadow-2xs'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Mode Slide */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">Mode Slide Animasi</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'manual', label: 'Manual Slide' },
                    { id: 'auto', label: 'Auto Slide' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ boxShowcaseSlideMode: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      slideMode === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {slideMode === 'auto' && (
                <SliderRow
                  label="Jeda Auto Slide"
                  value={`${intervalSec.toFixed(1)} dtk`}
                  min={1.5}
                  max={6}
                  step={0.5}
                  current={intervalSec}
                  onChange={(val) => updateContent({ boxShowcaseAutoIntervalSec: val })}
                />
              )}
            </div>

            {/* Ukuran Box (Lebar & Tinggi), Jarak Antar Card & Gambar */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Ukuran Box, Jarak & Gambar
                </span>
                {(c.boxShowcaseBoxWidth != null ||
                  c.boxShowcaseBoxHeight != null ||
                  c.boxShowcaseCardGap != null ||
                  (c.boxShowcaseImageScale != null && c.boxShowcaseImageScale !== 100)) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        boxShowcaseBoxWidth: undefined,
                        boxShowcaseBoxHeight: undefined,
                        boxShowcaseCardGap: undefined,
                        boxShowcaseImageScale: 100,
                      })
                    }
                    className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Reset Auto
                  </button>
                )}
              </div>
              <SliderRow
                label="Lebar Box"
                value={
                  c.boxShowcaseBoxWidth != null ? `${c.boxShowcaseBoxWidth}px` : 'Otomatis'
                }
                min={100}
                max={250}
                step={2}
                current={c.boxShowcaseBoxWidth ?? 168}
                onChange={(val) => updateContent({ boxShowcaseBoxWidth: val })}
              />
              <SliderRow
                label="Tinggi Box"
                value={
                  c.boxShowcaseBoxHeight != null ? `${c.boxShowcaseBoxHeight}px` : 'Otomatis'
                }
                min={70}
                max={220}
                step={2}
                current={c.boxShowcaseBoxHeight ?? 108}
                onChange={(val) => updateContent({ boxShowcaseBoxHeight: val })}
              />
              <SliderRow
                label="Jarak Antar Card"
                value={
                  c.boxShowcaseCardGap != null ? `${c.boxShowcaseCardGap}px` : 'Otomatis'
                }
                min={8}
                max={220}
                step={2}
                current={c.boxShowcaseCardGap ?? 56}
                onChange={(val) => updateContent({ boxShowcaseCardGap: val })}
              />
              <SliderRow
                label="Ukuran Gambar dalam Box"
                value={`${c.boxShowcaseImageScale ?? 100}%`}
                min={40}
                max={180}
                step={5}
                current={c.boxShowcaseImageScale ?? 100}
                onChange={(val) => updateContent({ boxShowcaseImageScale: val })}
              />
              <SliderRow
                label="Jarak Tepi Gambar Tutup (0px = Penuh)"
                value={`${c.boxShowcaseLidLogoPadding ?? 12}px`}
                min={0}
                max={48}
                step={1}
                current={c.boxShowcaseLidLogoPadding ?? 12}
                onChange={(val) => updateContent({ boxShowcaseLidLogoPadding: val })}
              />
              <SliderRow
                label="Ukuran Gambar Tutup Box"
                value={`${c.boxShowcaseLidLogoSize ?? 44}%`}
                min={10}
                max={100}
                step={2}
                current={c.boxShowcaseLidLogoSize ?? 44}
                onChange={(val) => updateContent({ boxShowcaseLidLogoSize: val })}
              />
            </div>

            {/* Latar Panggung */}
            <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#17243D]">
                  Warna Latar Panggung
                </label>
                {c.boxShowcaseBgColor && c.boxShowcaseBgColor !== '#F4F4F6' && (
                  <button
                    type="button"
                    onClick={() => updateContent({ boxShowcaseBgColor: '#F4F4F6' })}
                    className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={stageBg}
                  onChange={(e) => updateContent({ boxShowcaseBgColor: e.target.value })}
                  className="w-10 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={stageBg}
                  onChange={(e) => updateContent({ boxShowcaseBgColor: e.target.value })}
                  className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'orbit_menu_showcase': {
        const backdropColor = c.orbitMenuBackdropColor || '#FBEAE0';
        const surfaceColor = c.orbitMenuSurfaceColor || '#FFFFFF';
        const trackColor = c.orbitMenuTrackColor || '#B8A398';
        const arrowColor = c.orbitMenuArrowColor || '#E16B8C';
        const accentColor = c.orbitMenuAccentColor || '#E16B8C';
        const heroSize = c.orbitMenuHeroSize ?? 176;
        const thumbSize = c.orbitMenuThumbSize ?? 54;
        const BACKDROP_PRESETS = [
          { hex: '#FBEAE0', label: 'Peach Lembut' },
          { hex: '#FEF3C7', label: 'Krem Hangat' },
          { hex: '#DCFCE7', label: 'Mint Segar' },
          { hex: '#FCE7F3', label: 'Blush Pink' },
          { hex: '#E0F2FE', label: 'Biru Langit' },
          { hex: '#EDE9FE', label: 'Lavender' },
        ];
        return (
          <div className="space-y-3">
            {/* Warna Latar Atas (Lengkungan Orbit) */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">Warna Latar Orbit Atas</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={backdropColor}
                  onChange={(e) => updateContent({ orbitMenuBackdropColor: e.target.value })}
                  className="w-10 h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={backdropColor}
                  onChange={(e) => updateContent({ orbitMenuBackdropColor: e.target.value })}
                  className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white font-mono"
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {BACKDROP_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    title={p.label}
                    onClick={() => updateContent({ orbitMenuBackdropColor: p.hex })}
                    style={{ backgroundColor: p.hex }}
                    className={`h-6 rounded-md border-2 cursor-pointer transition-transform hover:scale-105 ${
                      backdropColor.toLowerCase() === p.hex.toLowerCase()
                        ? 'border-[#17243D] scale-105'
                        : 'border-white shadow-2xs'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Warna Permukaan Card, Garis Orbit & Panah */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">Warna Card, Garis & Tombol</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Card Bawah
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={surfaceColor}
                      onChange={(e) => updateContent({ orbitMenuSurfaceColor: e.target.value })}
                      className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                    />
                    <input
                      type="text"
                      value={surfaceColor}
                      onChange={(e) => updateContent({ orbitMenuSurfaceColor: e.target.value })}
                      className="min-w-0 flex-1 px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Garis Orbit
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={trackColor}
                      onChange={(e) => updateContent({ orbitMenuTrackColor: e.target.value })}
                      className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                    />
                    <input
                      type="text"
                      value={trackColor}
                      onChange={(e) => updateContent({ orbitMenuTrackColor: e.target.value })}
                      className="min-w-0 flex-1 px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Ikon Panah
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={arrowColor}
                      onChange={(e) => updateContent({ orbitMenuArrowColor: e.target.value })}
                      className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                    />
                    <input
                      type="text"
                      value={arrowColor}
                      onChange={(e) => updateContent({ orbitMenuArrowColor: e.target.value })}
                      className="min-w-0 flex-1 px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                    Warna Aksen
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) =>
                        updateAccentContent({
                          orbitMenuAccentColor: e.target.value,
                          orbitMenuFloatingCartBg: e.target.value,
                        })
                      }
                      className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white shrink-0"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) =>
                        updateAccentContent({
                          orbitMenuAccentColor: e.target.value,
                          orbitMenuFloatingCartBg: e.target.value,
                        })
                      }
                      className="min-w-0 flex-1 px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Ukuran Piring Utama & Mini Orbit */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">Ukuran Piring & Orbit</span>
                {(heroSize !== 176 || thumbSize !== 54) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        orbitMenuHeroSize: 176,
                        orbitMenuThumbSize: 54,
                      })
                    }
                    className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <SliderRow
                label="Ukuran Menu Utama (Tengah)"
                value={`${heroSize}px`}
                min={120}
                max={230}
                step={2}
                current={heroSize}
                onChange={(val) => updateContent({ orbitMenuHeroSize: val })}
              />
              <SliderRow
                label="Ukuran Menu Kecil (Orbit)"
                value={`${thumbSize}px`}
                min={34}
                max={78}
                step={2}
                current={thumbSize}
                onChange={(val) => updateContent({ orbitMenuThumbSize: val })}
              />
            </div>

            {/* Prioritas Tampilan Layar & Slot Lengkung Atas */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div>
                <span className="block text-xs font-bold text-[#17243D]">
                  Prioritas Tampilan Layar
                </span>
                <p className="text-[10px] text-[#5B6B82] mt-0.5 leading-snug">
                  Menjaga menu (termasuk 2–5 menu) tetap tampil seimbang di lengkung atas layar tanpa tertutup lengkungan putih.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'screen_priority', label: 'Prioritas Layar' },
                    { id: 'full_orbit', label: 'Orbit Penuh 360°' },
                  ] as const
                ).map((opt) => {
                  const currentMode =
                    c.orbitMenuDisplayMode === 'full_orbit' ? 'full_orbit' : 'screen_priority';
                  const active = currentMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ orbitMenuDisplayMode: opt.id })}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#00A872] text-white border-[#00A872] shadow-xs'
                          : 'bg-white text-[#334155] border-[#DCE5EF] hover:border-[#94A3B8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Jumlah Menu di Lengkung Layar
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 3, label: '3' },
                      { id: 4, label: '4' },
                      { id: 5, label: '5' },
                    ] as const
                  ).map((opt) => {
                    const currentSlots = c.orbitMenuVisibleSlots ?? 'auto';
                    const active = currentSlots === opt.id;
                    return (
                      <button
                        key={String(opt.id)}
                        type="button"
                        onClick={() => updateContent({ orbitMenuVisibleSlots: opt.id })}
                        className={`px-1.5 py-1 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#334155] border-[#DCE5EF] hover:border-[#94A3B8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'product_box_reveal': {
        const boxColor = c.boxRevealColor || '#5C3626';
        const stageBg = c.boxRevealBgColor || '#EFEFEF';
        const boxSize = c.boxRevealBoxSize ?? 220;
        const borderThick = c.boxRevealBorderThickness ?? 18;
        const boxShape = c.boxRevealBoxShape || 'square';
        const cornerRadius = c.boxRevealBoxCornerRadius ?? 24;
        const lidOpenStyle = c.boxRevealLidOpenStyle || 'hinge_top';
        const innerRimAccent = Boolean(c.boxRevealInnerRimAccent);
        const innerRimColor = c.boxRevealInnerRimColor || '#D4AF37';
        const shadowIntensity = c.boxRevealShadowIntensity ?? 100;
        const lidLogoSize = c.boxRevealLidLogoSize ?? 44;
        const lidLogoPadding = c.boxRevealLidLogoPadding ?? 12;
        const zoomEnabled = c.boxRevealZoomEffectEnabled !== false;
        const zoomStart = c.boxRevealProductZoomStart ?? 118;
        const zoomEnd = c.boxRevealProductZoomEnd ?? 100;
        const WOOD_PRESETS = [
          { hex: '#5C3626', label: 'Walnut' },
          { hex: '#4A3F36', label: 'Espresso' },
          { hex: '#A9866A', label: 'Teak' },
          { hex: '#2D2927', label: 'Ebony' },
          { hex: '#6E2C22', label: 'Mahogany' },
          { hex: '#C2A88D', label: 'Natural Oak' },
        ];
        const applyColorToAllBoxes = (hex: string) => {
          const items = c.boxRevealItems ?? [];
          updateAccentContent({
            boxRevealColor: hex,
            boxRevealFloatingCartBg: hex,
            boxRevealItems: items.map((it) => ({ ...it, boxColorOverride: hex })),
          });
        };
        return (
          <div className="space-y-3">
            {/* Bentuk Box (Kotak / Melengkung / Bulat) & Gaya Buka Tutup */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">Bentuk Box & Gaya Tutup</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'square', label: 'Kotak' },
                    { id: 'rounded', label: 'Melengkung' },
                    { id: 'circle', label: 'Bulat' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ boxRevealBoxShape: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      boxShape === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {boxShape === 'rounded' && (
                <SliderRow
                  label="Kelengkungan Sudut Box"
                  value={`${cornerRadius}px`}
                  min={4}
                  max={90}
                  step={2}
                  current={cornerRadius}
                  onChange={(val) => updateContent({ boxRevealBoxCornerRadius: val })}
                />
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                  Gaya / Arah Buka Tutup
                </label>
                <select
                  value={lidOpenStyle}
                  onChange={(e) =>
                    updateContent({
                      boxRevealLidOpenStyle: e.target.value as
                        | 'hinge_top'
                        | 'hinge_left'
                        | 'hinge_right'
                        | 'lift'
                        | 'spin_lift',
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="hinge_top">Engsel Atas (Buka ke Atas)</option>
                  <option value="hinge_left">Engsel Kiri (Buka ke Kiri)</option>
                  <option value="hinge_right">Engsel Kanan (Buka ke Kanan)</option>
                  <option value="lift">Angkat / Lepas Tutup (Cocok Box Bulat)</option>
                  <option value="spin_lift">Putar & Angkat (Tutup Bulat Elegan)</option>
                </select>
              </div>
              <div className="pt-1 border-t border-[#DCE5EF] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Ring Aksen Tepi Dalam & Tutup
                  </span>
                  <ToggleSwitch
                    checked={innerRimAccent}
                    onChange={(val) => updateContent({ boxRevealInnerRimAccent: val })}
                    label="Ring Aksen Tepi"
                  />
                </div>
                {innerRimAccent && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={innerRimColor}
                      onChange={(e) => updateContent({ boxRevealInnerRimColor: e.target.value })}
                      className="w-9 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={innerRimColor}
                      onChange={(e) => updateContent({ boxRevealInnerRimColor: e.target.value })}
                      className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                    />
                  </div>
                )}
              </div>
              <SliderRow
                label="Intensitas Bayangan Box"
                value={`${shadowIntensity}%`}
                min={0}
                max={100}
                step={5}
                current={shadowIntensity}
                onChange={(val) => updateContent({ boxRevealShadowIntensity: val })}
              />
            </div>

            {/* Warna Kotak */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">Warna Kotak</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={boxColor}
                  onChange={(e) => applyColorToAllBoxes(e.target.value)}
                  className="w-10 h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={boxColor}
                  onChange={(e) => applyColorToAllBoxes(e.target.value)}
                  className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white font-mono"
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {WOOD_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    title={p.label}
                    onClick={() => applyColorToAllBoxes(p.hex)}
                    style={{ backgroundColor: p.hex }}
                    className={`h-6 rounded-md border-2 cursor-pointer transition-transform hover:scale-105 ${
                      boxColor.toLowerCase() === p.hex.toLowerCase()
                        ? 'border-[#17243D] scale-105'
                        : 'border-white shadow-2xs'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Ukuran Box & Ketebalan Outline Box Dalam */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#17243D]">
                  {boxShape === 'circle'
                    ? 'Diameter & Ketebalan Box Bulat'
                    : 'Ukuran & Ketebalan Kotak'}
                </span>
                {(boxSize !== 220 || borderThick !== 18) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        boxRevealBoxSize: 220,
                        boxRevealBorderThickness: 18,
                      })
                    }
                    className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <SliderRow
                label={boxShape === 'circle' ? 'Diameter Box Bulat' : 'Ukuran Kotak'}
                value={`${boxSize}px`}
                min={140}
                max={300}
                step={4}
                current={boxSize}
                onChange={(val) => updateContent({ boxRevealBoxSize: val })}
              />
              <SliderRow
                label="Ketebalan Outline Box Dalam"
                value={`${borderThick}px`}
                min={1}
                max={36}
                step={1}
                current={borderThick}
                onChange={(val) => updateContent({ boxRevealBorderThickness: val })}
              />
              <SliderRow
                label="Jarak Tepi Gambar Tutup (0px = Penuh)"
                value={`${lidLogoPadding}px`}
                min={0}
                max={48}
                step={1}
                current={lidLogoPadding}
                onChange={(val) => updateContent({ boxRevealLidLogoPadding: val })}
              />
              <SliderRow
                label="Ukuran Gambar Tutup Kotak"
                value={`${lidLogoSize}%`}
                min={10}
                max={100}
                step={2}
                current={lidLogoSize}
                onChange={(val) => updateContent({ boxRevealLidLogoSize: val })}
              />
            </div>

            {/* Efek Zoom Out Produk dalam Box */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Zoom Out Produk dalam Box
                </span>
                <ToggleSwitch
                  checked={zoomEnabled}
                  onChange={(val) => updateContent({ boxRevealZoomEffectEnabled: val })}
                  label="Zoom Out Produk"
                />
              </div>
              {zoomEnabled && (
                <>
                  <SliderRow
                    label="Skala Awal (Saat Membuka)"
                    value={`${zoomStart}%`}
                    min={60}
                    max={170}
                    step={2}
                    current={zoomStart}
                    onChange={(val) => updateContent({ boxRevealProductZoomStart: val })}
                  />
                  <SliderRow
                    label="Skala Akhir (Posisi Diam)"
                    value={`${zoomEnd}%`}
                    min={50}
                    max={150}
                    step={2}
                    current={zoomEnd}
                    onChange={(val) => updateContent({ boxRevealProductZoomEnd: val })}
                  />
                </>
              )}
            </div>

            {/* Warna Latar Panggung */}
            <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#17243D]">
                  Warna Latar Panggung
                </label>
                {c.boxRevealBgColor && c.boxRevealBgColor !== '#EFEFEF' && (
                  <button
                    type="button"
                    onClick={() => updateContent({ boxRevealBgColor: '#EFEFEF' })}
                    className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={stageBg}
                  onChange={(e) => updateContent({ boxRevealBgColor: e.target.value })}
                  className="w-10 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={stageBg}
                  onChange={(e) => updateContent({ boxRevealBgColor: e.target.value })}
                  className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white font-mono"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'mix_rasa': {
        const cardBg = c.mixRasaBgColor || '#FFFFFF';
        const accentColor = c.mixRasaAccentColor || '#EA6314';
        const dividerWidth = Math.max(0, Math.min(20, Number(c.mixRasaDividerWidth ?? 4)));
        const dividerColor = c.mixRasaDividerColor || '#FFFFFF';
        const showBack = c.mixRasaShowBackButton !== false;
        const centerHeader = Boolean(c.mixRasaCenterHeader);
        return (
          <div className="space-y-3">
            {/* Tata Letak Header */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-xs font-bold text-[#17243D]">Tata Letak Header</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Tampilkan Tombol Back</span>
                <ToggleSwitch
                  checked={showBack}
                  onChange={(val) => updateContent({ mixRasaShowBackButton: val })}
                  label="Tampilkan Tombol Back"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#17243D]">Judul Produk di Tengah</span>
                <ToggleSwitch
                  checked={centerHeader}
                  onChange={(val) => updateContent({ mixRasaCenterHeader: val })}
                  label="Judul Produk di Tengah"
                />
              </div>
            </div>

            {/* Warna Kartu & Aksen */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">Warna & Sudut Kartu</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar Kartu
                  </label>
                  <input
                    type="color"
                    value={cardBg}
                    onChange={(e) => updateContent({ mixRasaBgColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Warna Aksen Utama
                  </label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => updateContent({ mixRasaAccentColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <SliderRow
                label="Ukuran Foto Produk (Bundar)"
                value={`${Math.max(150, Math.min(320, Number(c.mixRasaPreviewSize ?? 232)))}px`}
                min={150}
                max={320}
                step={2}
                current={Math.max(150, Math.min(320, Number(c.mixRasaPreviewSize ?? 232)))}
                onChange={(val) => updateContent({ mixRasaPreviewSize: val })}
              />
              <SliderRow
                label="Ketebalan Garis Pemisah"
                value={dividerWidth === 0 ? '0px (Tanpa Garis)' : `${dividerWidth}px`}
                min={0}
                max={20}
                step={1}
                current={dividerWidth}
                onChange={(val) => updateContent({ mixRasaDividerWidth: val })}
              />
              <div>
                <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                  Warna Garis Pemisah
                </label>
                <input
                  type="color"
                  value={dividerColor}
                  onChange={(e) => updateContent({ mixRasaDividerColor: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              <SliderRow
                label="Kelengkungan Sudut Kartu"
                value={`${s.borderRadius ?? 24}px`}
                min={0}
                max={36}
                step={2}
                current={s.borderRadius ?? 24}
                onChange={(val) => updateStyle({ borderRadius: val })}
              />
            </div>
          </div>
        );
      }

      case 'slide_mix_rasa': {
        const previewSize = Math.max(150, Math.min(320, Number(c.slideMixPreviewSize ?? 236)));
        const peekSize = Math.max(56, Math.min(160, Number(c.slideMixPeekSize ?? 102)));
        const peekOpacity = Math.max(10, Math.min(100, Number(c.slideMixPeekOpacity ?? 58)));
        const itemGap = Math.max(0, Math.min(64, Number(c.slideMixItemGap ?? 22)));
        const transitionMs = Math.max(180, Math.min(900, Number(c.slideMixTransitionMs ?? 420)));
        const dividerWidth = Math.max(0, Math.min(20, Number(c.slideMixDividerWidth ?? 4)));
        const accentColor = c.slideMixAccentColor || '#EA6314';
        const bgColor = c.slideMixBgColor || '#FFFFFF';
        const dividerColor = c.slideMixDividerColor || '#FFFFFF';
        const showBack = c.slideMixShowBackButton !== false;
        const centerHeader = c.slideMixCenterHeader !== false;
        const buttonSize =
          c.slideMixButtonSize === 'sm' || c.slideMixButtonSize === 'lg'
            ? c.slideMixButtonSize
            : 'md';
        const buttonDisplay =
          c.slideMixButtonDisplay === 'icon_only' ? 'icon_only' : 'icon_text';
        const buttonLayout = c.slideMixButtonLayout === 'row' ? 'row' : 'stack';

        return (
          <div className="space-y-3">
            {/* Header Layout */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">Tata Letak Header</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#17243D]">Tampilkan Tombol Kembali</span>
                <ToggleSwitch
                  checked={showBack}
                  onChange={(val) => updateContent({ slideMixShowBackButton: val })}
                  label="Tampilkan Tombol Kembali"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DCE5EF]/80">
                <span className="text-[11px] font-medium text-[#17243D]">Judul Produk di Tengah</span>
                <ToggleSwitch
                  checked={centerHeader}
                  onChange={(val) => updateContent({ slideMixCenterHeader: val })}
                  label="Judul Produk di Tengah"
                />
              </div>
            </div>

            {/* Ukuran, Jarak & Animasi Slide */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">
                Ukuran, Jarak &amp; Animasi Slide
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Diameter Produk Utama (Tengah)</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{previewSize}px</span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={320}
                  step={2}
                  value={previewSize}
                  onChange={(e) => updateContent({ slideMixPreviewSize: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Ukuran Produk Atas &amp; Bawah</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{peekSize}px</span>
                </div>
                <input
                  type="range"
                  min={56}
                  max={160}
                  step={2}
                  value={peekSize}
                  onChange={(e) => updateContent({ slideMixPeekSize: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Jarak Antar Produk (Atas &amp; Bawah Sama)</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{itemGap}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={2}
                  value={itemGap}
                  onChange={(e) => updateContent({ slideMixItemGap: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Opasitas Produk Atas &amp; Bawah</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{peekOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={2}
                  value={peekOpacity}
                  onChange={(e) => updateContent({ slideMixPeekOpacity: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Durasi Animasi Transisi Slide</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{transitionMs}ms</span>
                </div>
                <input
                  type="range"
                  min={180}
                  max={900}
                  step={20}
                  value={transitionMs}
                  onChange={(e) => updateContent({ slideMixTransitionMs: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Ketebalan Garis Pemisah</span>
                  <span className="font-bold text-[#17243D] tabular-nums">
                    {dividerWidth === 0 ? '0px (Tanpa Garis)' : `${dividerWidth}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={dividerWidth}
                  onChange={(e) => updateContent({ slideMixDividerWidth: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                  Warna Garis Pemisah
                </label>
                <input
                  type="color"
                  value={dividerColor}
                  onChange={(e) => updateContent({ slideMixDividerColor: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
            </div>

            {/* Ukuran & Tampilan Tombol Aksi */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="text-[11px] font-bold text-[#17243D]">
                Tombol Gabung Rasa &amp; WhatsApp
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'icon_text', label: 'Ikon + Teks' },
                    { id: 'icon_only', label: 'Ikon Saja' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ slideMixButtonDisplay: opt.id })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      buttonDisplay === opt.id
                        ? 'bg-[#EA6314] text-white border-[#EA6314]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'sm', label: 'Kecil' },
                    { id: 'md', label: 'Sedang' },
                    { id: 'lg', label: 'Besar' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ slideMixButtonSize: opt.id })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      buttonSize === opt.id
                        ? 'bg-[#EA6314] text-white border-[#EA6314]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {buttonDisplay === 'icon_text' && (
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'stack', label: 'Tumpuk Vertikal' },
                      { id: 'row', label: 'Sejajar Horizontal' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateContent({ slideMixButtonLayout: opt.id })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        buttonLayout === opt.id
                          ? 'bg-[#EA6314] text-white border-[#EA6314]'
                          : 'bg-white text-[#51637D] border-[#DCE5EF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Warna & Sudut Kartu */}
            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
              <div className="text-[11px] font-bold text-[#17243D]">Warna &amp; Sudut Kartu</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar Kartu
                  </label>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => updateContent({ slideMixBgColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Warna Aksen
                  </label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => updateAccentContent({ slideMixAccentColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#51637D] mb-1">
                  <span>Radius Sudut Kartu</span>
                  <span className="font-bold text-[#17243D] tabular-nums">{s.borderRadius ?? 24}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={36}
                  step={2}
                  value={s.borderRadius ?? 24}
                  onChange={(e) => updateStyle({ borderRadius: Number(e.target.value) })}
                  className="w-full accent-[#EA6314] cursor-pointer"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'fnb_catalog': {
        const subId = selectedSubLayer?.id ?? null;
        const parsedItemSub = parseFnbItemSubLayerId(subId);
        const fnbItems = c.fnbItems ?? [];
        const activeAccent = c.fnbAccentColor ?? theme.accentColor ?? '#EA580C';

        const updateFnbItemByKey = (itemKey: string, patch: Partial<FnbMenuItem>) => {
          updateContent({
            fnbItems: fnbItems.map((it, idx) =>
              String(it.id || idx) === itemKey ? { ...it, ...patch } : it
            ),
          });
        };

        const renderFnbPriceAccentControl = () => (
          <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
            <label className="block text-[11px] font-bold text-[#17243D]">
              Warna Aksen Harga &amp; Tombol Menu
            </label>
            <input
              type="color"
              value={c.fnbAccentColor ?? '#EA580C'}
              onChange={(e) => updateAccentContent({ fnbAccentColor: e.target.value })}
              className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
            />
          </div>
        );

        // 1) PER-ITEM OR INNER ITEM SUB-LAYER (fnb_<key>, fnb_img_<key>, fnb_info_<key>, fnb_action_<key>)
        if (parsedItemSub) {
          const activeItem = findFnbItemBySubLayerKey(fnbItems, parsedItemSub.itemKey);
          if (activeItem) {
            const itemKey = parsedItemSub.itemKey;
            const geo = resolveFnbItemImageGeometry(activeItem, c, activeAccent);
            const focusKind = parsedItemSub.kind;

            const resetItemVisuals = () => {
              updateFnbItemByKey(itemKey, {
                imageShape: undefined,
                imageRadius: undefined,
                imageSize: undefined,
                imageZoom: undefined,
                imageFit: undefined,
                imagePadding: undefined,
                imagePositionX: undefined,
                imagePositionY: undefined,
                imageBgColor: undefined,
                imageBorderColor: undefined,
                imageBorderWidth: undefined,
                cardBgColor: undefined,
                accentColor: undefined,
                badgeBgColor: undefined,
                badgeTextColor: undefined,
              });
            };

            const applyPhotoStyleToAll = () => {
              updateContent({
                fnbItemImageShape: geo.shape,
                fnbItemImageRadius:
                  typeof activeItem.imageRadius === 'number'
                    ? activeItem.imageRadius
                    : c.fnbItemImageRadius ?? 12,
                fnbItemImageSize: geo.baseSize,
                imageZoom: geo.zoom,
                fnbItemImageFit: geo.fit,
                fnbItemImagePadding: geo.padding,
                fnbItemImageBg: activeItem.imageBgColor || c.fnbItemImageBg,
                fnbItems: fnbItems.map((it) => ({
                  ...it,
                  imageShape: geo.shape,
                  imageRadius:
                    typeof activeItem.imageRadius === 'number'
                      ? activeItem.imageRadius
                      : c.fnbItemImageRadius ?? 12,
                  imageSize: geo.baseSize,
                  imageZoom: geo.zoom,
                  imageFit: geo.fit,
                  imagePadding: geo.padding,
                  imagePositionX: geo.posX,
                  imagePositionY: geo.posY,
                  imageBgColor: activeItem.imageBgColor,
                  imageBorderColor: activeItem.imageBorderColor,
                  imageBorderWidth: activeItem.imageBorderWidth,
                })),
              });
            };

            const showPhotoSection = focusKind === 'card' || focusKind === 'img';
            const showCardInfoSection = focusKind === 'card' || focusKind === 'info';
            const showActionSection = focusKind === 'card' || focusKind === 'action';

            return (
              <div className="space-y-3">
                {/* Item Header & Quick Sub-Layer Part Switcher */}
                <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#00A872]">
                        {focusKind === 'img'
                          ? 'Layer Gambar & Shape'
                          : focusKind === 'info'
                          ? 'Layer Badge, Judul & Deskripsi'
                          : focusKind === 'action'
                          ? 'Layer Harga & Tombol'
                          : 'Pengaturan Item Khusus'}
                      </div>
                      <div className="text-xs font-bold text-[#17243D] truncate">
                        {activeItem.title || 'Menu F&B'}
                      </div>
                    </div>
                    {geo.hasPerItemOverride && (
                      <button
                        type="button"
                        onClick={resetItemVisuals}
                        title="Reset gaya item ke default katalog"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    )}
                  </div>

                  {onSelectSubLayer && (
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { id: `fnb_${itemKey}`, label: 'Kartu' },
                        { id: `fnb_img_${itemKey}`, label: 'Gambar' },
                        { id: `fnb_info_${itemKey}`, label: 'Info' },
                        { id: `fnb_action_${itemKey}`, label: 'Harga' },
                      ].map((tab) => {
                        const active = subId === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => onSelectSubLayer(selectedBlock.id, tab.id)}
                            className={`py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Per-Item Photo & Shape Controls */}
                {showPhotoSection && (
                  <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#17243D]">
                        Gambar Produk & Shape
                      </span>
                      <span className="text-[11px] font-mono text-[#51637D] tabular-nums">
                        {geo.frameWidth}×{geo.frameHeight}px · {geo.zoom}%
                      </span>
                    </div>

                    {/* Bentuk Shape */}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Bentuk Shape Foto
                      </label>
                      <div className="grid grid-cols-5 gap-1">
                        {FNB_IMAGE_SHAPE_OPTIONS.map((opt) => {
                          const active = geo.shape === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, { imageShape: opt.id })
                              }
                              className={`py-1.5 px-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                                  : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#94A3B8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {geo.shape === 'rounded' && (
                      <SliderRow
                        label="Radius Sudut Shape"
                        value={`${activeItem.imageRadius ?? c.fnbItemImageRadius ?? 12}px`}
                        min={0}
                        max={40}
                        current={activeItem.imageRadius ?? c.fnbItemImageRadius ?? 12}
                        onChange={(val) =>
                          updateFnbItemByKey(itemKey, { imageRadius: val })
                        }
                      />
                    )}

                    {/* Ukuran Frame Shape */}
                    <SliderRow
                      label="Ukuran Frame Shape"
                      value={`${geo.baseSize}px`}
                      min={44}
                      max={160}
                      current={geo.baseSize}
                      onChange={(val) => updateFnbItemByKey(itemKey, { imageSize: val })}
                    />

                    {/* Besar Gambar dalam Shape (Zoom/Scale) */}
                    <PhotoScaleControl
                      label="Besar Gambar dalam Shape"
                      value={geo.zoom}
                      min={40}
                      max={260}
                      onChange={(val) => updateFnbItemByKey(itemKey, { imageZoom: val })}
                      hint="Perbesar atau perkecil foto di dalam bingkai shape tanpa mengubah ukuran kartu."
                    />

                    {/* Mode Pas Gambar */}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Mode Pas Gambar
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'cover', label: 'Penuh (Cover)' },
                            { id: 'contain', label: 'Utuh (Contain)' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateFnbItemByKey(itemKey, { imageFit: opt.id })}
                            className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                              geo.fit === opt.id
                                ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                                : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#94A3B8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Padding dalam Shape */}
                    <SliderRow
                      label="Jarak Dalam Shape (Padding)"
                      value={`${geo.padding}px`}
                      min={0}
                      max={24}
                      current={geo.padding}
                      onChange={(val) =>
                        updateFnbItemByKey(itemKey, { imagePadding: val })
                      }
                    />

                    {/* Posisi Fokus Foto X & Y */}
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#17243D]">
                          Posisi Fokus Gambar
                        </span>
                        {(geo.posX !== 50 || geo.posY !== 50) && (
                          <button
                            type="button"
                            onClick={() =>
                              updateFnbItemByKey(itemKey, {
                                imagePositionX: 50,
                                imagePositionY: 50,
                              })
                            }
                            className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                          >
                            Tengah (50%)
                          </button>
                        )}
                      </div>
                      <SliderRow
                        label="Geser Horizontal (X)"
                        value={`${geo.posX}%`}
                        min={0}
                        max={100}
                        current={geo.posX}
                        onChange={(val) =>
                          updateFnbItemByKey(itemKey, { imagePositionX: val })
                        }
                      />
                      <SliderRow
                        label="Geser Vertikal (Y)"
                        value={`${geo.posY}%`}
                        min={0}
                        max={100}
                        current={geo.posY}
                        onChange={(val) =>
                          updateFnbItemByKey(itemKey, { imagePositionY: val })
                        }
                      />
                    </div>

                    {/* Warna Latar & Bingkai Shape */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-medium text-[#51637D]">
                            Latar Shape
                          </label>
                          {activeItem.imageBgColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, { imageBgColor: undefined })
                              }
                              className="text-[11px] text-[#00A872] hover:underline cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                        <input
                          type="color"
                          value={
                            activeItem.imageBgColor ||
                            c.fnbItemImageBg ||
                            '#F1F5F9'
                          }
                          onChange={(e) =>
                            updateFnbItemByKey(itemKey, {
                              imageBgColor: e.target.value,
                            })
                          }
                          className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-medium text-[#51637D]">
                            Bingkai Shape
                          </label>
                          {activeItem.imageBorderColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, {
                                  imageBorderColor: undefined,
                                  imageBorderWidth: 0,
                                })
                              }
                              className="text-[11px] text-[#00A872] hover:underline cursor-pointer"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <input
                          type="color"
                          value={activeItem.imageBorderColor || '#CBD5E1'}
                          onChange={(e) =>
                            updateFnbItemByKey(itemKey, {
                              imageBorderColor: e.target.value,
                              imageBorderWidth:
                                activeItem.imageBorderWidth && activeItem.imageBorderWidth > 0
                                  ? activeItem.imageBorderWidth
                                  : 1,
                            })
                          }
                          className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                        />
                      </div>
                    </div>

                    <SliderRow
                      label="Tebal Bingkai Shape"
                      value={`${geo.borderWidth}px`}
                      min={0}
                      max={4}
                      current={geo.borderWidth}
                      onChange={(val) =>
                        updateFnbItemByKey(itemKey, {
                          imageBorderWidth: val,
                          imageBorderColor:
                            val > 0 ? activeItem.imageBorderColor || '#CBD5E1' : undefined,
                        })
                      }
                    />

                    <button
                      type="button"
                      onClick={applyPhotoStyleToAll}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[#00C98A]/50 bg-[#ECFDF6] text-[#047857] text-[11px] font-bold hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                    >
                      Terapkan Gaya Foto ini ke Semua Menu ({fnbItems.length})
                    </button>
                  </div>
                )}

                {/* Per-Item Badge, Card BG & Typography Info */}
                {showCardInfoSection && (
                  <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-2.5">
                    <div className="text-xs font-bold text-[#17243D]">
                      Gaya Kartu & Badge Item
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-medium text-[#51637D]">
                            Kartu
                          </label>
                          {activeItem.cardBgColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, { cardBgColor: undefined })
                              }
                              className="text-[11px] text-[#00A872] cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                        <input
                          type="color"
                          value={activeItem.cardBgColor || c.fnbCardBg || theme.cardBg || '#FFFFFF'}
                          onChange={(e) =>
                            updateFnbItemByKey(itemKey, { cardBgColor: e.target.value })
                          }
                          className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-medium text-[#51637D]">
                            Latar Badge
                          </label>
                          {activeItem.badgeBgColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, { badgeBgColor: undefined })
                              }
                              className="text-[11px] text-[#00A872] cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                        <input
                          type="color"
                          value={activeItem.badgeBgColor || '#F1F5F9'}
                          onChange={(e) =>
                            updateFnbItemByKey(itemKey, { badgeBgColor: e.target.value })
                          }
                          className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-medium text-[#51637D]">
                            Teks Badge
                          </label>
                          {activeItem.badgeTextColor && (
                            <button
                              type="button"
                              onClick={() =>
                                updateFnbItemByKey(itemKey, { badgeTextColor: undefined })
                              }
                              className="text-[11px] text-[#00A872] cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                        <input
                          type="color"
                          value={activeItem.badgeTextColor || '#334155'}
                          onChange={(e) =>
                            updateFnbItemByKey(itemKey, { badgeTextColor: e.target.value })
                          }
                          className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                        />
                      </div>
                    </div>
                    {focusKind === 'info' && (
                      <>
                        <SliderRow
                          label="Ukuran Judul Menu (Global)"
                          value={`${c.fnbItemTitleSize ?? 15}px`}
                          min={12}
                          max={24}
                          current={c.fnbItemTitleSize ?? 15}
                          onChange={(val) => updateContent({ fnbItemTitleSize: val })}
                        />
                        <SliderRow
                          label="Ukuran Deskripsi (Global)"
                          value={`${c.fnbItemDescSize ?? 12}px`}
                          min={10}
                          max={18}
                          current={c.fnbItemDescSize ?? 12}
                          onChange={(val) => updateContent({ fnbItemDescSize: val })}
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Per-Item Price & Action Accent */}
                {showActionSection && (
                  <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#17243D]">
                        Warna Harga & Tombol Item
                      </span>
                      {activeItem.accentColor && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFnbItemByKey(itemKey, { accentColor: undefined })
                          }
                          className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                        >
                          Ikut Katalog
                        </button>
                      )}
                    </div>
                    <input
                      type="color"
                      value={activeItem.accentColor || activeAccent}
                      onChange={(e) =>
                        updateFnbItemByKey(itemKey, { accentColor: e.target.value })
                      }
                      className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                    {focusKind === 'action' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                          Teks Tombol Tambah (Semua Item)
                        </label>
                        <input
                          type="text"
                          value={c.fnbButtonLabel ?? 'Tambah'}
                          onChange={(e) => updateContent({ fnbButtonLabel: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Visibility Toggle */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF]">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Sembunyikan Item dari Katalog
                  </span>
                  <ToggleSwitch
                    checked={Boolean(activeItem.hidden)}
                    onChange={(val) => updateFnbItemByKey(itemKey, { hidden: val })}
                    label="Sembunyikan item dari katalog"
                  />
                </div>
              </div>
            );
          }
        }

        // 2) STRUCTURAL SUB-LAYERS
        if (subId === 'fnb_categories') {
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <span className="text-xs font-bold text-[#17243D]">Tampilkan Tab Kategori</span>
                <ToggleSwitch
                  checked={Boolean(c.fnbShowCategories)}
                  onChange={(val) => updateContent({ fnbShowCategories: val })}
                  label="Tampilkan tab kategori"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar Tab Aktif
                  </label>
                  <input
                    type="color"
                    value={c.fnbCategoryActiveBg ?? activeAccent}
                    onChange={(e) => updateContent({ fnbCategoryActiveBg: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Teks Tab Aktif
                  </label>
                  <input
                    type="color"
                    value={c.fnbCategoryActiveText ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ fnbCategoryActiveText: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar Tab Normal
                  </label>
                  <input
                    type="color"
                    value={c.fnbCategoryInactiveBg ?? '#F1F5F9'}
                    onChange={(e) => updateContent({ fnbCategoryInactiveBg: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Teks Tab Normal
                  </label>
                  <input
                    type="color"
                    value={c.fnbCategoryInactiveText ?? '#334155'}
                    onChange={(e) => updateContent({ fnbCategoryInactiveText: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <SliderRow
                label="Radius Sudut Tab"
                value={`${Math.min(32, c.fnbCategoryRadius ?? 32)}px`}
                min={4}
                max={32}
                current={Math.min(32, c.fnbCategoryRadius ?? 32)}
                onChange={(val) =>
                  updateContent({ fnbCategoryRadius: val >= 32 ? 999 : val })
                }
              />
              <SliderRow
                label="Ukuran Teks Tab"
                value={`${c.fnbCategoryFontSize ?? 12}px`}
                min={10}
                max={16}
                current={c.fnbCategoryFontSize ?? 12}
                onChange={(val) => updateContent({ fnbCategoryFontSize: val })}
              />
            </div>
          );
        }

        if (subId === 'fnb_search') {
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <span className="text-xs font-bold text-[#17243D]">Tampilkan Kolom Pencarian</span>
                <ToggleSwitch
                  checked={c.fnbShowSearch !== false}
                  onChange={(val) => updateContent({ fnbShowSearch: val })}
                  label="Tampilkan kolom pencarian"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar
                  </label>
                  <input
                    type="color"
                    value={c.fnbSearchBg ?? theme.cardBg ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ fnbSearchBg: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Garis Tepi
                  </label>
                  <input
                    type="color"
                    value={c.fnbSearchBorderColor ?? theme.borderColor ?? '#E2E8F0'}
                    onChange={(e) => updateContent({ fnbSearchBorderColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Teks
                  </label>
                  <input
                    type="color"
                    value={c.fnbSearchTextColor ?? theme.textColor ?? '#0F172A'}
                    onChange={(e) => updateContent({ fnbSearchTextColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <SliderRow
                label="Radius Sudut Kolom"
                value={`${c.fnbSearchRadius ?? 16}px`}
                min={6}
                max={32}
                current={c.fnbSearchRadius ?? 16}
                onChange={(val) => updateContent({ fnbSearchRadius: val })}
              />
            </div>
          );
        }

        if (subId === 'fnb_section_heading') {
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
                <span className="text-xs font-bold text-[#17243D]">
                  Kelompokkan Menu per Kategori
                </span>
                <ToggleSwitch
                  checked={c.fnbGroupByCategory !== false}
                  onChange={(val) => updateContent({ fnbGroupByCategory: val })}
                  label="Kelompokkan menu per kategori"
                />
              </div>
              <SliderRow
                label="Ukuran Judul Grup"
                value={`${c.fnbHeadingSize ?? 16}px`}
                min={12}
                max={26}
                current={c.fnbHeadingSize ?? 16}
                onChange={(val) => updateContent({ fnbHeadingSize: val })}
              />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-[#17243D]">
                    Warna Judul Grup
                  </label>
                  {c.fnbHeadingColor && (
                    <button
                      type="button"
                      onClick={() => updateContent({ fnbHeadingColor: undefined })}
                      className="text-[11px] font-semibold text-[#00A872] hover:underline cursor-pointer"
                    >
                      Ikut Tema
                    </button>
                  )}
                </div>
                <input
                  type="color"
                  value={c.fnbHeadingColor ?? theme.textColor ?? '#0F172A'}
                  onChange={(e) => updateContent({ fnbHeadingColor: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
            </div>
          );
        }

        if (
          subId === 'fnb_floating_cart' ||
          subId === 'fnb_customer_form' ||
          subId === 'fnb_shipping'
        ) {
          return (
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5EF] text-[11px] text-[#51637D] leading-relaxed">
              Pengaturan Keranjang Mengambang, Form Data Pemesan, dan Opsi Pengiriman kini terpusat di halaman <strong>Pusat Atur Pesanan</strong> (ikon di bilah atas).
            </div>
          );
        }

        // 3) PARENT CATALOG GLOBAL DEFAULTS
        return (
          <div className="space-y-3">
            {renderFnbPriceAccentControl()}

            {/* Default Foto & Shape Semua Menu */}
            <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">
                Default Foto & Shape Semua Menu
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Bentuk Shape Default
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {FNB_IMAGE_SHAPE_OPTIONS.map((opt) => {
                    const active = (c.fnbItemImageShape ?? 'rounded') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ fnbItemImageShape: opt.id })}
                        className={`py-1.5 px-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                            : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#94A3B8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              {(c.fnbItemImageShape ?? 'rounded') === 'rounded' && (
                <SliderRow
                  label="Radius Sudut Foto Default"
                  value={`${c.fnbItemImageRadius ?? 12}px`}
                  min={0}
                  max={40}
                  current={c.fnbItemImageRadius ?? 12}
                  onChange={(val) => updateContent({ fnbItemImageRadius: val })}
                />
              )}
              <SliderRow
                label="Ukuran Frame Foto Default"
                value={`${c.fnbItemImageSize ?? 80}px`}
                min={44}
                max={160}
                current={c.fnbItemImageSize ?? 80}
                onChange={(val) => updateContent({ fnbItemImageSize: val })}
              />
              <PhotoScaleControl
                label="Besar Gambar dalam Shape (Default)"
                value={c.imageZoom ?? 100}
                min={40}
                max={260}
                onChange={(val) => updateContent({ imageZoom: val })}
                hint="Bisa ditimpa khusus per item dengan memilih item di Layer atau klik foto di kanvas."
              />
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'cover', label: 'Penuh (Cover)' },
                    { id: 'contain', label: 'Utuh (Contain)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateContent({ fnbItemImageFit: opt.id })}
                    className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      (c.fnbItemImageFit ?? 'cover') === opt.id
                        ? 'bg-[#ECFDF6] text-[#047857] border-[#00C98A]'
                        : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#94A3B8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <SliderRow
                label="Padding Dalam Shape Default"
                value={`${c.fnbItemImagePadding ?? 0}px`}
                min={0}
                max={24}
                current={c.fnbItemImagePadding ?? 0}
                onChange={(val) => updateContent({ fnbItemImagePadding: val })}
              />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-[#51637D]">
                    Latar Shape Default
                  </label>
                  {c.fnbItemImageBg && (
                    <button
                      type="button"
                      onClick={() => updateContent({ fnbItemImageBg: undefined })}
                      className="text-[11px] text-[#00A872] hover:underline cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                </div>
                <input
                  type="color"
                  value={c.fnbItemImageBg ?? '#F1F5F9'}
                  onChange={(e) => updateContent({ fnbItemImageBg: e.target.value })}
                  className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
            </div>

            {/* Gaya Kartu & Tipografi Menu */}
            <div className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] space-y-2.5">
              <div className="text-xs font-bold text-[#17243D]">
                Gaya Kartu & Teks Menu
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-[#51637D]">
                      Latar Kartu
                    </label>
                    {c.fnbCardBg && (
                      <button
                        type="button"
                        onClick={() => updateContent({ fnbCardBg: undefined })}
                        className="text-[11px] text-[#00A872] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <input
                    type="color"
                    value={c.fnbCardBg ?? theme.cardBg ?? '#FFFFFF'}
                    onChange={(e) => updateContent({ fnbCardBg: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-[#51637D]">
                      Garis Kartu
                    </label>
                    {c.fnbCardBorderColor && (
                      <button
                        type="button"
                        onClick={() => updateContent({ fnbCardBorderColor: undefined })}
                        className="text-[11px] text-[#00A872] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <input
                    type="color"
                    value={c.fnbCardBorderColor ?? theme.borderColor ?? '#E2E8F0'}
                    onChange={(e) => updateContent({ fnbCardBorderColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
              </div>
              <SliderRow
                label="Radius Sudut Kartu"
                value={`${c.fnbCardRadius ?? 16}px`}
                min={0}
                max={32}
                current={c.fnbCardRadius ?? 16}
                onChange={(val) => updateContent({ fnbCardRadius: val })}
              />
              <SliderRow
                label="Ukuran Judul Menu"
                value={`${c.fnbItemTitleSize ?? 15}px`}
                min={12}
                max={24}
                current={c.fnbItemTitleSize ?? 15}
                onChange={(val) => updateContent({ fnbItemTitleSize: val })}
              />
              <SliderRow
                label="Ukuran Deskripsi"
                value={`${c.fnbItemDescSize ?? 12}px`}
                min={10}
                max={18}
                current={c.fnbItemDescSize ?? 12}
                onChange={(val) => updateContent({ fnbItemDescSize: val })}
              />
              <SliderRow
                label="Ukuran Judul Kategori"
                value={`${c.fnbHeadingSize ?? 16}px`}
                min={12}
                max={26}
                current={c.fnbHeadingSize ?? 16}
                onChange={(val) => updateContent({ fnbHeadingSize: val })}
              />
            </div>
          </div>
        );
      }

      case 'catalog':
        return (
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17243D]">
                  <span>Tampilkan Jumlah Terjual</span>
                  <span
                    title="Tampilkan jumlah unit terjual pada detail produk di katalog."
                    className="text-[#8FA4BF] cursor-help"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-[11px] text-[#8FA4BF] mt-0.5">
                  Tampilkan total terjual di detail produk
                </div>
              </div>
              <ToggleSwitch
                checked={advanceOptions.showUnitSold}
                onChange={(checked) => onUpdateAdvanceOptions({ showUnitSold: checked })}
                label="Tampilkan jumlah terjual pada detail produk"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#17243D]">{label('desain.field.tampilanKatalog', 'Tata Letak Katalog')}</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'default', label: 'Bawaan' },
                    { id: 'grid', label: 'Kisi (Grid)' },
                    { id: 'large-image', label: 'Gambar Besar' },
                    { id: 'compact', label: 'Ringkas' },
                  ] as { id: BlockLayoutMode; label: string }[]
                ).map((option) => {
                  const active = advanceOptions.blockLayout === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onUpdateAdvanceOptions({ blockLayout: option.id })}
                      className="flex flex-col items-center text-center group cursor-pointer rounded-xl"
                    >
                      <div
                        className={`relative w-full aspect-[4/3.4] rounded-lg p-1.5 border transition-all bg-white ${
                          active
                            ? 'border-[#00C98A] ring-2 ring-[#00C98A]/20'
                            : 'border-[#DCE5EF] group-hover:border-[#8FA4BF]'
                        }`}
                      >
                        <LayoutWireframe mode={option.id} />
                      </div>
                      <span
                        className={`text-[11px] mt-1 font-medium ${
                          active ? 'text-[#17243D] font-bold' : 'text-[#8FA4BF]'
                        }`}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(c.catalogCartEnabled ?? true) && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#17243D]">
                  Ukuran Tombol
                </label>
                <SegmentedControl<CatalogCartButtonSize>
                  columns={3}
                  value={c.catalogCartButtonSize ?? 'md'}
                  onChange={(sz) => updateContent({ catalogCartButtonSize: sz })}
                  options={[
                    { id: 'sm', title: 'Kecil', label: 'S' },
                    { id: 'md', title: 'Sedang', label: 'M' },
                    { id: 'lg', title: 'Besar', label: 'L' },
                  ]}
                />
              </div>
            )}

            <PhotoScaleControl
              label="Zoom Foto"
              value={c.imageZoom ?? 100}
              onChange={(val) => updateContent({ imageZoom: val })}
            />
          </div>
        );

      case 'training_catalog':
        return (
          <div className="space-y-3">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#17243D]">
                Rasio Foto Pelatihan
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['16/9', '4/3', '4/5', '1/1'] as CarouselAspectRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => updateContent({ trainingMediaRatio: r })}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums ${
                      (c.trainingMediaRatio ?? '16/9') === r
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {r.replace('/', ':')}
                  </button>
                ))}
              </div>
            </div>

            <PhotoScaleControl
              label="Scale Foto Pelatihan (Bingkai)"
              value={c.imageZoom ?? 100}
              onChange={(val) => updateContent({ imageZoom: val })}
            />
          </div>
        );

      case 'carousel': {
        const activeRatio = c.carouselAspectRatio ?? '4/5';
        const customHeightPx = Math.max(120, Math.min(720, c.carouselHeightPx ?? 320));
        const customWidthPx = Math.max(0, Math.min(640, c.carouselWidthPx ?? 0));
        const dotsVisible = c.carouselShowDots !== false;
        const dotsPos = c.carouselDotsPosition ?? 'below';
        const RATIO_OPTIONS: Array<{ value: CarouselAspectRatio; label: string }> = [
          { value: '1/1', label: '1:1' },
          { value: '4/5', label: '4:5' },
          { value: '3/4', label: '3:4' },
          { value: '4/3', label: '4:3' },
          { value: '3/2', label: '3:2' },
          { value: '16/9', label: '16:9' },
          { value: '9/16', label: '9:16' },
          { value: '21/9', label: '21:9' },
          { value: 'custom', label: 'Kustom (px)' },
        ];
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Ukuran / Rasio Foto
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {RATIO_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateContent({ carouselAspectRatio: opt.value })}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold border cursor-pointer tabular-nums ${
                      activeRatio === opt.value
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activeRatio === 'custom' && (
              <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#17243D]">
                    Tinggi Foto (px)
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      min={120}
                      max={720}
                      step={10}
                      value={customHeightPx}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (!Number.isNaN(n)) {
                          updateContent({
                            carouselHeightPx: Math.max(120, Math.min(720, Math.round(n))),
                          });
                        }
                      }}
                      className="w-16 px-1.5 py-0.5 text-[11px] font-bold text-right rounded border border-[#DCE5EF] bg-white tabular-nums outline-none focus:border-[#00C98A]"
                    />
                    <span className="text-[11px] font-semibold text-[#64748B]">px</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={120}
                  max={720}
                  step={10}
                  value={customHeightPx}
                  onChange={(e) =>
                    updateContent({ carouselHeightPx: Number(e.target.value) })
                  }
                  className="w-full accent-[#00C98A]"
                />
                <div className="grid grid-cols-3 gap-1">
                  {[180, 240, 300, 360, 420, 500].map((px) => (
                    <button
                      key={px}
                      type="button"
                      onClick={() => updateContent({ carouselHeightPx: px })}
                      className={`py-1 rounded text-[11px] font-semibold border cursor-pointer tabular-nums ${
                        customHeightPx === px
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#475569] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                      }`}
                    >
                      {px}px
                    </button>
                  ))}
                </div>
              </div>
            )}

            <SliderRow
              label="Lebar Foto Maksimal (px)"
              value={customWidthPx > 0 ? `${customWidthPx}px` : 'Penuh (Auto)'}
              min={0}
              max={640}
              step={10}
              current={customWidthPx}
              onChange={(val) =>
                updateContent({ carouselWidthPx: val > 0 && val < 160 ? 160 : val })
              }
            />

            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1">
                Penyesuaian Foto
              </label>
              <select
                value={c.carouselObjectFit ?? 'cover'}
                onChange={(e) =>
                  updateContent({
                    carouselObjectFit: e.target.value as 'cover' | 'contain',
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
              >
                <option value="cover">Penuhi Bingkai (Cover)</option>
                <option value="contain">Tampil Utuh (Contain)</option>
              </select>
            </div>

            <PhotoScaleControl
              label="Scale Foto Galeri (Bingkai)"
              value={c.imageZoom ?? 100}
              onChange={(val) => updateContent({ imageZoom: val })}
            />

            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Tampilkan Titik Slide (Dots)
                </span>
                <ToggleSwitch
                  checked={dotsVisible}
                  onChange={(v) => updateContent({ carouselShowDots: v })}
                  label="Tampilkan Titik Slide"
                />
              </div>
              {dotsVisible && (
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[#5B708B]">
                    Posisi Titik Slide
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: 'below', label: 'Di Bawah Foto' },
                      { id: 'overlay', label: 'Mengambang di Atas Foto' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ carouselDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          dotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'social_feed': {
        const feedDotsVisible = c.socialFeedShowDots !== false;
        const feedDotsPos = c.socialFeedDotsPosition ?? 'below';
        return (
          <div className="space-y-3">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#17243D]">
                Rasio Kartu Postingan
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['1/1', '4/5', '9/16', '16/9'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateContent({ socialFeedRatio: opt })}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums ${
                      (c.socialFeedRatio ?? '4/5') === opt
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {opt.replace('/', ':')}
                  </button>
                ))}
              </div>
            </div>

            <PhotoScaleControl
              label="Scale Foto Postingan (Kartu)"
              value={c.imageZoom ?? 100}
              onChange={(val) => updateContent({ imageZoom: val })}
            />

            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#17243D]">
                  Tampilkan Titik Slide (Dots)
                </span>
                <ToggleSwitch
                  checked={feedDotsVisible}
                  onChange={(v) => updateContent({ socialFeedShowDots: v })}
                  label="Tampilkan Titik Slide Postingan"
                />
              </div>
              {feedDotsVisible && (
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[#5B708B]">
                    Posisi Titik Slide
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: 'below', label: 'Di Bawah Foto' },
                      { id: 'overlay', label: 'Mengambang di Atas Foto' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateContent({ socialFeedDotsPosition: opt.id })}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          feedDotsPos === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'maps_place':
        return (
          <div className="space-y-3">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#17243D]">
                Rasio Foto Lokasi Maps
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['16/9', '4/3', '4/5', '1/1'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => updateContent({ mapsPhotoRatio: ratio })}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums ${
                      (c.mapsPhotoRatio ?? '16/9') === ratio
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {ratio.replace('/', ':')}
                  </button>
                ))}
              </div>
            </div>

            <PhotoScaleControl
              label="Scale Foto Lokasi (Kartu)"
              value={c.imageZoom ?? 100}
              onChange={(val) => updateContent({ imageZoom: val })}
            />
          </div>
        );

      case 'bottom_sheet': {
        const triggerStyle = c.sheetTriggerStyle ?? 'icon';
        const triggerLabel = c.sheetTriggerLabel ?? 'Lokasi Maps';
        const activeIcon = resolveButtonIcon(c.sheetTriggerIcon ?? 'map-pin', triggerLabel);
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Bentuk Pemicu
              </label>
              <SegmentedControl<BottomSheetTriggerStyle>
                columns={3}
                value={triggerStyle}
                onChange={(opt) => updateContent({ sheetTriggerStyle: opt })}
                options={[
                  {
                    id: 'icon',
                    title: 'Ikon Bulat',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                  {
                    id: 'pill',
                    title: 'Kapsul',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="2" y="5.5" width="16" height="9" rx="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                  {
                    id: 'button',
                    title: 'Tombol',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="2.5" y="5.5" width="15" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Pilih Ikon
              </label>
              <IconPicker
                selectedIcon={activeIcon}
                iconUrl={c.sheetTriggerIconUrl ?? ''}
                allowNone
                accentVariant="emerald"
                onSelectIcon={(icon) => updateContent({ sheetTriggerIcon: icon })}
                onChangeIconUrl={(sheetTriggerIconUrl) =>
                  updateContent({ sheetTriggerIconUrl })
                }
              />
            </div>

            {triggerStyle === 'icon' && (
              <SliderRow
                label="Ukuran Ikon"
                value={`${c.sheetIconSize ?? 52}px`}
                min={36}
                max={72}
                step={2}
                current={c.sheetIconSize ?? 52}
                onChange={(val) => updateContent({ sheetIconSize: val })}
              />
            )}

            <div className="space-y-2">
              <ColorLibraryPicker
                label="Warna Latar"
                compact
                value={c.sheetTriggerBg || theme.accentColor}
                fallback={theme.accentColor}
                recommendedColors={[theme.accentColor, theme.cardBg, theme.textColor]}
                onChange={(hex) => updateAccentContent({ sheetTriggerBg: hex })}
              />
              <ColorLibraryPicker
                label="Warna Ikon / Teks"
                compact
                value={c.sheetTriggerText ?? '#FFFFFF'}
                fallback="#FFFFFF"
                recommendedColors={['#FFFFFF', '#0F172A', theme.textColor]}
                onChange={(hex) => updateContent({ sheetTriggerText: hex })}
              />
            </div>
          </div>
        );
      }

      case 'menu_icon': {
        const iconSize = Math.max(36, Math.min(160, c.menuIconSize ?? 64));
        const photoSize = Math.max(16, Math.min(160, c.menuIconImageSize ?? iconSize));
        const fit = c.menuIconImageFit ?? 'cover';
        return (
          <div className="space-y-3">
            <SliderRow
              label="Ukuran Ikon"
              value={`${iconSize}px`}
              min={36}
              max={160}
              step={2}
              current={iconSize}
              onChange={(val) => updateContent({ menuIconSize: val })}
            />

            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1.5">
                Fit Gambar
              </label>
              <SegmentedControl<'cover' | 'contain'>
                columns={2}
                value={fit}
                onChange={(nextFit) => updateContent({ menuIconImageFit: nextFit })}
                options={[
                  {
                    id: 'cover',
                    title: 'Penuh (Cover)',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="3" y="4" width="14" height="12" rx="2" fill="currentColor" opacity="0.25" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M5 13l3-3 2.5 2.5L13 10l2 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ),
                  },
                  {
                    id: 'contain',
                    title: 'Utuh (Contain)',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="2.5" y="4" width="15" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.5" />
                        <rect x="6" y="6.5" width="8" height="7" rx="1" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>

            <ColorLibraryPicker
              label="Warna Latar Ikon"
              compact
              value={c.menuIconBg || theme.accentColor}
              fallback={theme.accentColor}
              recommendedColors={[theme.accentColor, theme.cardBg, theme.canvasBg]}
              onChange={(hex) => updateAccentContent({ menuIconBg: hex })}
            />

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-medium text-[#17243D]">Ukuran Foto (px)</span>
                <div className="flex items-center gap-1.5">
                  {c.menuIconImageSize !== undefined && (
                    <button
                      type="button"
                      onClick={() => updateContent({ menuIconImageSize: undefined })}
                      className="px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                  <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                    {c.menuIconImageSize ? `${photoSize}px` : `${iconSize}px`}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={16}
                max={160}
                step={1}
                value={photoSize}
                onChange={(e) => updateContent({ menuIconImageSize: Number(e.target.value) })}
                style={rangeProgressStyle(photoSize, 16, 160)}
                className="w-full cursor-pointer"
              />
            </div>

            <PhotoScaleControl
              label="Scale Foto di Dalam Bentuk"
              value={c.menuIconImageZoom ?? 100}
              onChange={(val) => updateContent({ menuIconImageZoom: val })}
            />
          </div>
        );
      }

      case 'toggle_container':
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Gaya Tombol
              </label>
              <SegmentedControl<'solid' | 'outline'>
                columns={2}
                value={c.toggleButtonStyle ?? 'solid'}
                onChange={(variant) => updateContent({ toggleButtonStyle: variant })}
                options={[
                  {
                    id: 'solid',
                    title: 'Penuh (Solid)',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="2.5" y="5.5" width="15" height="9" rx="3" fill="currentColor" />
                      </svg>
                    ),
                  },
                  {
                    id: 'outline',
                    title: 'Garis (Outline)',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="2.5" y="5.5" width="15" height="9" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Warna Tombol
                </label>
                <input
                  type="color"
                  value={c.toggleButtonBg ?? theme.accentColor ?? '#2563EB'}
                  onChange={(e) => updateAccentContent({ toggleButtonBg: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[#DCE5EF] bg-white p-0.5 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#8FA4BF] mb-1">
                  Warna Teks
                </label>
                <input
                  type="color"
                  value={c.toggleButtonText ?? '#FFFFFF'}
                  onChange={(e) => updateContent({ toggleButtonText: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[#DCE5EF] bg-white p-0.5 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Ikon Sebelah Kiri Tombol
              </label>
              <IconPicker
                selectedIcon={resolveButtonIcon(
                  c.toggleButtonIcon,
                  c.toggleShowLabel ?? 'Tampilkan Konten'
                )}
                iconUrl={c.toggleButtonIconUrl ?? ''}
                allowNone
                accentVariant="emerald"
                onSelectIcon={(icon) => updateContent({ toggleButtonIcon: icon })}
                onChangeIconUrl={(toggleButtonIconUrl) =>
                  updateContent({ toggleButtonIconUrl })
                }
              />
            </div>
          </div>
        );

      case 'social': {
        const { boxSize, gap } = resolveSocialMetrics(c);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Gaya Ikon
                </label>
                <select
                  value={c.socialStyle ?? 'filled'}
                  onChange={(e) =>
                    updateContent({
                      socialStyle: e.target.value as 'filled' | 'outline' | 'minimal',
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="filled">Isi</option>
                  <option value="outline">Garis</option>
                  <option value="minimal">Minimal</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Bentuk
                </label>
                <select
                  value={c.socialShape ?? 'circle'}
                  onChange={(e) =>
                    updateContent({
                      socialShape: e.target.value as 'circle' | 'rounded',
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="circle">Bulat</option>
                  <option value="rounded">Kotak Tumpul</option>
                </select>
              </div>
            </div>

            <SliderRow
              label="Besar Ikon"
              value={`${boxSize}px`}
              min={24}
              max={64}
              current={boxSize}
              onChange={(val) => updateContent({ socialIconSize: val })}
            />
            <SliderRow
              label="Jarak Antar Ikon"
              value={`${gap}px`}
              min={0}
              max={32}
              current={gap}
              onChange={(val) => updateContent({ socialGap: val })}
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#17243D]">
                Gunakan Warna Brand Asli
              </span>
              <ToggleSwitch
                checked={c.socialUseBrandColors ?? true}
                onChange={(checked) => updateContent({ socialUseBrandColors: checked })}
                label="Gunakan Warna Brand Asli"
              />
            </div>

            {c.socialUseBrandColors === false && (
              <div>
                <label className="block text-xs font-medium text-[#17243D] mb-1">
                  Warna Kustom Ikon
                </label>
                <input
                  type="color"
                  value={c.socialColor ?? theme.accentColor ?? '#2563EB'}
                  onChange={(e) => updateAccentContent({ socialColor: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
            )}
          </div>
        );
      }

      case 'social_follower':
        return (
          <SliderRow
            label="Jarak Antar Kartu Akun"
            value={`${c.socialFollowerGap ?? 10}px`}
            min={0}
            max={24}
            current={c.socialFollowerGap ?? 10}
            onChange={(val) => updateContent({ socialFollowerGap: val })}
          />
        );

      case 'image': {
        const isCircle = c.imageShape === 'circle';
        const circleSize = c.circleSize ?? 112;
        const imageZoom = c.imageZoom ?? 100;
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Bentuk
              </label>
              <SegmentedControl<'rect' | 'circle'>
                columns={2}
                value={isCircle ? 'circle' : 'rect'}
                onChange={(shape) =>
                  shape === 'circle'
                    ? updateContent({
                        imageShape: 'circle',
                        aspectRatio: '1/1',
                        objectFit: c.objectFit ?? 'cover',
                        circleSize,
                        imageZoom,
                      })
                    : updateContent({ imageShape: 'rect' })
                }
                options={[
                  {
                    id: 'rect',
                    title: 'Kotak / Banner',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <rect x="3" y="4.5" width="14" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                  {
                    id: 'circle',
                    title: 'Bulat (Profil)',
                    label: (
                      <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                        <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>

            {isCircle && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2.5">
                <SliderRow
                  label="Ukuran Lingkaran"
                  value={`${circleSize}px`}
                  min={48}
                  max={240}
                  step={2}
                  current={circleSize}
                  onChange={(val) => updateContent({ circleSize: val })}
                />
              </div>
            )}

            <PhotoScaleControl
              label={
                isCircle
                  ? 'Scale Foto di Dalam Bentuk (Lingkaran)'
                  : 'Scale Foto di Dalam Bingkai / Bentuk'
              }
              value={imageZoom}
              onChange={(val) => updateContent({ imageZoom: val })}
            />

            <div className="grid grid-cols-2 gap-2">
              {!isCircle && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Rasio
                  </label>
                  <select
                    value={c.aspectRatio ?? '16/9'}
                    onChange={(e) =>
                      updateContent({
                        aspectRatio: e.target.value as 'auto' | '16/9' | '4/3' | '1/1',
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                  >
                    <option value="auto">Otomatis</option>
                    <option value="16/9">16:9</option>
                    <option value="4/3">4:3</option>
                    <option value="1/1">1:1 Kotak</option>
                  </select>
                </div>
              )}
              <div className={isCircle ? 'col-span-2' : ''}>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Penyesuaian
                </label>
                <select
                  value={c.objectFit ?? 'cover'}
                  onChange={(e) =>
                    updateContent({ objectFit: e.target.value as 'cover' | 'contain' })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="cover">Penuhi (Cover)</option>
                  <option value="contain">Utuh (Contain)</option>
                </select>
              </div>
            </div>

            {!isCircle && (
              <div className="p-2.5 rounded-xl bg-[#ECFDF6]/65 border border-[#00C98A]/35 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                    <span className="text-[11px] font-bold text-[#17243D] truncate">
                      Kontrol Pop-Out, Anti-Potong &amp; Bayangan PNG
                    </span>
                  </div>
                  {(c.imageOffsetX || c.imageOffsetY || c.imageRotate) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({ imageOffsetX: 0, imageOffsetY: 0, imageRotate: 0 })
                      }
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Anti-Potong (Objek Boleh Keluar Bingkai)
                  </span>
                  <ToggleSwitch
                    checked={Boolean(c.imagePopoutEnabled || c.imagePngMode)}
                    onChange={(enabled) =>
                      onUpdateBlock(selectedBlock.id, (blk) => ({
                        ...blk,
                        style: {
                          ...blk.style,
                          overflow: enabled ? 'visible' : 'hidden',
                          backgroundColor: enabled ? 'transparent' : blk.style.backgroundColor,
                        },
                        content: {
                          ...blk.content,
                          imagePopoutEnabled: enabled,
                          imagePngMode: enabled ? true : blk.content.imagePngMode,
                          objectFit: enabled ? 'contain' : blk.content.objectFit ?? 'cover',
                        },
                      }))
                    }
                    label="Anti-Potong Overflow Visible"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#17243D]">
                    Efek Floating 3D (Hover / Tap)
                  </span>
                  <ToggleSwitch
                    checked={Boolean(c.imageHoverFloat3D)}
                    onChange={(enabled) => updateContent({ imageHoverFloat3D: enabled })}
                    label="Efek Floating 3D Hover"
                  />
                </div>

                <div className="space-y-2 pt-1 border-t border-[#00C98A]/20">
                  <SliderRow
                    label="Geser Horizontal (Offset X)"
                    value={`${c.imageOffsetX ?? 0}px`}
                    min={-100}
                    max={100}
                    step={2}
                    current={c.imageOffsetX ?? 0}
                    onChange={(val) =>
                      updateContent({ imageOffsetX: val, imagePopoutEnabled: true })
                    }
                  />
                  <SliderRow
                    label="Geser Vertikal (Offset Y)"
                    value={`${c.imageOffsetY ?? 0}px`}
                    min={-100}
                    max={100}
                    step={2}
                    current={c.imageOffsetY ?? 0}
                    onChange={(val) =>
                      updateContent({ imageOffsetY: val, imagePopoutEnabled: true })
                    }
                  />
                  <SliderRow
                    label="Rotasi Objek PNG"
                    value={`${c.imageRotate ?? 0}°`}
                    min={-45}
                    max={45}
                    step={1}
                    current={c.imageRotate ?? 0}
                    onChange={(val) =>
                      updateContent({ imageRotate: val, imagePopoutEnabled: true })
                    }
                  />
                </div>

                <div className="space-y-2 pt-1.5 border-t border-[#00C98A]/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#17243D]">
                      Bayangan PNG Siluet (Drop Shadow)
                    </span>
                    <ToggleSwitch
                      checked={Boolean(c.imageDropShadowEnabled)}
                      onChange={(enabled) =>
                        updateContent({
                          imageDropShadowEnabled: enabled,
                          imageDropShadowX: c.imageDropShadowX ?? 0,
                          imageDropShadowY: c.imageDropShadowY ?? 14,
                          imageDropShadowBlur: c.imageDropShadowBlur ?? 18,
                          imageDropShadowColor: c.imageDropShadowColor ?? 'rgba(15, 23, 42, 0.34)',
                        })
                      }
                      label="Aktifkan Bayangan PNG Siluet"
                    />
                  </div>
                  {c.imageDropShadowEnabled && (
                    <div className="space-y-2 bg-white/85 rounded-lg p-2 border border-[#DCE5EF]">
                      <div className="grid grid-cols-2 gap-2">
                        <SliderRow
                          label="Posisi X"
                          value={`${c.imageDropShadowX ?? 0}px`}
                          min={-30}
                          max={30}
                          step={1}
                          current={c.imageDropShadowX ?? 0}
                          onChange={(val) => updateContent({ imageDropShadowX: val })}
                        />
                        <SliderRow
                          label="Posisi Y"
                          value={`${c.imageDropShadowY ?? 14}px`}
                          min={-20}
                          max={40}
                          step={1}
                          current={c.imageDropShadowY ?? 14}
                          onChange={(val) => updateContent({ imageDropShadowY: val })}
                        />
                      </div>
                      <SliderRow
                        label="Blur Bayangan"
                        value={`${c.imageDropShadowBlur ?? 18}px`}
                        min={0}
                        max={44}
                        step={1}
                        current={c.imageDropShadowBlur ?? 18}
                        onChange={(val) => updateContent({ imageDropShadowBlur: val })}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#51637D]">
                          Warna Bayangan
                        </span>
                        <div className="flex items-center gap-1.5">
                          {[
                            { label: 'Gelap', val: 'rgba(15, 23, 42, 0.36)' },
                            { label: 'Lembut', val: 'rgba(15, 23, 42, 0.22)' },
                            { label: 'Pekat', val: 'rgba(15, 23, 42, 0.52)' },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => updateContent({ imageDropShadowColor: preset.val })}
                              className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                (c.imageDropShadowColor ?? 'rgba(15, 23, 42, 0.36)') === preset.val
                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                  : 'bg-white text-[#51637D] border-[#DCE5EF]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <input
                            type="color"
                            value={
                              c.imageDropShadowColor && c.imageDropShadowColor.startsWith('#')
                                ? c.imageDropShadowColor
                                : '#0F172A'
                            }
                            onChange={(e) =>
                              updateContent({ imageDropShadowColor: e.target.value })
                            }
                            className="w-6 h-6 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {isProfilePhoto && (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA]/80 border border-[#DCE5EF] space-y-2.5">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Outline &amp; Shadow Foto Profil
                </div>
                <SliderRow
                  label="Ukuran Outline"
                  value={`${s.borderWidth}px`}
                  min={0}
                  max={16}
                  current={s.borderWidth}
                  onChange={(val) => updateStyle({ borderWidth: val })}
                />
                <div className="grid grid-cols-5 gap-1">
                  {[0, 2, 4, 6, 8].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => updateStyle({ borderWidth: w })}
                      className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                        s.borderWidth === w
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#17243D] border-[#DCE5EF]'
                      }`}
                    >
                      {w}px
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#17243D] mb-1">
                    Warna Outline
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={s.borderColor || '#FFFFFF'}
                      onChange={(e) =>
                        updateStyleWithToken(
                          {
                            borderColor: e.target.value,
                            borderWidth: s.borderWidth > 0 ? s.borderWidth : 4,
                          },
                          ['borderColor']
                        )
                      }
                      className="w-8 h-7 rounded border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {['#FFFFFF', '#0F172A', theme.accentColor, '#F59E0B'].map((col, idx) => (
                        <button
                          key={`${col}_${idx}`}
                          type="button"
                          onClick={() =>
                            updateStyleWithToken(
                              {
                                borderColor: col,
                                borderWidth: s.borderWidth > 0 ? s.borderWidth : 4,
                              },
                              ['borderColor']
                            )
                          }
                          style={{ backgroundColor: col }}
                          className={`w-5 h-5 rounded-full border border-[#DCE5EF] cursor-pointer ${
                            s.borderColor.toLowerCase() === col.toLowerCase()
                              ? 'ring-2 ring-[#00C98A] ring-offset-1'
                              : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'button': {
        const subId = selectedSubLayer?.id;

        if (subId === 'button_icon') {
          const iconSt = c.buttonIconStyle ?? {};
          const iconSize = c.buttonIconSize ?? 18;
          const iconStroke = c.buttonIconStrokeWidth ?? 2;
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/30">
                <span className="text-[11px] font-bold text-[#008F63]">
                  Desain Layer: Ikon Tombol
                </span>
                <button
                  type="button"
                  onClick={() => resetSubLayerStyle('button_icon')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <SliderRow
                label="Ukuran Ikon"
                value={`${iconSize}px`}
                min={10}
                max={40}
                step={1}
                current={iconSize}
                onChange={(val) => updateContent({ buttonIconSize: val })}
              />

              <SliderRow
                label="Ketebalan Garis Ikon (Stroke)"
                value={`${iconStroke.toFixed(1)}px`}
                min={1}
                max={3.5}
                step={0.25}
                current={iconStroke}
                onChange={(val) => updateContent({ buttonIconStrokeWidth: val })}
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Warna Ikon
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={c.buttonIconColor || c.buttonText || '#FFFFFF'}
                      onChange={(e) => updateContent({ buttonIconColor: e.target.value })}
                      className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                    {c.buttonIconColor && (
                      <button
                        type="button"
                        onClick={() => updateContent({ buttonIconColor: undefined })}
                        className="px-1.5 py-1 rounded border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] bg-white cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Latar Wadah Ikon
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={
                        iconSt.backgroundColor && iconSt.backgroundColor !== 'transparent'
                          ? iconSt.backgroundColor
                          : '#000000'
                      }
                      onChange={(e) =>
                        updateSubLayerStyle('button_icon', { backgroundColor: e.target.value })
                      }
                      className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                    />
                    {iconSt.backgroundColor && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSubLayerStyle('button_icon', { backgroundColor: undefined })
                        }
                        className="px-1.5 py-1 rounded border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] bg-white cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <SliderRow
                label="Padding Wadah Ikon"
                value={`${iconSt.padding ?? 0}px`}
                min={0}
                max={16}
                step={1}
                current={iconSt.padding ?? 0}
                onChange={(val) => updateSubLayerStyle('button_icon', { padding: val })}
              />

              <SliderRow
                label="Sudut Wadah Ikon"
                value={`${iconSt.borderRadius ?? 6}px`}
                min={0}
                max={99}
                step={1}
                current={iconSt.borderRadius ?? 6}
                onChange={(val) => updateSubLayerStyle('button_icon', { borderRadius: val })}
              />

              <SliderRow
                label="Rotasi Ikon"
                value={`${iconSt.transformRotate ?? 0}°`}
                min={-180}
                max={180}
                step={5}
                current={iconSt.transformRotate ?? 0}
                onChange={(val) => updateSubLayerStyle('button_icon', { transformRotate: val })}
              />

              <SliderRow
                label="Transparansi Ikon"
                value={`${iconSt.opacity ?? 100}%`}
                min={10}
                max={100}
                step={5}
                current={iconSt.opacity ?? 100}
                onChange={(val) => updateSubLayerStyle('button_icon', { opacity: val })}
              />
            </div>
          );
        }

        if (subId === 'button_text') {
          const textSt = c.buttonTextStyle ?? {};
          return (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/30">
                <span className="text-[11px] font-bold text-[#008F63]">
                  Desain Layer: Teks Tombol
                </span>
                <button
                  type="button"
                  onClick={() => resetSubLayerStyle('button_text')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Warna Teks Tombol
                  </label>
                  <input
                    type="color"
                    value={textSt.textColor || c.buttonText || '#FFFFFF'}
                    onChange={(e) => {
                      const col = e.target.value;
                      updateSubLayerStyle('button_text', { textColor: col });
                      updateContent({ buttonText: col });
                    }}
                    className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Transparansi Teks
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={textSt.opacity ?? 100}
                    onChange={(e) =>
                      updateSubLayerStyle('button_text', {
                        opacity: Math.max(10, Math.min(100, Number(e.target.value) || 100)),
                      })
                    }
                    className="w-full h-8 px-2 text-xs rounded-lg border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#51637D]">
                Atur jenis font, ukuran, ketebalan, miring, dan jarak huruf khusus teks tombol pada bagian <strong>Tipografi</strong> di bawah.
              </p>
            </div>
          );
        }

        // Parent: Wadah Tombol
        type BtnStateKey = 'normal' | 'hover' | 'active' | 'focus' | 'disabled';
        const activeState: BtnStateKey = c.buttonVisualState ?? 'normal';
        const stateStylesMap = c.buttonStateStyles ?? {};
        const currentStatePatch = stateStylesMap[activeState] ?? {};
        const updateStateStyle = (
          patch: Partial<NonNullable<NonNullable<typeof c.buttonStateStyles>[BtnStateKey]>>
        ) => {
          onUpdateBlock(selectedBlock.id, (blk) => {
            const prevStates = blk.content.buttonStateStyles ?? {};
            return {
              ...blk,
              content: {
                ...blk.content,
                buttonStateStyles: {
                  ...prevStates,
                  [activeState]: {
                    ...(prevStates[activeState] ?? {}),
                    ...patch,
                  },
                },
              },
            };
          });
        };

        return (
          <div className="space-y-3">
            {onSelectSubLayer && (
              <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
                <div className="text-[11px] font-bold text-[#17243D]">
                  Struktur 3 Layer Tombol
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectSubLayer(selectedBlock.id, null)}
                    className="py-1 px-1.5 rounded bg-[#17243D] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Wadah
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSubLayer(selectedBlock.id, 'button_icon')}
                    className="py-1 px-1.5 rounded bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold cursor-pointer"
                  >
                    Ikon Tombol
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSubLayer(selectedBlock.id, 'button_text')}
                    className="py-1 px-1.5 rounded bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[#17243D] text-[11px] font-semibold cursor-pointer"
                  >
                    Teks Tombol
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                  Warna Latar Tombol
                </label>
                <input
                  type="color"
                  value={c.buttonBg ?? theme.accentColor ?? '#2563EB'}
                  onChange={(e) => updateAccentContent({ buttonBg: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                  Warna Teks &amp; Ikon Default
                </label>
                <input
                  type="color"
                  value={c.buttonText ?? '#FFFFFF'}
                  onChange={(e) => updateContent({ buttonText: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
                />
              </div>
            </div>

            {/* State Visual Tombol: Normal | Hover | Active | Focus | Disabled */}
            <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#17243D]">
                  State Interaksi Tombol
                </span>
                {activeState !== 'normal' && currentStatePatch && Object.keys(currentStatePatch).length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBlock(selectedBlock.id, (blk) => {
                        const nextStates = { ...(blk.content.buttonStateStyles ?? {}) };
                        delete nextStates[activeState];
                        return {
                          ...blk,
                          content: {
                            ...blk.content,
                            buttonStateStyles:
                              Object.keys(nextStates).length > 0 ? nextStates : undefined,
                          },
                        };
                      })
                    }
                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Reset State
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'normal', label: 'Normal' },
                    { id: 'hover', label: 'Hover' },
                    { id: 'active', label: 'Aktif' },
                    { id: 'focus', label: 'Fokus' },
                    { id: 'disabled', label: 'Nonaktif' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateContent({ buttonVisualState: st.id })}
                    className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                      activeState === st.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:text-[#17243D]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {activeState === 'normal' ? (
                <p className="text-[11px] text-[#51637D]">
                  State <strong>Normal</strong> menggunakan Warna Latar &amp; Teks utama di atas. Pilih Hover/Aktif/Fokus/Nonaktif untuk menyesuaikan tampilan saat tombol berinteraksi.
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <label className="block text-[11px] text-[#51637D] mb-0.5">Latar</label>
                      <input
                        type="color"
                        value={
                          currentStatePatch.bg ||
                          c.buttonBg ||
                          theme.accentColor ||
                          '#2563EB'
                        }
                        onChange={(e) =>
                          updateStateStyle({ bg: e.target.value })
                        }
                        className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#51637D] mb-0.5">Teks</label>
                      <input
                        type="color"
                        value={currentStatePatch.textColor || c.buttonText || '#FFFFFF'}
                        onChange={(e) => updateStateStyle({ textColor: e.target.value })}
                        className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#51637D] mb-0.5">Border</label>
                      <input
                        type="color"
                        value={currentStatePatch.borderColor || s.borderColor || '#00C98A'}
                        onChange={(e) => updateStateStyle({ borderColor: e.target.value })}
                        className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <SliderRow
                      label="Opasitas"
                      value={`${currentStatePatch.opacity ?? (activeState === 'disabled' ? 50 : 100)}%`}
                      min={10}
                      max={100}
                      step={5}
                      current={currentStatePatch.opacity ?? (activeState === 'disabled' ? 50 : 100)}
                      onChange={(val) => updateStateStyle({ opacity: val })}
                    />
                    <SliderRow
                      label="Skala"
                      value={`${currentStatePatch.scale ?? 100}%`}
                      min={85}
                      max={115}
                      step={1}
                      current={currentStatePatch.scale ?? 100}
                      onChange={(val) => updateStateStyle({ scale: val })}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'form':
        return (
          <div>
            <label className="block text-xs font-semibold text-[#17243D] mb-1">
              Warna Tombol Kirim Form
            </label>
            <input
              type="color"
              value={c.buttonColor ?? theme.accentColor ?? '#2563EB'}
              onChange={(e) => updateAccentContent({ buttonColor: e.target.value })}
              className="w-full h-8 rounded-lg border border-[#DCE5EF] p-0.5 cursor-pointer bg-white"
            />
          </div>
        );

      case 'divider': {
        const currentThickness = Math.max(1, Math.min(12, Math.round(c.thickness ?? 1)));
        return (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#17243D]">
                  Ketebalan Garis (1–12px)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={currentThickness}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        updateContent({ thickness: Math.max(1, Math.min(12, Math.round(val))) });
                      }
                    }}
                    className="w-12 px-1.5 py-0.5 text-[11px] font-mono text-right rounded border border-[#DCE5EF] bg-white"
                  />
                  <span className="text-[11px] text-[#51637D] font-mono">px</span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={currentThickness}
                onChange={(e) => updateContent({ thickness: Number(e.target.value) })}
                style={rangeProgressStyle(currentThickness, 1, 12)}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#17243D] mb-1">
                  Gaya Garis
                </label>
                <select
                  value={c.lineStyle ?? 'solid'}
                  onChange={(e) =>
                    updateContent({ lineStyle: e.target.value as 'solid' | 'dashed' | 'dotted' })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="solid">Lurus</option>
                  <option value="dashed">Putus-putus</option>
                  <option value="dotted">Titik-titik</option>
                </select>
              </div>
              <ColorLibraryPicker
                label="Warna Garis"
                compact
                value={c.lineColor ?? theme.borderColor ?? '#E2E8F0'}
                fallback="#E2E8F0"
                recommendedColors={[theme.borderColor, theme.accentColor, theme.textColor]}
                onChange={(hex) => updateContent({ lineColor: hex })}
              />
            </div>
          </div>
        );
      }

      case 'back_button': {
        const currentBackRadius = Math.max(0, Math.min(9999, Math.round(s.borderRadius ?? 12)));
        return (
          <div className="space-y-3">
            <div className="space-y-2">
              <ColorLibraryPicker
                label="Warna Latar"
                compact
                value={c.backButtonBg ?? '#F1F5F9'}
                fallback="#F1F5F9"
                recommendedColors={['#F1F5F9', '#FFFFFF', theme.accentColor, theme.cardBg]}
                onChange={(hex) => updateAccentContent({ backButtonBg: hex })}
              />
              <ColorLibraryPicker
                label="Warna Teks"
                compact
                value={c.backButtonText ?? '#0F172A'}
                fallback="#0F172A"
                recommendedColors={['#0F172A', '#FFFFFF', theme.textColor]}
                onChange={(hex) => updateContent({ backButtonText: hex })}
              />
              <ColorLibraryPicker
                label="Warna Ikon"
                compact
                value={c.backButtonIconColor ?? c.backButtonText ?? '#0F172A'}
                fallback="#0F172A"
                recommendedColors={['#0F172A', '#FFFFFF', theme.accentColor]}
                onChange={(hex) => updateContent({ backButtonIconColor: hex })}
              />
            </div>

            <SliderRow
              label="Ukuran Teks & Ikon"
              value={`${s.fontSize ?? 13}px`}
              min={11}
              max={24}
              current={s.fontSize ?? 13}
              onChange={(val) => updateStyle({ fontSize: val })}
            />

            <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-[#17243D]">
                  Radius Sudut (0–9999px)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={currentBackRadius}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        const clamped = Math.max(0, Math.min(9999, Math.round(val)));
                        updateStyle({
                          borderRadius: clamped,
                          shapePreset: clamped === 0 ? 'square' : clamped >= 999 ? 'pill' : 'rounded',
                        });
                      }
                    }}
                    className="w-16 px-1.5 py-0.5 text-[11px] font-mono text-right rounded border border-[#DCE5EF] bg-white"
                  />
                  <span className="text-[11px] text-[#51637D] font-mono">px</span>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: '0px', val: 0, shape: 'square' as BlockShapePreset },
                  { label: '12px', val: 12, shape: 'rounded' as BlockShapePreset },
                  { label: '28px', val: 28, shape: 'rounded' as BlockShapePreset },
                  { label: 'Kapsul', val: 9999, shape: 'pill' as BlockShapePreset },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateStyle({ borderRadius: opt.val, shapePreset: opt.shape })}
                    className={`py-1 rounded border text-[11px] font-semibold cursor-pointer tabular-nums ${
                      currentBackRadius === opt.val
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'youtube':
      case 'facebook_video':
      case 'tiktok_video':
      case 'instagram_video': {
        const isYt = selectedBlock.type === 'youtube';
        const isIg = selectedBlock.type === 'instagram_video';
        const currentRatio =
          c.videoAspectRatio ??
          c.youtubeAspectRatio ??
          (selectedBlock.type === 'tiktok_video' || isIg ? '9/16' : '16/9');
        const currentZoom =
          typeof c.videoZoom === 'number' && Number.isFinite(c.videoZoom)
            ? Math.max(50, Math.min(350, Math.round(c.videoZoom)))
            : 100;
        const setZoom = (val: number) =>
          updateContent({ videoZoom: Math.max(50, Math.min(350, Math.round(val))) });
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#17243D] mb-1.5">
                Rasio Embed Video
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['1/1', '4/5', '9/16', '16/9'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      updateContent(
                        isYt
                          ? { youtubeAspectRatio: opt, videoAspectRatio: opt }
                          : { videoAspectRatio: opt }
                      )
                    }
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer tabular-nums ${
                      currentRatio === opt
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {opt.replace('/', ':')}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#17243D] leading-tight">
                  Zoom / Scale Video (Manual)
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {currentZoom !== 100 && (
                    <button
                      type="button"
                      onClick={() => setZoom(100)}
                      title="Reset ke 100%"
                      className="px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <input
                    type="number"
                    min={50}
                    max={350}
                    step={5}
                    value={currentZoom}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isNaN(n)) setZoom(n);
                    }}
                    className="w-14 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-right rounded border border-[#DCE5EF] bg-white text-[#17243D] tabular-nums outline-none focus:border-[#00C98A]"
                  />
                  <span className="text-[11px] font-semibold text-[#64748B]">%</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom(currentZoom - 5)}
                  disabled={currentZoom <= 50}
                  title="Perkecil video (-5%)"
                  className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] hover:bg-[#F8FAFC] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type="range"
                  min={50}
                  max={350}
                  step={1}
                  value={currentZoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  style={rangeProgressStyle(currentZoom, 50, 350)}
                  className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer accent-[#00C98A]"
                />
                <button
                  type="button"
                  onClick={() => setZoom(currentZoom + 5)}
                  disabled={currentZoom >= 350}
                  title="Perbesar video (+5%)"
                  className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] hover:bg-[#F8FAFC] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[100, 135, 178, 225, 320].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setZoom(pct)}
                    className={`py-1 rounded text-[11px] font-semibold border cursor-pointer tabular-nums ${
                      currentZoom === pct
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#475569] border-[#DCE5EF] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B] leading-snug">
                Perbesar scale untuk menghilangkan garis hitam saat memakai rasio 1:1, 4:5, atau 9:16.
              </p>
            </div>

            <p className="text-[11px] text-[#8FA4BF]">
              Pengaturan Putar Otomatis, Mute, dan Volume tersedia pada tab <strong>Konten</strong>.
            </p>
          </div>
        );
      }

      case 'row': {
        const rowChildren = selectedBlock.children ?? [];
        const rowMode = c.rowLayoutMode ?? 'grid';
        const rowColWidth = Math.max(80, Math.min(340, c.rowColumnWidth ?? 156));
        const rowColMinH = Math.max(0, Math.min(360, c.rowColumnMinHeight ?? 0));
        const rowGap = Math.max(0, Math.min(32, c.rowGap ?? 12));

        const makeEmptySlide = (idx: number): BuilderBlock => ({
          id: createId('slide'),
          type: 'container',
          label: `Slide ${idx}`,
          style: {
            ...DEFAULT_STYLE,
            padding: 12,
            marginBottom: 0,
            minHeight: 80,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: theme.borderColor,
            backgroundColor: theme.cardBg,
            textColor: theme.textColor,
            shadow: 'sm',
            hoverLift: false,
            align: 'left',
          },
          content: {},
          children: [],
        });

        const setSlideCount = (targetCount: number) => {
          const clamped = Math.max(1, Math.min(20, Math.round(targetCount)));
          const next = [...rowChildren];
          while (next.length < clamped) {
            next.push(makeEmptySlide(next.length + 1));
          }
          const trimmed = next.slice(0, clamped);
          onUpdateBlock(selectedBlock.id, (blk) => ({
            ...blk,
            content: {
              ...blk.content,
              rowColumns:
                (blk.content.rowLayoutMode ?? 'grid') === 'grid'
                  ? Math.min(20, Math.max(1, clamped))
                  : blk.content.rowColumns,
            },
            children: trimmed,
          }));
        };

        const gridCols = Math.max(1, Math.min(6, c.rowColumns ?? 2));
        const gridRows = Math.max(
          1,
          Math.min(
            10,
            c.rowGridRows ?? Math.max(1, Math.ceil((rowChildren.length || gridCols) / gridCols))
          )
        );

        const applyGridDimensions = (nextColsRaw: number, nextRowsRaw: number) => {
          const nextCols = Math.max(1, Math.min(6, Math.round(nextColsRaw)));
          const nextRows = Math.max(1, Math.min(10, Math.round(nextRowsRaw)));
          const targetCells = Math.max(1, Math.min(20, nextCols * nextRows));
          const next = [...rowChildren];
          while (next.length < targetCells) {
            next.push(makeEmptySlide(next.length + 1));
          }
          const trimmed = next.slice(0, targetCells);
          onUpdateBlock(selectedBlock.id, (blk) => ({
            ...blk,
            content: {
              ...blk.content,
              rowLayoutMode: 'grid',
              rowColumns: nextCols,
              rowGridRows: nextRows,
            },
            children: trimmed,
          }));
        };

        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#17243D] mb-1.5">
                {label('desain.field.layoutRow', 'Susunan')}
              </label>
              <SegmentedControl<'horizontal' | 'vertical' | 'grid'>
                columns={3}
                value={rowMode}
                onChange={(m) => {
                  if (m === 'grid') {
                    const cols = Math.max(1, Math.min(6, c.rowColumns ?? 2));
                    const rows = Math.max(
                      1,
                      Math.min(
                        10,
                        c.rowGridRows ?? Math.max(1, Math.ceil((rowChildren.length || cols) / cols))
                      )
                    );
                    updateContent({ rowLayoutMode: 'grid', rowColumns: cols, rowGridRows: rows });
                  } else {
                    updateContent({ rowLayoutMode: m });
                  }
                }}
                options={[
                  { id: 'horizontal', title: 'Horizontal', label: <ArrowLeftRight className="w-3.5 h-3.5" /> },
                  { id: 'vertical', title: 'Vertikal', label: <ArrowUpDown className="w-3.5 h-3.5" /> },
                  { id: 'grid', title: 'Grid', label: <LayoutGrid className="w-3.5 h-3.5" /> },
                ]}
              />
            </div>

            {rowMode === 'grid' ? (
              <div className="p-2.5 rounded-lg bg-[#F0F5FA]/80 border border-[#DCE5EF] space-y-2">
                <div data-guide-title="true" className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#17243D]">
                    Grid (Kolom × Baris)
                  </span>
                  <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                    {rowChildren.length} / 20 sel
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-1.5 rounded-md bg-white border border-[#DCE5EF] space-y-1">
                    <span className="block text-[11px] font-semibold text-[#64748B]">
                      Kolom (1–6)
                    </span>
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={gridCols <= 1}
                        onClick={() => applyGridDimensions(gridCols - 1, gridRows)}
                        className="w-6 h-6 rounded border border-[#DCE5EF] bg-[#F8FAFC] text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                        aria-label="Kurangi kolom grid"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold tabular-nums text-[#17243D]">
                        {gridCols}
                      </span>
                      <button
                        type="button"
                        disabled={gridCols >= 6 || (gridCols + 1) * gridRows > 20}
                        onClick={() => applyGridDimensions(gridCols + 1, gridRows)}
                        className="w-6 h-6 rounded border border-[#DCE5EF] bg-[#F8FAFC] text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                        aria-label="Tambah kolom grid"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="p-1.5 rounded-md bg-white border border-[#DCE5EF] space-y-1">
                    <span className="block text-[11px] font-semibold text-[#64748B]">
                      Baris / Row (1–10)
                    </span>
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={gridRows <= 1}
                        onClick={() => applyGridDimensions(gridCols, gridRows - 1)}
                        className="w-6 h-6 rounded border border-[#DCE5EF] bg-[#F8FAFC] text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                        aria-label="Kurangi baris grid"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold tabular-nums text-[#17243D]">
                        {gridRows}
                      </span>
                      <button
                        type="button"
                        disabled={gridRows >= 10 || gridCols * (gridRows + 1) > 20}
                        onClick={() => applyGridDimensions(gridCols, gridRows + 1)}
                        className="w-6 h-6 rounded border border-[#DCE5EF] bg-[#F8FAFC] text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                        aria-label="Tambah baris grid"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={gridCols >= 6 || (gridCols + 1) * gridRows > 20}
                    onClick={() => applyGridDimensions(gridCols + 1, gridRows)}
                    className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#00C98A]" />
                    <span>Tambah Kolom</span>
                  </button>
                  <button
                    type="button"
                    disabled={gridRows >= 10 || gridCols * (gridRows + 1) > 20}
                    onClick={() => applyGridDimensions(gridCols, gridRows + 1)}
                    className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#17243D] text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#00C98A]" />
                    <span>Tambah Baris</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-2 rounded-lg bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#17243D]">
                    Jumlah Kolom / Slide (1–20)
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={rowChildren.length <= 1}
                      onClick={() => setSlideCount(rowChildren.length - 1)}
                      className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      aria-label="Kurangi kolom"
                    >
                      -
                    </button>
                    <span className="min-w-[24px] text-center text-xs font-bold tabular-nums text-[#17243D]">
                      {rowChildren.length}
                    </span>
                    <button
                      type="button"
                      disabled={rowChildren.length >= 20}
                      onClick={() => setSlideCount(rowChildren.length + 1)}
                      className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#17243D] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      aria-label="Tambah kolom"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  value={Math.max(1, Math.min(20, rowChildren.length || 1))}
                  onChange={(e) => setSlideCount(Number(e.target.value))}
                  style={rangeProgressStyle(
                    Math.max(1, Math.min(20, rowChildren.length || 1)),
                    1,
                    20
                  )}
                  className="w-full cursor-pointer"
                />
              </div>
            )}

            {rowMode === 'horizontal' && (
              <div className="space-y-2">
                <SliderRow
                  label={label('desain.field.lebarKolom', 'Ukuran Lebar Tiap Slide')}
                  value={`${rowColWidth}px`}
                  min={80}
                  max={340}
                  current={rowColWidth}
                  onChange={(val) => updateContent({ rowColumnWidth: val })}
                />
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: 'Kecil', px: 110 },
                    { label: 'Sedang', px: 150 },
                    { label: 'Besar', px: 200 },
                    { label: 'Lebar', px: 260 },
                  ].map((p) => (
                    <button
                      key={p.px}
                      type="button"
                      onClick={() => updateContent({ rowColumnWidth: p.px })}
                      className={`py-1 px-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                        rowColWidth === p.px
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-[#F0F5FA] text-[#17243D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#17243D]">
                      Tampilkan Scrollbar
                    </span>
                    <ToggleSwitch
                      checked={Boolean(c.rowShowScrollbar)}
                      onChange={(checked) => updateContent({ rowShowScrollbar: checked })}
                      label="Tampilkan Scrollbar"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#17243D]">
                      Tampilkan Indikator Titik
                    </span>
                    <ToggleSwitch
                      checked={c.rowShowDots !== false}
                      onChange={(checked) => updateContent({ rowShowDots: checked })}
                      label="Tampilkan Indikator Titik"
                    />
                  </div>
                  {c.rowShowDots !== false && (
                    <div className="space-y-1 pt-1">
                      <span className="block text-[11px] font-semibold text-[#5B708B]">
                        Posisi Indikator Titik
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([
                          { id: 'below', label: 'Di Bawah' },
                          { id: 'overlay', label: 'Mengambang di Atas' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateContent({ rowDotsPosition: opt.id })}
                            className={`py-1 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                              (c.rowDotsPosition ?? 'below') === opt.id
                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {isVisible('konten.desc.rowSlideProgress') && (
                  <p className="text-[11px] text-[#8FA4BF]">
                    {label(
                      'konten.desc.rowSlideProgress',
                      'Slide horizontal menampilkan indikator progress 3 titik secara otomatis.'
                    )}
                  </p>
                )}
              </div>
            )}

            <SliderRow
              label={label('desain.field.tinggiKolom', 'Tinggi Minimal Kolom / Slide')}
              value={rowColMinH === 0 ? 'Auto' : `${rowColMinH}px`}
              min={0}
              max={360}
              current={rowColMinH}
              onChange={(val) => updateContent({ rowColumnMinHeight: val })}
            />

            <SliderRow
              label={label('desain.field.jarakKolom', 'Jarak Antar Kolom / Slide')}
              value={`${rowGap}px`}
              min={0}
              max={32}
              current={rowGap}
              onChange={(val) => updateContent({ rowGap: val })}
            />

            {(() => {
              const popoutCards = rowChildren.filter(
                (child) =>
                  child.type === 'showcase_card' && child.content.cardVariant === 'popout_product'
              );
              if (popoutCards.length === 0) return null;
              const sample = popoutCards[0].content;
              const updateAllPopoutCards = (patch: Partial<BuilderBlock['content']>) => {
                onUpdateBlock(selectedBlock.id, (blk) => ({
                  ...blk,
                  children: (blk.children ?? []).map((child) =>
                    child.type === 'showcase_card' && child.content.cardVariant === 'popout_product'
                      ? { ...child, content: { ...child.content, ...patch } }
                      : child
                  ),
                }));
              };
              return (
                <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#17243D]">
                      Pengaturan Teks Semua Kartu ({popoutCards.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateAllPopoutCards({
                          cardTitleSize: undefined,
                          cardTitleStyle: undefined,
                          cardPriceSize: undefined,
                          cardPriceStyle: undefined,
                          cardSubtitleSize: undefined,
                          cardSubtitleStyle: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                  {(
                    [
                      {
                        label: 'Judul Produk',
                        sizeVal: sample.cardTitleSize,
                        defaultSize: 16,
                        min: 10,
                        max: 32,
                        styleVal: sample.cardTitleStyle ?? 'bold',
                        onSize: (val: number) => updateAllPopoutCards({ cardTitleSize: val }),
                        onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                          updateAllPopoutCards({ cardTitleStyle: st }),
                      },
                      {
                        label: 'Harga Produk',
                        sizeVal: sample.cardPriceSize,
                        defaultSize: 12,
                        min: 9,
                        max: 28,
                        styleVal: sample.cardPriceStyle ?? 'bold',
                        onSize: (val: number) => updateAllPopoutCards({ cardPriceSize: val }),
                        onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                          updateAllPopoutCards({ cardPriceStyle: st }),
                      },
                      {
                        label: 'Keterangan',
                        sizeVal: sample.cardSubtitleSize,
                        defaultSize: 11,
                        min: 9,
                        max: 24,
                        styleVal: sample.cardSubtitleStyle ?? 'normal',
                        onSize: (val: number) => updateAllPopoutCards({ cardSubtitleSize: val }),
                        onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                          updateAllPopoutCards({ cardSubtitleStyle: st }),
                      },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.label}
                      className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5"
                    >
                      <div className="text-[11px] font-bold text-[#17243D]">{row.label}</div>
                      <SliderRow
                        label="Besar / Kecil Teks"
                        value={row.sizeVal ? `${row.sizeVal}px` : `Auto (${row.defaultSize}px)`}
                        min={row.min}
                        max={row.max}
                        step={1}
                        current={row.sizeVal ?? row.defaultSize}
                        onChange={row.onSize}
                      />
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            { id: 'normal', label: 'Normal', cls: 'font-normal' },
                            { id: 'bold', label: 'Bold', cls: 'font-bold' },
                            { id: 'italic', label: 'Italic', cls: 'italic font-normal' },
                            { id: 'bold_italic', label: 'Italic Bold', cls: 'italic font-bold' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => row.onStyle(opt.id)}
                            className={`py-1 px-1 rounded border text-[11px] transition-colors cursor-pointer ${opt.cls} ${
                              row.styleVal === opt.id
                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                : 'bg-[#F8FAFC] text-[#17243D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        );
      }

      case 'showcase_card': {
        const isPopoutCard = c.cardVariant === 'popout_product';
        const renderPopoutControls = () => (
          <div className="p-2.5 rounded-xl bg-[#ECFDF6]/65 border border-[#00C98A]/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                <span className="text-[11px] font-bold text-[#17243D] truncate">
                  Kontrol Pop-Out 3D &amp; Bayangan Siluet
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    imageOffsetX: 16,
                    imageOffsetY: 6,
                    imageRotate: -12,
                    cardImageZoom: 112,
                  })
                }
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer shrink-0"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Default</span>
              </button>
            </div>
            <SliderRow
              label="Geser Horizontal (Offset X)"
              value={`${c.imageOffsetX ?? 16}px`}
              min={-60}
              max={70}
              step={2}
              current={c.imageOffsetX ?? 16}
              onChange={(val) => updateContent({ imageOffsetX: val })}
            />
            <SliderRow
              label="Geser Vertikal (Offset Y)"
              value={`${c.imageOffsetY ?? 6}px`}
              min={-60}
              max={60}
              step={2}
              current={c.imageOffsetY ?? 6}
              onChange={(val) => updateContent({ imageOffsetY: val })}
            />
            <SliderRow
              label="Rotasi Objek Produk"
              value={`${c.imageRotate ?? -12}°`}
              min={-45}
              max={45}
              step={1}
              current={c.imageRotate ?? -12}
              onChange={(val) => updateContent({ imageRotate: val })}
            />
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#00C98A]/20">
              <span className="text-[11px] font-medium text-[#17243D]">
                Efek Floating 3D (Hover / Tap)
              </span>
              <ToggleSwitch
                checked={c.imageHoverFloat3D !== false}
                onChange={(enabled) => updateContent({ imageHoverFloat3D: enabled })}
                label="Floating 3D Hover"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#17243D]">
                Bayangan PNG Siluet (Drop Shadow)
              </span>
              <ToggleSwitch
                checked={c.imageDropShadowEnabled !== false}
                onChange={(enabled) => updateContent({ imageDropShadowEnabled: enabled })}
                label="Bayangan Siluet PNG"
              />
            </div>
            {c.imageDropShadowEnabled !== false && (
              <div className="space-y-2 bg-white/85 rounded-lg p-2 border border-[#DCE5EF]">
                <div className="grid grid-cols-2 gap-2">
                  <SliderRow
                    label="Bayangan X"
                    value={`${c.imageDropShadowX ?? 0}px`}
                    min={-25}
                    max={25}
                    step={1}
                    current={c.imageDropShadowX ?? 0}
                    onChange={(val) => updateContent({ imageDropShadowX: val })}
                  />
                  <SliderRow
                    label="Bayangan Y"
                    value={`${c.imageDropShadowY ?? 14}px`}
                    min={-15}
                    max={36}
                    step={1}
                    current={c.imageDropShadowY ?? 14}
                    onChange={(val) => updateContent({ imageDropShadowY: val })}
                  />
                </div>
                <SliderRow
                  label="Blur Bayangan"
                  value={`${c.imageDropShadowBlur ?? 18}px`}
                  min={0}
                  max={40}
                  step={1}
                  current={c.imageDropShadowBlur ?? 18}
                  onChange={(val) => updateContent({ imageDropShadowBlur: val })}
                />
              </div>
            )}
          </div>
        );

        if (!selectedSubLayer) {
          return (
            <div className="space-y-3">
              <PhotoScaleControl
                label="Zoom Foto"
                value={c.cardImageZoom ?? (isPopoutCard ? 112 : 100)}
                onChange={(val) => updateContent({ cardImageZoom: val })}
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Fit Foto
                </label>
                <SegmentedControl<'cover' | 'contain'>
                  columns={2}
                  value={c.cardImageFit ?? (isPopoutCard ? 'contain' : 'cover')}
                  onChange={(fit) => updateContent({ cardImageFit: fit })}
                  options={[
                    {
                      id: 'cover',
                      title: 'Penuh (Cover)',
                      label: (
                        <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                          <rect x="3" y="4" width="14" height="12" rx="2" fill="currentColor" opacity="0.25" stroke="currentColor" strokeWidth="1.6" />
                          <path d="M5 13l3-3 2.5 2.5L13 10l2 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ),
                    },
                    {
                      id: 'contain',
                      title: 'Utuh (Contain)',
                      label: (
                        <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                          <rect x="2.5" y="4" width="15" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.5" />
                          <rect x="6" y="6.5" width="8" height="7" rx="1" fill="currentColor" opacity="0.3" stroke="currentColor" strokeWidth="1.4" />
                        </svg>
                      ),
                    },
                  ]}
                />
              </div>
              {isPopoutCard && renderPopoutControls()}
            </div>
          );
        }
        const subId = selectedSubLayer.id;
        const subSt = c.subLayerStyles?.[subId] ?? {};
        const isTextualCardPart = subId !== 'card_media';
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/30">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#008F63] truncate">
                  {selectedSubLayer.label}
                </div>
                <div data-guide-desc="true" className="text-[11px] text-[#51637D]">
                  Hanya mengubah bagian ini, tidak memengaruhi kartu induk.
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetSubLayerStyle(subId)}
                title="Reset gaya bagian ini"
                className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {subId === 'card_media' && (
              <>
                <PhotoScaleControl
                  label="Zoom Foto"
                  value={c.cardImageZoom ?? (isPopoutCard ? 112 : 100)}
                  onChange={(val) => updateContent({ cardImageZoom: val })}
                />
                {isPopoutCard && renderPopoutControls()}
              </>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                  Latar
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={subSt.backgroundColor || '#FFFFFF'}
                    onChange={(e) =>
                      updateSubLayerStyle(subId, { backgroundColor: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                  />
                  {subSt.backgroundColor && (
                    <button
                      type="button"
                      onClick={() => updateSubLayerStyle(subId, { backgroundColor: undefined })}
                      className="px-1.5 py-1 rounded border border-[#DCE5EF] text-[11px] bg-white text-[#51637D] cursor-pointer"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </div>
              {isTextualCardPart && (
                <div>
                  <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                    Warna
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="color"
                      value={subSt.textColor || '#0F172A'}
                      onChange={(e) => updateSubLayerStyle(subId, { textColor: e.target.value })}
                      className="w-full h-7 rounded border border-[#DCE5EF] p-0.5 bg-white cursor-pointer"
                    />
                    {subSt.textColor && (
                      <button
                        type="button"
                        onClick={() => updateSubLayerStyle(subId, { textColor: undefined })}
                        className="px-1.5 py-1 rounded border border-[#DCE5EF] text-[11px] bg-white text-[#51637D] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {isTextualCardPart && (
              <>
                <SliderRow
                  label="Ukuran"
                  value={subSt.fontSize ? `${subSt.fontSize}px` : 'Auto'}
                  min={10}
                  max={36}
                  step={1}
                  current={subSt.fontSize ?? 14}
                  onChange={(val) => updateSubLayerStyle(subId, { fontSize: val })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Tebal
                    </label>
                    <select
                      value={subSt.fontWeightCss ?? ''}
                      onChange={(e) =>
                        updateSubLayerStyle(subId, {
                          fontWeightCss: (e.target.value || undefined) as BlockStyle['fontWeightCss'],
                        })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                    >
                      <option value="">Auto</option>
                      <option value="400">400</option>
                      <option value="500">500</option>
                      <option value="600">600</option>
                      <option value="700">700</option>
                      <option value="800">800</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                      Gaya
                    </label>
                    <SegmentedControl<'normal' | 'italic'>
                      columns={2}
                      value={subSt.fontStyle ?? 'normal'}
                      onChange={(fontStyle) => updateSubLayerStyle(subId, { fontStyle })}
                      options={[
                        { id: 'normal', title: 'Normal', label: <Type className="w-3.5 h-3.5" /> },
                        { id: 'italic', title: 'Miring', label: <Italic className="w-3.5 h-3.5" /> },
                      ]}
                    />
                  </div>
                </div>
              </>
            )}

            <SliderRow
              label="Padding Bagian"
              value={subSt.padding !== undefined ? `${subSt.padding}px` : 'Auto'}
              min={0}
              max={32}
              step={1}
              current={subSt.padding ?? 0}
              onChange={(val) => updateSubLayerStyle(subId, { padding: val })}
            />
            <SliderRow
              label="Lengkung Sudut Bagian"
              value={subSt.borderRadius !== undefined ? `${subSt.borderRadius}px` : 'Auto'}
              min={0}
              max={32}
              step={1}
              current={subSt.borderRadius ?? 0}
              onChange={(val) => updateSubLayerStyle(subId, { borderRadius: val })}
            />
            <SliderRow
              label="Transparansi Bagian"
              value={`${subSt.opacity ?? 100}%`}
              min={10}
              max={100}
              step={5}
              current={subSt.opacity ?? 100}
              onChange={(val) => updateSubLayerStyle(subId, { opacity: val })}
            />
          </div>
        );
      }

      case 'container':
        return (
          <ContainerSliderControls
            selectedBlock={selectedBlock}
            onUpdateBlock={onUpdateBlock}
          />
        );

      case 'text':
      default:
        return null;
    }
  };

  const shadowSizePx = resolveShadowSizePx(s.shadow, s.shadowSize);
  const padTopVal = s.paddingTop ?? s.padding;
  const padBottomVal = s.paddingBottom ?? s.padding;
  const padRightVal = s.paddingRight ?? s.paddingX ?? s.padding;
  const padLeftVal = s.paddingLeft ?? s.paddingX ?? s.padding;
  const marginTopVal = s.marginTop ?? 0;
  const radiusVal =
    selectedBlock.type === 'menu_icon'
      ? Math.max(0, Math.min(48, c.menuIconRadius ?? s.borderRadius ?? 14))
      : Math.max(0, Math.min(48, s.borderRadius));
  const isTransparentBg = s.backgroundColor === 'transparent';

  const findParentCardContainerBlock = (
    list: BuilderBlock[],
    targetId: string
  ): BuilderBlock | null => {
    for (const blk of list) {
      if (blk.type === 'container') {
        const match = findPrimaryMergedCardMatch(blk);
        if (
          match &&
          (match.primaryChild.id === targetId ||
            match.directChild.id === targetId ||
            match.wrapperIds.includes(targetId))
        ) {
          return blk;
        }
      }
      if (blk.children?.length) {
        const found = findParentCardContainerBlock(blk.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };
  const parentCardContainer =
    findParentCardContainerBlock(allBlocks, selectedBlock.id);
  const showMergeCardBgToggle =
    !selectedSubLayer &&
    (supportsMergeInnerCardToggle(selectedBlock) || Boolean(parentCardContainer));
  const passthroughTargetContainer =
    selectedBlock.type === 'container' && !findPrimaryMergedCardMatch(selectedBlock)
      ? findDeepestMergedCardContainer(selectedBlock)
      : null;
  const isChildOfCardContainer = Boolean(parentCardContainer);
  const isMergeCardBgEnabled =
    isChildOfCardContainer && parentCardContainer
      ? isContainerMergingInnerCard(parentCardContainer).merged
      : passthroughTargetContainer
        ? isMergedCardPassthroughWrapper(selectedBlock) &&
          isContainerMergingInnerCard(passthroughTargetContainer).merged
        : selectedBlock.type === 'container'
          ? isContainerMergingInnerCard(selectedBlock).merged
          : isInnerCardBgMerged(selectedBlock);

  const applyMergeFlagToIds = (
    node: BuilderBlock,
    targetIds: Set<string>,
    next: boolean
  ): BuilderBlock => {
    const nextNode = targetIds.has(node.id)
      ? { ...node, content: { ...node.content, mergeInnerCardBg: next } }
      : node;
    if (!nextNode.children?.length) return nextNode;
    return {
      ...nextNode,
      children: nextNode.children.map((ch) => applyMergeFlagToIds(ch, targetIds, next)),
    };
  };

  const handleToggleMergeCardBg = (next: boolean) => {
    if (passthroughTargetContainer) {
      onUpdateBlock(selectedBlock.id, (blk) => {
        const ids = new Set<string>([blk.id]);
        const deep = findDeepestMergedCardContainer(blk);
        if (deep) {
          ids.add(deep.id);
          const match = findPrimaryMergedCardMatch(deep);
          if (match) {
            ids.add(match.primaryChild.id);
            ids.add(match.directChild.id);
            for (const wId of match.wrapperIds) ids.add(wId);
          }
        }
        return applyMergeFlagToIds(blk, ids, next);
      });
      return;
    }
    const targetContainer =
      isChildOfCardContainer && parentCardContainer
        ? parentCardContainer
        : selectedBlock.type === 'container'
          ? selectedBlock
          : null;
    if (targetContainer) {
      onUpdateBlock(targetContainer.id, (blk) => {
        const match = findPrimaryMergedCardMatch(blk);
        const ids = new Set<string>([blk.id]);
        if (match) {
          ids.add(match.primaryChild.id);
          ids.add(match.directChild.id);
          for (const wId of match.wrapperIds) ids.add(wId);
        }
        return applyMergeFlagToIds(blk, ids, next);
      });
      return;
    }
    updateContent({ mergeInnerCardBg: next });
  };

  const culinaryTargetBlock =
    selectedBlock.type === 'culinary_spin_slider'
      ? selectedBlock
      : selectedBlock.type === 'container'
        ? (() => {
            const primary = findPrimaryMergedCardChild(selectedBlock);
            return primary?.type === 'culinary_spin_slider' ? primary : null;
          })()
        : null;

  const updateCulinaryHeaderFlag = (
    patch: Partial<Pick<BuilderBlock['content'], 'culinaryShowHeader' | 'culinaryShowBackButton' | 'culinaryShowCartBadge'>>
  ) => {
    if (!culinaryTargetBlock) return;
    if (selectedBlock.id === culinaryTargetBlock.id) {
      updateContent(patch);
      return;
    }
    onUpdateBlock(selectedBlock.id, (blk) => ({
      ...blk,
      children: (blk.children ?? []).map((ch) =>
        ch.id === culinaryTargetBlock.id
          ? { ...ch, content: { ...ch.content, ...patch } }
          : ch
      ),
    }));
  };

  return (
    <div className="px-2.5 pt-1 pb-4 space-y-2 bg-[#F4F7FB]">
      {/* Toggle Satukan Warna Card (Opsi 4 — Default Aktif untuk semua blok card & mendatang) */}
      {showMergeCardBgToggle && (
        <div className="px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white shadow-2xs flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#17243D] leading-tight">
              Satukan Warna Card
            </div>
            <div className="text-[10px] text-[#64748B] leading-snug mt-0.5">
              Warna latar isi dalam langsung menyatu menjadi warna card tanpa bingkai ganda.
            </div>
          </div>
          <ToggleSwitch
            checked={isMergeCardBgEnabled}
            onChange={handleToggleMergeCardBg}
            label="Satukan Warna Card"
          />
        </div>
      )}

      {/* Tampil / Sembunyi Ikon Header Atas Slide Kuliner (Panah Kiri ← & Keranjang Kanan) */}
      {!selectedSubLayer && culinaryTargetBlock && (
        <div className="px-3 py-2 rounded-xl border border-[#DCE5EF] bg-white shadow-2xs space-y-2">
          <div className="text-[11px] font-semibold text-[#17243D] leading-tight">
            Ikon Atas Slide Menu
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#334155]">
              Tombol Panah Kiri (←)
            </span>
            <ToggleSwitch
              checked={
                culinaryTargetBlock.content.culinaryShowHeader !== false &&
                culinaryTargetBlock.content.culinaryShowBackButton !== false
              }
              onChange={(val) =>
                updateCulinaryHeaderFlag(
                  val
                    ? { culinaryShowHeader: true, culinaryShowBackButton: true }
                    : { culinaryShowBackButton: false }
                )
              }
              label="Tombol Panah Kiri"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#334155]">
              Tombol Keranjang Kanan
            </span>
            <ToggleSwitch
              checked={
                culinaryTargetBlock.content.culinaryShowHeader !== false &&
                culinaryTargetBlock.content.culinaryShowCartBadge !== false
              }
              onChange={(val) =>
                updateCulinaryHeaderFlag(
                  val
                    ? { culinaryShowHeader: true, culinaryShowCartBadge: true }
                    : { culinaryShowCartBadge: false }
                )
              }
              label="Tombol Keranjang Kanan"
            />
          </div>
        </div>
      )}

      {/* 1. PENGATURAN KHUSUS KOMPONEN — Paling atas pada tab Desain */}
      {hasSpecificVisualControls && isVisible('desain.sec.specific') && isDesignSectionAllowed('specific') && (
        <AccordionSection
          id="specific"
          title={
            selectedSubLayer
              ? selectedSubLayer.label
              : label('desain.sec.specific', 'Khusus')
          }
          icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
          isOpen={activeOpenSection === 'specific'}
          onToggle={() => toggleSection('specific')}
        >
          {renderSpecificControls()}
        </AccordionSection>
      )}

      {/* 2. GAYA VISUAL — Filtered by component capability (P2-B) */}
      {caps.showVisualAccordion && isVisible('desain.sec.visual') && isDesignSectionAllowed('visual') && (
        <AccordionSection
          id="visual"
          title={label('desain.sec.visual', 'Visual')}
          icon={<Sparkles className="w-3.5 h-3.5" />}
          isOpen={activeOpenSection === 'visual'}
          onToggle={() => toggleSection('visual')}
        >
        {/* Bentuk: Bulat | Segi Empat | Kotak | Kapsul (Ikon saja) */}
        {caps.showShapePresets && (
          <div className="space-y-2">
            <SegmentedControl<BlockShapePreset>
              columns={4}
              value={currentShapePreset}
              onChange={applyShapePreset}
              options={[
                {
                  id: 'circle',
                  title: 'Bulat',
                  label: (
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
                    </svg>
                  ),
                },
                {
                  id: 'rounded',
                  title: 'Sudut Melengkung',
                  label: (
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <rect x="3.5" y="3.5" width="13" height="13" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
                    </svg>
                  ),
                },
                {
                  id: 'square',
                  title: 'Kotak Siku',
                  label: (
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <rect x="3.5" y="3.5" width="13" height="13" rx="0.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
                    </svg>
                  ),
                },
                {
                  id: 'pill',
                  title: 'Kapsul',
                  label: (
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <rect x="2" y="5.5" width="16" height="9" rx="4.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
                    </svg>
                  ),
                },
              ]}
            />
            {selectedBlock.type === 'image' && (
              <PhotoScaleControl
                label="Zoom Foto"
                value={c.imageZoom ?? 100}
                onChange={(val) => updateContent({ imageZoom: val })}
              />
            )}
            {selectedBlock.type === 'menu_icon' && (
              <PhotoScaleControl
                label="Zoom Foto"
                value={c.menuIconImageZoom ?? 100}
                onChange={(val) => updateContent({ menuIconImageZoom: val })}
              />
            )}
            {selectedBlock.type === 'showcase_card' && (
              <PhotoScaleControl
                label="Zoom Foto"
                value={c.cardImageZoom ?? 100}
                onChange={(val) => updateContent({ cardImageZoom: val })}
              />
            )}
          </div>
        )}

        {/* Preset Wadah Cepat — only on container/card/section components */}
        {caps.showContainerQuickPresets && (
        <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
          <div data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">
            Preset Cepat
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateStyleWithToken(
                  {
                    shapePreset: 'rounded',
                    backgroundMode: 'solid',
                    backgroundColor: '#FFFFFF',
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    shadow: 'sm',
                    shadowSize: 8,
                    hoverLift: true,
                    useThemeTextColor: false,
                    textColor: '#0F172A',
                  },
                  ['backgroundColor', 'textColor', 'borderColor']
                )
              }
              className="py-1.5 px-2 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-semibold text-[#17243D] cursor-pointer"
            >
              Kartu Bersih
            </button>
            <button
              type="button"
              onClick={() =>
                updateStyleWithToken(
                  {
                    shapePreset: 'rounded',
                    backgroundMode: 'gradient',
                    gradientColor1: '#EA580C',
                    gradientColor2: '#9A3412',
                    gradientAngle: 135,
                    borderRadius: 20,
                    borderWidth: 0,
                    shadow: 'md',
                    shadowSize: 20,
                    hoverLift: true,
                    useThemeTextColor: false,
                    textColor: '#FFFFFF',
                  },
                  ['backgroundColor', 'textColor']
                )
              }
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
              style={{ backgroundImage: 'linear-gradient(135deg, #EA580C, #9A3412)' }}
            >
              Gradasi
            </button>
          </div>
        </div>
        )}

        {/* Latar & Gradasi */}
        {caps.showBgAndGradient && (
        <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#17243D]">
              {label('desain.field.latarGradasi', 'Latar')}
            </span>
            <div className="inline-flex rounded-md bg-white border border-[#DCE5EF] p-0.5 gap-0.5">
              <button
                type="button"
                title="Warna Solid"
                aria-label="Warna Solid"
                onClick={() => updateStyle({ backgroundMode: 'solid' })}
                className={`p-1 rounded cursor-pointer flex items-center justify-center ${
                  (s.backgroundMode ?? 'solid') === 'solid'
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#8FA4BF] hover:text-[#17243D]'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-sm bg-current block" />
              </button>
              <button
                type="button"
                title="Gradasi"
                aria-label="Gradasi"
                onClick={() =>
                  updateStyleWithToken(
                    {
                      backgroundMode: 'gradient',
                      gradientColor1: s.gradientColor1 || '#EA580C',
                      gradientColor2: s.gradientColor2 || '#9A3412',
                      gradientAngle: s.gradientAngle ?? 135,
                    },
                    ['backgroundColor']
                  )
                }
                className={`p-1 rounded cursor-pointer flex items-center justify-center ${
                  s.backgroundMode === 'gradient'
                    ? 'bg-[#17243D] text-white'
                    : 'text-[#8FA4BF] hover:text-[#17243D]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-sm block"
                  style={{ backgroundImage: 'linear-gradient(135deg, #00C98A, #3B82F6)' }}
                />
              </button>
            </div>
          </div>

          {(s.backgroundMode ?? 'solid') === 'solid' ? (
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#17243D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTransparentBg}
                  onChange={(e) =>
                    updateStyleWithToken(
                      { backgroundColor: e.target.checked ? 'transparent' : theme.cardBg || '#FFFFFF' },
                      ['backgroundColor']
                    )
                  }
                  className="accent-[#17243D] rounded cursor-pointer"
                />
                <span>Transparan</span>
              </label>
              {!isTransparentBg && (
                <div className="w-full pt-1">
                  <ColorLibraryPicker
                    compact
                    value={s.backgroundColor === 'transparent' ? '#FFFFFF' : s.backgroundColor}
                    fallback={theme.cardBg || '#FFFFFF'}
                    recommendedColors={[theme.cardBg, theme.canvasBg, theme.accentColor, theme.borderColor]}
                    onChange={(hex) =>
                      updateStyleWithToken({ backgroundColor: hex }, ['backgroundColor'])
                    }
                    onSelectGradient={(gp) =>
                      updateStyleWithToken(
                        {
                          backgroundMode: 'gradient',
                          gradientColor1: gp.color1,
                          gradientColor2: gp.color2,
                          gradientColor3: gp.color3,
                          gradientAngle: gp.angle,
                          useThemeTextColor: false,
                          textColor: gp.suggestedTextColor,
                        },
                        ['backgroundColor', 'textColor']
                      )
                    }
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div
                className="w-full h-6 rounded-lg border border-[#DCE5EF]"
                style={{
                  backgroundImage:
                    buildLinearGradientCss(s) ||
                    'linear-gradient(135deg, #EA580C 0%, #9A3412 100%)',
                }}
              />
              <div className="space-y-1.5">
                <ColorLibraryPicker
                  label="Warna 1"
                  compact
                  value={s.gradientColor1 || '#EA580C'}
                  fallback="#EA580C"
                  onChange={(hex) =>
                    updateStyleWithToken({ gradientColor1: hex }, ['backgroundColor'])
                  }
                />
                <ColorLibraryPicker
                  label="Warna 2"
                  compact
                  value={s.gradientColor2 || '#9A3412'}
                  fallback="#9A3412"
                  onChange={(hex) =>
                    updateStyleWithToken({ gradientColor2: hex }, ['backgroundColor'])
                  }
                />
                {s.gradientColor3 ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#17243D]">Warna 3</span>
                      <button
                        type="button"
                        onClick={() => updateStyle({ gradientColor3: undefined })}
                        className="text-[11px] font-semibold text-[#8FA4BF] hover:text-red-600 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                    <ColorLibraryPicker
                      compact
                      value={s.gradientColor3}
                      fallback="#7C2D12"
                      onChange={(hex) =>
                        updateStyleWithToken({ gradientColor3: hex }, ['backgroundColor'])
                      }
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateStyleWithToken({ gradientColor3: '#7C2D12' }, ['backgroundColor'])
                    }
                    className="w-full py-1 rounded-lg border border-dashed border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                  >
                    + Tambah Warna 3
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-[#17243D]">Sudut Gradasi</span>
                  <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                    {clampGradientAngle(s.gradientAngle ?? 135)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={clampGradientAngle(s.gradientAngle ?? 135)}
                  onChange={(e) =>
                    updateStyleWithToken(
                      { gradientAngle: Number(e.target.value) },
                      ['backgroundColor']
                    )
                  }
                  style={rangeProgressStyle(clampGradientAngle(s.gradientAngle ?? 135), 0, 360)}
                  className="w-full cursor-pointer"
                />
                <div className="grid grid-cols-5 gap-1 mt-1">
                  {[0, 45, 90, 135, 180].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() =>
                        updateStyleWithToken({ gradientAngle: deg }, ['backgroundColor'])
                      }
                      className={`py-0.5 rounded border text-[11px] font-semibold cursor-pointer tabular-nums ${
                        clampGradientAngle(s.gradientAngle ?? 135) === deg
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-white text-[#17243D] border-[#DCE5EF]'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              <GradientLibraryBar
                color1={s.gradientColor1 || '#EA580C'}
                color2={s.gradientColor2 || '#9A3412'}
                color3={s.gradientColor3}
                angle={clampGradientAngle(s.gradientAngle ?? 135)}
                onApplyGradient={(gp) =>
                  updateStyleWithToken(
                    {
                      backgroundMode: 'gradient',
                      gradientColor1: gp.color1,
                      gradientColor2: gp.color2,
                      gradientColor3: gp.color3,
                      gradientAngle: gp.angle,
                      useThemeTextColor: false,
                      textColor: gp.suggestedTextColor,
                    },
                    ['backgroundColor', 'textColor']
                  )
                }
              />
            </div>
          )}
        </div>
        )}

        {/* Lengkung Sudut */}
        <SliderRow
          label={label('desain.field.lengkungSudut', 'Lengkung Sudut')}
          value={`${radiusVal}px`}
          min={0}
          max={48}
          current={radiusVal}
          onChange={(val) => {
            onUpdateBlock(selectedBlock.id, (blk) => {
              const nextContent =
                blk.type === 'menu_icon'
                  ? { ...blk.content, menuIconShape: 'rounded' as const, menuIconRadius: val }
                  : blk.content;
              return {
                ...blk,
                style: {
                  ...blk.style,
                  borderRadius: val,
                  shapePreset: val === 0 ? 'square' : 'rounded',
                },
                content: nextContent,
              };
            });
          }}
        />

        {/* Efek Kaca (Blur) */}
        {caps.showBgAndGradient && (
          <SliderRow
            label={label('desain.field.efekKaca', 'Efek Kaca (Blur)')}
            value={`${s.blur}px`}
            min={0}
            max={24}
            current={s.blur}
            onChange={(val) => updateStyle({ blur: val })}
          />
        )}

        {/* Efek Bayangan (Shadow) Slider + Warna Bayangan */}
        <div className="space-y-1.5">
          <SliderRow
            label={label('desain.field.efekBayangan', 'Bayangan')}
            value={`${shadowSizePx}px`}
            min={0}
            max={48}
            current={shadowSizePx}
            onChange={(val) =>
              updateStyle({
                shadowSize: val,
                shadow: val === 0 ? 'none' : val <= 12 ? 'sm' : val <= 28 ? 'md' : 'lg',
              })
            }
          />
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#51637D]">Warna Bayangan</span>
              {s.shadowColor && (
                <button
                  type="button"
                  onClick={() => updateStyle({ shadowColor: undefined })}
                  className="px-1.5 py-0.5 rounded border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] hover:bg-[#F0F5FA] cursor-pointer"
                >
                  Bawaan
                </button>
              )}
            </div>
            <ColorLibraryPicker
              compact
              value={s.shadowColor || '#0F172A'}
              fallback="#0F172A"
              onChange={(hex) => updateStyle({ shadowColor: hex })}
            />
          </div>
        </div>

        {/* Latar Belakang Gambar — only on container/card blocks */}
        {caps.showBgImage && (
        <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
          <div data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">Gambar Latar</div>
          <input
            type="url"
            value={s.bgImageUrl ?? ''}
            onChange={(e) => updateStyle({ bgImageUrl: e.target.value })}
            placeholder="https://... (gambar latar)"
            className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
          />
          {s.bgImageUrl && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Posisi</label>
                  <select
                    value={s.bgPosition ?? 'center'}
                    onChange={(e) =>
                      updateStyle({ bgPosition: e.target.value as BlockStyle['bgPosition'] })
                    }
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  >
                    <option value="center">Tengah</option>
                    <option value="top">Atas</option>
                    <option value="bottom">Bawah</option>
                    <option value="left">Kiri</option>
                    <option value="right">Kanan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Ukuran</label>
                  <select
                    value={s.bgSize ?? 'cover'}
                    onChange={(e) => updateStyle({ bgSize: e.target.value as BlockStyle['bgSize'] })}
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  >
                    <option value="cover">Penuh</option>
                    <option value="contain">Utuh</option>
                    <option value="auto">Auto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Ulang</label>
                  <select
                    value={s.bgRepeat ?? 'no-repeat'}
                    onChange={(e) =>
                      updateStyle({ bgRepeat: e.target.value as BlockStyle['bgRepeat'] })
                    }
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  >
                    <option value="no-repeat">Tidak</option>
                    <option value="repeat">Ulangi</option>
                    <option value="repeat-x">Samping</option>
                    <option value="repeat-y">Bawah</option>
                  </select>
                </div>
              </div>
              <PhotoScaleControl
                label="Zoom Latar"
                value={s.bgImageScale ?? 100}
                onChange={(val) => updateStyle({ bgImageScale: val })}
              />
            </div>
          )}
        </div>
        )}

        {/* Efek Melayang */}
        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF]">
          <div>
            <div className="text-[11px] font-semibold text-[#17243D]">
              {label('desain.field.efekHoverLift', 'Melayang')}
            </div>
            <div data-guide-desc="true" className="text-[11px] text-[#8FA4BF]">Terangkat halus saat disentuh</div>
          </div>
          <ToggleSwitch
            checked={Boolean(s.hoverLift)}
            onChange={(checked) => updateStyle({ hoverLift: checked })}
            label="Efek Melayang"
          />
        </div>

        {/* Garis Tepi: Ketebalan, Gaya & Warna */}
        <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
          <SliderRow
            label={label('desain.field.ketebalanGarisTepi', 'Garis')}
            value={`${s.borderWidth}px`}
            min={0}
            max={16}
            current={s.borderWidth}
            onChange={(val) => updateStyle({ borderWidth: val })}
          />
          <div className="grid grid-cols-5 gap-1">
            {[0, 1, 2, 4, 6].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateStyle({ borderWidth: w })}
                className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                  s.borderWidth === w
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-[#F0F5FA] text-[#17243D] border-[#DCE5EF]'
                }`}
              >
                {w}px
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <ColorLibraryPicker
              label={label('desain.field.warnaGarisTepi', 'Warna Garis')}
              compact
              value={s.borderColor}
              fallback={theme.borderColor || '#E2E8F0'}
              recommendedColors={[theme.borderColor, theme.accentColor, theme.textColor]}
              onChange={(hex) => updateStyleWithToken({ borderColor: hex }, ['borderColor'])}
            />
            <div>
              <SegmentedControl<'solid' | 'dashed' | 'dotted' | 'double' | 'none'>
                columns={5}
                value={s.borderStyle ?? 'solid'}
                onChange={(borderStyle) => updateStyle({ borderStyle })}
                options={[
                  {
                    id: 'solid',
                    title: 'Garis Solid',
                    label: (
                      <svg viewBox="0 0 24 12" className="w-5 h-3" aria-hidden="true">
                        <line x1="2" y1="6" x2="22" y2="6" stroke="currentColor" strokeWidth="2.2" />
                      </svg>
                    ),
                  },
                  {
                    id: 'dashed',
                    title: 'Putus-putus',
                    label: (
                      <svg viewBox="0 0 24 12" className="w-5 h-3" aria-hidden="true">
                        <line x1="2" y1="6" x2="22" y2="6" stroke="currentColor" strokeWidth="2.2" strokeDasharray="4 2.5" />
                      </svg>
                    ),
                  },
                  {
                    id: 'dotted',
                    title: 'Titik-titik',
                    label: (
                      <svg viewBox="0 0 24 12" className="w-5 h-3" aria-hidden="true">
                        <line x1="2" y1="6" x2="22" y2="6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 4.2" />
                      </svg>
                    ),
                  },
                  {
                    id: 'double',
                    title: 'Ganda',
                    label: (
                      <svg viewBox="0 0 24 12" className="w-5 h-3" aria-hidden="true">
                        <line x1="2" y1="4" x2="22" y2="4" stroke="currentColor" strokeWidth="1.5" />
                        <line x1="2" y1="8" x2="22" y2="8" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    ),
                  },
                  {
                    id: 'none',
                    title: 'Tanpa Garis',
                    label: (
                      <svg viewBox="0 0 24 12" className="w-5 h-3" aria-hidden="true">
                        <line x1="6" y1="2" x2="18" y2="10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </AccordionSection>
      )}

      {/* 2. LAYOUT & SPASI — Unified across ALL components (Gambar 1) */}
      {isVisible('desain.sec.layout') && isDesignSectionAllowed('layout') && (
        <AccordionSection
          id="layout"
          title={label('desain.sec.layout', 'Layout & Spasi')}
          icon={<Maximize2 className="w-3.5 h-3.5" />}
          isOpen={activeOpenSection === 'layout'}
          onToggle={() => toggleSection('layout')}
        >
        {caps.showFullSpacingControls && (
        <>
        <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#17243D] flex items-center gap-1.5">
              <LayoutTemplate className="w-3.5 h-3.5 text-[#00C98A]" />
              <span>{label('desain.field.fullKananKiri', 'Full Kanan-Kiri')}</span>
            </span>
            <ToggleSwitch
              checked={Boolean(s.fullBleed)}
              onChange={(checked) =>
                updateStyle(
                  checked ? { fullBleed: true, widthPercent: 100 } : { fullBleed: false }
                )
              }
              label={label('desain.field.fullKananKiri', 'Full Kanan-Kiri')}
            />
          </div>
          {s.fullBleed && s.borderRadius > 0 && (
            <button
              type="button"
              onClick={() => updateStyle({ borderRadius: 0, shapePreset: 'square' })}
              className="px-2 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#17243D] hover:border-[#00C98A] cursor-pointer"
            >
              Sudut 0px
            </button>
          )}
        </div>

        {/* Padding Atas */}
        <SliderRow
          label="Padding Atas"
          value={`${padTopVal}px`}
          min={0}
          max={48}
          current={padTopVal}
          onChange={(val) => updateStyle({ paddingTop: val })}
        />

        {/* Padding Bawah + 0px */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-[#17243D]">Padding Bawah</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateStyle({ paddingBottom: 0 })}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  padBottomVal === 0
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-white text-[#17243D] border-[#DCE5EF]'
                }`}
              >
                0px
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                {padBottomVal}px
              </span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={48}
            value={padBottomVal}
            onChange={(e) => updateStyle({ paddingBottom: Number(e.target.value) })}
            style={rangeProgressStyle(padBottomVal, 0, 48)}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Padding Kanan + 0px */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-[#17243D]">Padding Kanan</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateStyle({ paddingRight: 0 })}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  padRightVal === 0
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-white text-[#17243D] border-[#DCE5EF]'
                }`}
              >
                0px
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                {padRightVal}px
              </span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={48}
            value={padRightVal}
            onChange={(e) => updateStyle({ paddingRight: Number(e.target.value) })}
            style={rangeProgressStyle(padRightVal, 0, 48)}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Padding Kiri + 0px */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-[#17243D]">Padding Kiri</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateStyle({ paddingLeft: 0 })}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  padLeftVal === 0
                    ? 'bg-[#17243D] text-white border-[#17243D]'
                    : 'bg-white text-[#17243D] border-[#DCE5EF]'
                }`}
              >
                0px
              </button>
              <span className="font-mono text-[11px] font-semibold text-[#17243D] tabular-nums">
                {padLeftVal}px
              </span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={48}
            value={padLeftVal}
            onChange={(e) => updateStyle({ paddingLeft: Number(e.target.value) })}
            style={rangeProgressStyle(padLeftVal, 0, 48)}
            className="w-full cursor-pointer"
          />
        </div>
        </>
        )}

        {/* Jarak Atas (Margin) */}
        <SliderRow
          label="Jarak Atas (Margin)"
          value={`${marginTopVal}px`}
          min={0}
          max={64}
          current={marginTopVal}
          onChange={(val) => updateStyle({ marginTop: val })}
        />

        {/* Jarak Bawah (Margin) */}
        <SliderRow
          label={label('desain.field.jarakBawah', 'Jarak Bawah (Margin)')}
          value={`${s.marginBottom}px`}
          min={0}
          max={64}
          current={s.marginBottom}
          onChange={(val) => updateStyle({ marginBottom: val })}
        />

        {/* Jarak Kiri & Kanan (Margin Horizontal) + Perataan Mandiri (Align Self) */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
              Margin Kiri (px)
            </label>
            <input
              type="number"
              min={0}
              max={64}
              value={s.marginLeft ?? 0}
              onChange={(e) =>
                updateStyle({
                  marginLeft:
                    e.target.value === '' ? undefined : Math.max(0, Math.min(64, Number(e.target.value))),
                })
              }
              className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
              Margin Kanan (px)
            </label>
            <input
              type="number"
              min={0}
              max={64}
              value={s.marginRight ?? 0}
              onChange={(e) =>
                updateStyle({
                  marginRight:
                    e.target.value === '' ? undefined : Math.max(0, Math.min(64, Number(e.target.value))),
                })
              }
              className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
            Perataan di Dalam Wadah (Align Self)
          </label>
          <select
            value={s.alignSelf ?? 'auto'}
            onChange={(e) =>
              updateStyle({ alignSelf: e.target.value as BlockStyle['alignSelf'] })
            }
            className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
          >
            <option value="auto">Otomatis</option>
            <option value="flex-start">Rata Kiri / Awal</option>
            <option value="center">Tengah</option>
            <option value="flex-end">Rata Kanan / Akhir</option>
            <option value="stretch">Penuh (Stretch)</option>
          </select>
        </div>

        {/* Lebar Elemen, Tinggi Minimal & Tinggi Maksimal (Besar/Kecil Kartu & Box) */}
        <div className="pt-1.5 border-t border-[#DCE5EF] space-y-2">
          <div className="space-y-1">
            <SliderRow
              label={label('desain.field.lebarElemen', 'Lebar Elemen / Kartu')}
              value={`${s.widthPercent}%`}
              min={20}
              max={100}
              current={s.widthPercent}
              onChange={(val) =>
                updateStyle({ widthPercent: val, fullBleed: val < 100 ? false : s.fullBleed })
              }
            />
            <div className="grid grid-cols-4 gap-1">
              {[50, 75, 90, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() =>
                    updateStyle({ widthPercent: pct, fullBleed: pct < 100 ? false : s.fullBleed })
                  }
                  className={`py-0.5 rounded border text-[11px] font-semibold cursor-pointer tabular-nums ${
                    s.widthPercent === pct
                      ? 'bg-[#17243D] text-white border-[#17243D]'
                      : 'bg-white text-[#17243D] border-[#DCE5EF]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
          {caps.showFullSpacingControls && (
            <>
              <SliderRow
                label={label('desain.field.tinggiMinimal', 'Tinggi Min')}
                value={s.minHeight > 0 ? `${s.minHeight}px` : 'Otomatis'}
                min={0}
                max={600}
                current={s.minHeight}
                onChange={(val) => updateStyle({ minHeight: val })}
              />
              <SliderRow
                label="Tinggi Maks"
                value={s.maxHeight && s.maxHeight > 0 ? `${s.maxHeight}px` : 'Otomatis'}
                min={0}
                max={600}
                current={s.maxHeight ?? 0}
                onChange={(val) => updateStyle({ maxHeight: val > 0 ? val : undefined })}
              />
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Lebar Min (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={1280}
                    value={s.minWidth ?? ''}
                    placeholder="Auto"
                    onChange={(e) =>
                      updateStyle({
                        minWidth: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Lebar Maks (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={1280}
                    value={s.maxWidth ?? ''}
                    placeholder="Auto"
                    onChange={(e) =>
                      updateStyle({
                        maxWidth: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#51637D] mb-0.5">Tinggi Tetap</label>
                  <input
                    type="number"
                    min={0}
                    max={1200}
                    value={s.heightPx ?? ''}
                    placeholder="Auto"
                    onChange={(e) =>
                      updateStyle({
                        heightPx: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </AccordionSection>
      )}

      {/* 3. TATA LETAK & POSISI (Bagian D) */}
      {caps.showLayoutPositionAccordion && isVisible('desain.sec.posisi') && isDesignSectionAllowed('position') && (
        <AccordionSection
          id="position"
          title={label('desain.sec.posisi', 'Posisi')}
          icon={<LayoutTemplate className="w-3.5 h-3.5" />}
          isOpen={activeOpenSection === 'position'}
          onToggle={() => toggleSection('position')}
        >
        <div className="space-y-2.5">
          {caps.showFlexGridControls && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Tampilan
                  </label>
                  <select
                    value={s.displayMode ?? 'block'}
                    onChange={(e) =>
                      updateStyle({ displayMode: e.target.value as BlockStyle['displayMode'] })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                  >
                    <option value="block">Blok</option>
                    <option value="flex">Fleksibel (Flex)</option>
                    <option value="grid">Kisi (Grid)</option>
                    <option value="inline-flex">Sebaris Fleksibel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Luapan Konten
                  </label>
                  <select
                    value={s.overflow ?? 'visible'}
                    onChange={(e) =>
                      updateStyle({ overflow: e.target.value as BlockStyle['overflow'] })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                  >
                    <option value="visible">Terlihat</option>
                    <option value="hidden">Tersembunyi</option>
                    <option value="auto">Otomatis</option>
                    <option value="scroll">Gulir</option>
                  </select>
                </div>
              </div>

              {(s.displayMode === 'flex' || s.displayMode === 'inline-flex' || s.displayMode === 'grid') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">Arah</label>
                    <select
                      value={s.flexDirection ?? 'column'}
                      onChange={(e) =>
                        updateStyle({ flexDirection: e.target.value as BlockStyle['flexDirection'] })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      <option value="column">Vertikal</option>
                      <option value="row">Horizontal</option>
                      <option value="column-reverse">Vertikal Terbalik</option>
                      <option value="row-reverse">Horizontal Terbalik</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">Bungkus</label>
                    <select
                      value={s.flexWrap ?? 'nowrap'}
                      onChange={(e) =>
                        updateStyle({ flexWrap: e.target.value as BlockStyle['flexWrap'] })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      <option value="nowrap">Satu Baris</option>
                      <option value="wrap">Bungkus Baris</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">Perataan</label>
                    <select
                      value={s.alignItems ?? 'stretch'}
                      onChange={(e) =>
                        updateStyle({ alignItems: e.target.value as BlockStyle['alignItems'] })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      <option value="stretch">Penuh</option>
                      <option value="flex-start">Awal</option>
                      <option value="center">Tengah</option>
                      <option value="flex-end">Akhir</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                      Perataan Konten
                    </label>
                    <select
                      value={s.justifyContent ?? 'flex-start'}
                      onChange={(e) =>
                        updateStyle({ justifyContent: e.target.value as BlockStyle['justifyContent'] })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                    >
                      <option value="flex-start">Awal</option>
                      <option value="center">Tengah</option>
                      <option value="flex-end">Akhir</option>
                      <option value="space-between">Renggang Merata</option>
                      <option value="space-around">Jarak Seimbang</option>
                    </select>
                  </div>
                </div>
              )}

              <SliderRow
                label="Jarak Antar Elemen"
                value={`${s.gap ?? 0}px`}
                min={0}
                max={48}
                current={s.gap ?? 0}
                onChange={(val) => updateStyle({ gap: val })}
              />
            </>
          )}

          <div className="pt-1.5 border-t border-[#DCE5EF] space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Posisi
                </label>
                <select
                  value={s.positionMode ?? 'static'}
                  onChange={(e) =>
                    updateStyle({ positionMode: e.target.value as BlockStyle['positionMode'] })
                  }
                  className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                >
                  <option value="static">Normal</option>
                  <option value="relative">Relatif</option>
                  <option value="absolute">Absolut</option>
                  <option value="fixed">Tetap</option>
                  <option value="sticky">Menempel</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                  Urutan Lapisan
                </label>
                <input
                  type="number"
                  min={-10}
                  max={100}
                  value={s.zIndex ?? 0}
                  onChange={(e) => updateStyle({ zIndex: Number(e.target.value) || 0 })}
                  className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white"
                />
              </div>
            </div>

            {s.positionMode && s.positionMode !== 'static' && (
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { key: 'posTop', label: 'Atas' },
                    { key: 'posRight', label: 'Kanan' },
                    { key: 'posBottom', label: 'Bawah' },
                    { key: 'posLeft', label: 'Kiri' },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <label className="block text-[11px] text-[#51637D] mb-0.5">{item.label}</label>
                    <input
                      type="number"
                      value={s[item.key] ?? ''}
                      placeholder="-"
                      onChange={(e) =>
                        updateStyle({
                          [item.key]: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      className="w-full px-1.5 py-1 text-[11px] rounded border border-[#DCE5EF] bg-white"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </AccordionSection>
      )}

      {/* 4. TIPOGRAFI TERPADU — Single source of truth in Desain tab (sub-layer isolated for button_text) */}
      {(caps.showTypographyAccordion || isProductCapableBlock(selectedBlock)) &&
        isVisible('desain.sec.typo') &&
        (isDesignSectionAllowed('typo') || isProductCapableBlock(selectedBlock)) && (() => {
        const isButtonTextSub =
          selectedBlock.type === 'button' && selectedSubLayer?.id === 'button_text';
        const btnTextSt = c.buttonTextStyle ?? {};
        const isMenuIcon = selectedBlock.type === 'menu_icon';
        const isCustomTextColor =
          s.useThemeTextColor === false ||
          Boolean(isMenuIcon && c.menuIconTextColor) ||
          (s.useThemeTextColor === undefined &&
            Boolean(s.textColor) &&
            s.textColor.trim().toLowerCase() !== theme.textColor.trim().toLowerCase());
        const resolvedWeightCss: BlockStyle['fontWeightCss'] | '' = isButtonTextSub
          ? btnTextSt.fontWeightCss ?? ''
          : s.fontWeightCss ??
            (c.fontWeight === 'bold'
              ? '700'
              : c.fontWeight === 'semibold'
              ? '600'
              : c.fontWeight === 'normal'
              ? '400'
              : '');
        const resolvedFontFamily = isButtonTextSub ? btnTextSt.fontFamily ?? '' : s.fontFamily ?? '';
        const resolvedFontSize = isButtonTextSub ? btnTextSt.fontSize : s.fontSize;
        const resolvedFontStyle = isButtonTextSub
          ? btnTextSt.fontStyle ?? 'normal'
          : s.fontStyle ?? 'normal';
        const resolvedLineHeight = isButtonTextSub ? btnTextSt.lineHeight : s.lineHeight;
        const resolvedLetterSpacing = isButtonTextSub ? btnTextSt.letterSpacing : s.letterSpacing;
        const resolvedTransform = isButtonTextSub
          ? btnTextSt.textTransform ?? 'none'
          : s.textTransform ?? 'none';
        const resolvedDecoration = isButtonTextSub
          ? btnTextSt.textDecoration ?? 'none'
          : s.textDecoration ?? 'none';

        const handleWeightChange = (nextW: BlockStyle['fontWeightCss'] | undefined) => {
          if (isButtonTextSub) {
            updateSubLayerStyle('button_text', { fontWeightCss: nextW });
            return;
          }
          const legacyWeight: 'normal' | 'semibold' | 'bold' | undefined =
            !nextW
              ? undefined
              : Number(nextW) >= 700
              ? 'bold'
              : Number(nextW) >= 600
              ? 'semibold'
              : 'normal';
          onUpdateBlock(selectedBlock.id, (blk) => ({
            ...blk,
            style: { ...blk.style, fontWeightCss: nextW },
            content:
              blk.type === 'text' || blk.type === 'menu_icon'
                ? { ...blk.content, fontWeight: legacyWeight }
                : blk.content,
          }));
        };

        return (
          <AccordionSection
            id="typo"
            title={
              isButtonTextSub
                ? 'Tipografi Teks Tombol'
                : label('desain.sec.typo', 'Tipografi')
            }
            icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            isOpen={activeOpenSection === 'typo'}
            onToggle={() => toggleSection('typo')}
          >
            <div className="space-y-2.5">
              {/* Alignment (block-level) */}
              {!isButtonTextSub && (
                <SegmentedControl<'left' | 'center' | 'right'>
                  columns={3}
                  value={s.align}
                  onChange={(align) => updateStyle({ align })}
                  options={[
                    { id: 'left', title: 'Rata Kiri', label: <AlignLeft className="w-3.5 h-3.5" /> },
                    { id: 'center', title: 'Tengah', label: <AlignCenter className="w-3.5 h-3.5" /> },
                    { id: 'right', title: 'Rata Kanan', label: <AlignRight className="w-3.5 h-3.5" /> },
                  ]}
                />
              )}

              {/* Jenis Font */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-[#17243D]">
                    {label('desain.field.jenisFont', 'Jenis Font')}
                  </label>
                  {resolvedFontFamily && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isButtonTextSub) {
                          updateSubLayerStyle('button_text', { fontFamily: undefined });
                        } else {
                          updateStyle({
                            fontFamily: undefined,
                            themeOverrideTokens: s.themeOverrideTokens
                              ? { ...s.themeOverrideTokens, fontFamily: false }
                              : undefined,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00C98A] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Ikuti Global</span>
                    </button>
                  )}
                </div>
                <select
                  value={resolvedFontFamily}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { fontFamily: val || undefined });
                    } else if (!val) {
                      updateStyle({
                        fontFamily: undefined,
                        themeOverrideTokens: s.themeOverrideTokens
                          ? { ...s.themeOverrideTokens, fontFamily: false }
                          : undefined,
                      });
                    } else {
                      updateStyleWithToken({ fontFamily: val }, ['fontFamily']);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                >
                  <option value="">Ikuti Font Default Tema</option>
                  {(['Sans', 'Display', 'Serif', 'Script', 'Mono'] as const).map((cat) => (
                    <optgroup key={cat} label={cat}>
                      {FONT_OPTIONS.filter((f) => f.category === cat).map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Ukuran Teks (Font Size) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-[#17243D]">
                    {label('desain.field.ukuranTeks', 'Ukuran Teks (Font Size)')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {resolvedFontSize !== undefined && (
                      <button
                        type="button"
                        onClick={() =>
                          isButtonTextSub
                            ? updateSubLayerStyle('button_text', { fontSize: undefined })
                            : updateStyle({ fontSize: undefined })
                        }
                        className="px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                    <span className="font-mono text-[11px] font-semibold text-[#17243D] bg-[#F0F5FA] px-1.5 py-0.5 rounded tabular-nums">
                      {resolvedFontSize ? `${resolvedFontSize}px` : 'Auto'}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={10}
                  max={42}
                  value={resolvedFontSize ?? 15}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { fontSize: val });
                    } else {
                      updateStyle({ fontSize: val });
                    }
                  }}
                  style={rangeProgressStyle(resolvedFontSize ?? 15, 10, 42)}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Ketebalan Teks + Gaya Huruf (Italic) */}
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    {label('desain.field.ketebalanTeks', 'Ketebalan Huruf')}
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {(['400', '500', '600', '700', '800'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() =>
                          handleWeightChange(resolvedWeightCss === w ? undefined : w)
                        }
                        className={`py-1 rounded border text-[11px] font-semibold cursor-pointer tabular-nums ${
                          resolvedWeightCss === w
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                    Gaya
                  </label>
                  <SegmentedControl<'normal' | 'italic'>
                    columns={2}
                    value={resolvedFontStyle}
                    onChange={(nextStyle) => {
                      if (isButtonTextSub) {
                        updateSubLayerStyle('button_text', { fontStyle: nextStyle });
                      } else {
                        updateStyle({ fontStyle: nextStyle });
                      }
                    }}
                    options={[
                      { id: 'normal', title: 'Normal', label: <Type className="w-3.5 h-3.5" /> },
                      { id: 'italic', title: 'Miring (Italic)', label: <Italic className="w-3.5 h-3.5" /> },
                    ]}
                  />
                </div>
              </div>

              {/* Tinggi Baris (Line Height) */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-[#17243D]">
                    {label('desain.field.tinggiBaris', 'Tinggi Baris (Line Height)')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {resolvedLineHeight !== undefined && (
                      <button
                        type="button"
                        onClick={() =>
                          isButtonTextSub
                            ? updateSubLayerStyle('button_text', { lineHeight: undefined })
                            : updateStyle({ lineHeight: undefined })
                        }
                        className="px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                    <span className="font-mono text-[11px] font-semibold text-[#17243D] bg-[#F0F5FA] px-1.5 py-0.5 rounded tabular-nums">
                      {resolvedLineHeight ? resolvedLineHeight.toFixed(1) : 'Auto'}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.4}
                  step={0.1}
                  value={resolvedLineHeight ?? 1.5}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { lineHeight: val });
                    } else {
                      updateStyle({ lineHeight: val });
                    }
                  }}
                  style={rangeProgressStyle(resolvedLineHeight ?? 1.5, 1.0, 2.4)}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Jarak Antar Huruf */}
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-[#17243D]">Jarak Antar Huruf</span>
                  <div className="flex items-center gap-1.5">
                    {resolvedLetterSpacing !== undefined && resolvedLetterSpacing !== 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          isButtonTextSub
                            ? updateSubLayerStyle('button_text', { letterSpacing: undefined })
                            : updateStyle({ letterSpacing: undefined })
                        }
                        className="px-1.5 py-0.5 rounded border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        0px
                      </button>
                    )}
                    <span className="font-mono text-[11px] font-semibold text-[#17243D] bg-[#F0F5FA] px-1.5 py-0.5 rounded tabular-nums">
                      {resolvedLetterSpacing ? `${resolvedLetterSpacing.toFixed(1)}px` : '0px'}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={6}
                  step={0.5}
                  value={resolvedLetterSpacing ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { letterSpacing: val });
                    } else {
                      updateStyle({ letterSpacing: val });
                    }
                  }}
                  style={rangeProgressStyle(resolvedLetterSpacing ?? 0, -1, 6)}
                  className="w-full cursor-pointer"
                />
              </div>

              {!isButtonTextSub && (
                <>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-medium text-[#17243D]">Jarak Antar Teks / Paragraf</span>
                      <span className="font-mono text-[11px] font-semibold text-[#17243D] bg-[#F0F5FA] px-1.5 py-0.5 rounded tabular-nums">
                        {s.paragraphGap !== undefined ? `${s.paragraphGap}px` : 'Auto'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={s.paragraphGap ?? 6}
                      onChange={(e) => updateStyle({ paragraphGap: Number(e.target.value) })}
                      style={rangeProgressStyle(s.paragraphGap ?? 6, 0, 24)}
                      className="w-full cursor-pointer"
                    />
                  </div>

                  {/* Batas Baris */}
                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Batas Baris
                    </label>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          { val: 0, label: 'Auto' },
                          { val: 1, label: '1' },
                          { val: 2, label: '2' },
                          { val: 3, label: '3' },
                          { val: 4, label: '4' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          title={opt.val === 0 ? 'Otomatis' : `${opt.val} Baris`}
                          onClick={() => updateStyle({ maxLines: opt.val })}
                          className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                            (s.maxLines ?? 0) === opt.val
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#17243D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Transformasi & Dekorasi */}
              <div className="space-y-1.5">
                <SegmentedControl<'none' | 'uppercase' | 'lowercase' | 'capitalize'>
                  columns={4}
                  value={resolvedTransform}
                  onChange={(val) => {
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { textTransform: val });
                    } else {
                      updateStyle({ textTransform: val });
                    }
                  }}
                  options={[
                    { id: 'none', title: 'Normal', label: 'Aa' },
                    { id: 'uppercase', title: 'HURUF BESAR', label: 'AA' },
                    { id: 'lowercase', title: 'huruf kecil', label: 'aa' },
                    { id: 'capitalize', title: 'Kapital Awal', label: 'Ab' },
                  ]}
                />
                <SegmentedControl<'none' | 'underline' | 'line-through'>
                  columns={3}
                  value={resolvedDecoration}
                  onChange={(val) => {
                    if (isButtonTextSub) {
                      updateSubLayerStyle('button_text', { textDecoration: val });
                    } else {
                      updateStyle({ textDecoration: val });
                    }
                  }}
                  options={[
                    { id: 'none', title: 'Normal', label: <Minus className="w-3.5 h-3.5" /> },
                    { id: 'underline', title: 'Garis Bawah', label: <Underline className="w-3.5 h-3.5" /> },
                    { id: 'line-through', title: 'Coret Tengah', label: <Strikethrough className="w-3.5 h-3.5" /> },
                  ]}
                />
              </div>

              {/* Warna Teks */}
              {!isButtonTextSub && (
                <div className="p-2 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#17243D]">
                      {label('desain.field.warnaTeks', 'Warna')}
                    </span>
                    <div className="inline-flex rounded-md bg-white border border-[#DCE5EF] p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBlock(selectedBlock.id, (blk) => ({
                            ...blk,
                            style: {
                              ...blk.style,
                              useThemeTextColor: true,
                              textColor: theme.textColor,
                              themeOverrideTokens: blk.style.themeOverrideTokens
                                ? { ...blk.style.themeOverrideTokens, textColor: false }
                                : undefined,
                            },
                            content: isMenuIcon
                              ? { ...blk.content, menuIconTextColor: undefined }
                              : blk.content,
                          }));
                        }}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                          !isCustomTextColor
                            ? 'bg-[#17243D] text-white'
                            : 'text-[#8FA4BF] hover:text-[#17243D]'
                        }`}
                      >
                        Tema
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const chosen = s.textColor || c.menuIconTextColor || theme.textColor;
                          onUpdateBlock(selectedBlock.id, (blk) =>
                            withLocalThemeTokenPatch(
                              blk,
                              { useThemeTextColor: false, textColor: chosen },
                              isMenuIcon ? { menuIconTextColor: chosen } : undefined,
                              ['textColor']
                            )
                          );
                        }}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                          isCustomTextColor
                            ? 'bg-[#17243D] text-white'
                            : 'text-[#8FA4BF] hover:text-[#17243D]'
                        }`}
                      >
                        Kustom
                      </button>
                    </div>
                  </div>
                  <ColorLibraryPicker
                    compact
                    value={
                      isCustomTextColor
                        ? s.textColor || c.menuIconTextColor || theme.textColor
                        : theme.textColor
                    }
                    fallback={theme.textColor}
                    recommendedColors={['#FFFFFF', '#0F172A', theme.textColor, theme.accentColor]}
                    onChange={(col) => {
                      onUpdateBlock(selectedBlock.id, (blk) =>
                        withLocalThemeTokenPatch(
                          blk,
                          { useThemeTextColor: false, textColor: col },
                          isMenuIcon ? { menuIconTextColor: col } : undefined,
                          ['textColor']
                        )
                      );
                    }}
                  />
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {[
                        { color: '#FFFFFF', title: 'Putih' },
                        { color: '#0F172A', title: 'Gelap' },
                        { color: theme.textColor, title: 'Warna Template' },
                        { color: theme.accentColor, title: 'Aksen Tema' },
                      ].map((sw, idx) => {
                        const activeColor = isCustomTextColor ? s.textColor : theme.textColor;
                        return (
                          <button
                            key={`${sw.color}_${idx}`}
                            type="button"
                            title={sw.title}
                            onClick={() =>
                              onUpdateBlock(selectedBlock.id, (blk) =>
                                withLocalThemeTokenPatch(
                                  blk,
                                  { useThemeTextColor: false, textColor: sw.color },
                                  isMenuIcon ? { menuIconTextColor: sw.color } : undefined,
                                  ['textColor']
                                )
                              )
                            }
                            style={{ backgroundColor: sw.color }}
                            className={`w-5 h-5 rounded-full border border-[#DCE5EF] cursor-pointer ${
                              activeColor.toLowerCase() === sw.color.toLowerCase() && isCustomTextColor
                                ? 'ring-2 ring-[#00C98A] ring-offset-1'
                                : ''
                            }`}
                          />
                        );
                      })}
                  </div>
                </div>
              )}
              {/* Bagian Khusus Kartu: Ukuran Teks Judul & Paragraf Kartu (terpisah rapi dari Tipografi Umum) */}
              {selectedBlock.type === 'showcase_card' &&
                (!selectedSubLayer || selectedSubLayer.id === 'card_body') && (() => {
                const isPopout = c.cardVariant === 'popout_product';
                const hasCustomCardTypo = Boolean(
                  c.cardTitleSize ||
                    c.cardTitleStyle ||
                    c.cardPriceSize ||
                    c.cardPriceStyle ||
                    c.cardSubtitleSize ||
                    c.cardSubtitleStyle ||
                    c.cardTitleLines ||
                    c.cardSubtitleLines ||
                    c.cardTextGap !== undefined ||
                    c.cardLetterSpacing
                );
                return (
                  <div className="pt-2.5 mt-1 border-t border-[#DCE5EF] space-y-2">
                    <div className="p-2.5 rounded-xl bg-[#F0F5FA] border border-[#DCE5EF] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span data-guide-title="true" className="text-[11px] font-bold text-[#17243D]">
                          Teks Kartu
                        </span>
                        {hasCustomCardTypo && (
                          <button
                            type="button"
                            title="Reset teks kartu"
                            onClick={() =>
                              updateContent({
                                cardTitleSize: undefined,
                                cardTitleStyle: undefined,
                                cardPriceSize: undefined,
                                cardPriceStyle: undefined,
                                cardSubtitleSize: undefined,
                                cardSubtitleStyle: undefined,
                                cardTitleLines: undefined,
                                cardSubtitleLines: undefined,
                                cardTextGap: undefined,
                                cardLetterSpacing: undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[11px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>

                      {isPopout ? (
                        (
                          [
                            {
                              label: 'Judul',
                              preview: c.cardTitle?.trim() || 'Nama Produk',
                              sizeVal: c.cardTitleSize,
                              defaultSize: 16,
                              min: 10,
                              max: 32,
                              styleVal: c.cardTitleStyle ?? 'bold',
                              onSize: (val: number) => updateContent({ cardTitleSize: val }),
                              onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                                updateContent({ cardTitleStyle: st }),
                            },
                            {
                              label: 'Harga',
                              preview: c.cardPrice?.trim() || 'Rp 150.000',
                              sizeVal: c.cardPriceSize,
                              defaultSize: 12,
                              min: 9,
                              max: 28,
                              styleVal: c.cardPriceStyle ?? 'bold',
                              onSize: (val: number) => updateContent({ cardPriceSize: val }),
                              onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                                updateContent({ cardPriceStyle: st }),
                            },
                            {
                              label: 'Keterangan',
                              preview: c.cardSubtitle?.trim() || 'Keterangan singkat produk',
                              sizeVal: c.cardSubtitleSize,
                              defaultSize: 11,
                              min: 9,
                              max: 24,
                              styleVal: c.cardSubtitleStyle ?? 'normal',
                              onSize: (val: number) => updateContent({ cardSubtitleSize: val }),
                              onStyle: (st: 'normal' | 'bold' | 'italic' | 'bold_italic') =>
                                updateContent({ cardSubtitleStyle: st }),
                            },
                          ] as const
                        ).map((row) => (
                          <div
                            key={row.label}
                            className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#17243D]">
                                {row.label}
                              </span>
                              <span data-guide-desc="true" className="text-[11px] text-[#64748B] truncate max-w-[130px]">
                                {row.preview}
                              </span>
                            </div>
                            <SliderRow
                              label="Ukuran"
                              value={row.sizeVal ? `${row.sizeVal}px` : `${row.defaultSize}px`}
                              min={row.min}
                              max={row.max}
                              step={1}
                              current={row.sizeVal ?? row.defaultSize}
                              onChange={row.onSize}
                            />
                            <div className="grid grid-cols-4 gap-1">
                              {(
                                [
                                  { id: 'normal', title: 'Normal', label: 'T', cls: 'font-normal' },
                                  { id: 'bold', title: 'Tebal', label: 'B', cls: 'font-bold' },
                                  { id: 'italic', title: 'Miring', label: 'I', cls: 'italic font-normal' },
                                  { id: 'bold_italic', title: 'Tebal Miring', label: 'BI', cls: 'italic font-bold' },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  title={opt.title}
                                  aria-label={opt.title}
                                  onClick={() => row.onStyle(opt.id)}
                                  className={`py-1 px-1 rounded border text-[11px] transition-colors cursor-pointer ${opt.cls} ${
                                    row.styleVal === opt.id
                                      ? 'bg-[#17243D] text-white border-[#17243D]'
                                      : 'bg-[#F8FAFC] text-[#17243D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <SliderRow
                            label="Ukuran Judul"
                            value={c.cardTitleSize ? `${c.cardTitleSize}px` : 'Otomatis'}
                            min={9}
                            max={30}
                            current={c.cardTitleSize ?? 13}
                            onChange={(val) => updateContent({ cardTitleSize: val })}
                          />
                          <SliderRow
                            label="Ukuran Keterangan"
                            value={c.cardSubtitleSize ? `${c.cardSubtitleSize}px` : 'Otomatis'}
                            min={9}
                            max={22}
                            current={c.cardSubtitleSize ?? 11}
                            onChange={(val) => updateContent({ cardSubtitleSize: val })}
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                            Maksimal Baris Judul
                          </label>
                          <div className="grid grid-cols-4 gap-0.5">
                            {(
                              [
                                { v: 0, l: 'Auto' },
                                { v: 1, l: '1' },
                                { v: 2, l: '2' },
                                { v: 3, l: '3' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.v}
                                type="button"
                                onClick={() => updateContent({ cardTitleLines: opt.v })}
                                className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                                  (c.cardTitleLines ?? 0) === opt.v
                                    ? 'bg-[#17243D] text-white border-[#17243D]'
                                    : 'bg-white text-[#17243D] border-[#DCE5EF]'
                                }`}
                              >
                                {opt.l}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                            Maksimal Baris Paragraf
                          </label>
                          <div className="grid grid-cols-4 gap-0.5">
                            {(
                              [
                                { v: 0, l: 'Auto' },
                                { v: 1, l: '1' },
                                { v: 2, l: '2' },
                                { v: 3, l: '3' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.v}
                                type="button"
                                onClick={() => updateContent({ cardSubtitleLines: opt.v })}
                                className={`py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                                  (c.cardSubtitleLines ?? 0) === opt.v
                                    ? 'bg-[#17243D] text-white border-[#17243D]'
                                    : 'bg-white text-[#17243D] border-[#DCE5EF]'
                                }`}
                              >
                                {opt.l}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <SliderRow
                          label="Jarak Antar Teks"
                          value={`${c.cardTextGap ?? 4}px`}
                          min={0}
                          max={20}
                          current={c.cardTextGap ?? 4}
                          onChange={(val) => updateContent({ cardTextGap: val })}
                        />
                        <SliderRow
                          label="Jarak Huruf"
                          value={`${(c.cardLetterSpacing ?? 0).toFixed(1)}px`}
                          min={-1}
                          max={5}
                          step={0.5}
                          current={c.cardLetterSpacing ?? 0}
                          onChange={(val) => updateContent({ cardLetterSpacing: val })}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Tipografi Per-Elemen Produk (berlaku universal di semua Blok Produk & Alat) */}
              {!isButtonTextSub && isProductCapableBlock(selectedBlock) && (() => {
                const pe = c.productElements ?? {};
                const typoMap = pe.typography ?? {};
                const connectTypo = pe.connectBlockTypography !== false;
                const hasCustomElemTypo = Object.values(typoMap).some(
                  (ov) =>
                    ov &&
                    (ov.fontFamily ||
                      ov.fontSize !== undefined ||
                      ov.fontWeightCss ||
                      ov.fontStyle ||
                      ov.color ||
                      ov.textTransform)
                );
                const updateElemTypo = (
                  elKey: ProductElementTypoKey,
                  patch: Partial<ProductElementTypoOverride>
                ) => {
                  const prevSlot = typoMap[elKey] ?? {};
                  const nextSlot: ProductElementTypoOverride = { ...prevSlot, ...patch };
                  updateContent({
                    productElements: {
                      ...pe,
                      typography: {
                        ...typoMap,
                        [elKey]: nextSlot,
                      },
                    },
                  });
                };
                return (
                  <div className="pt-2.5 mt-1 border-t border-[#DCE5EF] space-y-2">
                    <div className="p-2.5 rounded-xl bg-[#F0F9F6] border border-[#CBEFE2] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-[#17243D] block">
                            Tipografi Elemen Produk
                          </span>
                          <span className="text-[9.5px] text-[#4B635B] block leading-tight">
                            {connectTypo
                              ? 'Otomatis ikuti Tipografi blok + kustom per elemen'
                              : 'Mode mandiri (hanya kustom per elemen)'}
                          </span>
                        </div>
                        {hasCustomElemTypo && (
                          <button
                            type="button"
                            title="Reset tipografi elemen produk"
                            onClick={() =>
                              updateContent({
                                productElements: {
                                  ...pe,
                                  typography: undefined,
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[10px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer shrink-0"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Reset</span>
                          </button>
                        )}
                      </div>

                      <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-[#DCE5EF] cursor-pointer">
                        <span className="text-[10.5px] font-semibold text-[#17243D]">
                          Sinkron dengan Tipografi Blok di atas
                        </span>
                        <input
                          type="checkbox"
                          checked={connectTypo}
                          onChange={(e) =>
                            updateContent({
                              productElements: {
                                ...pe,
                                connectBlockTypography: e.target.checked,
                              },
                            })
                          }
                          className="w-3.5 h-3.5 accent-[#00A873] cursor-pointer"
                        />
                      </label>

                      <div className="space-y-1.5">
                        {PRODUCT_TYPO_ELEMENT_OPTIONS.map((opt) => {
                          const ov = typoMap[opt.key] ?? {};
                          const isBold = Number(ov.fontWeightCss || 0) >= 700;
                          const isItalic = ov.fontStyle === 'italic';
                          return (
                            <div
                              key={opt.key}
                              className="p-2 rounded-lg bg-white border border-[#DCE5EF] space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10.5px] font-bold text-[#17243D]">
                                  {opt.label}
                                </span>
                                <div className="flex items-center gap-1">
                                  <input
                                    type="color"
                                    title={`Warna ${opt.label}`}
                                    value={
                                      ov.color && /^#[0-9a-fA-F]{6}$/.test(ov.color)
                                        ? ov.color
                                        : '#17243D'
                                    }
                                    onChange={(e) =>
                                      updateElemTypo(opt.key, { color: e.target.value })
                                    }
                                    className="w-5 h-5 rounded border border-[#DCE5EF] p-0 cursor-pointer bg-white"
                                  />
                                  <button
                                    type="button"
                                    title="Tebal"
                                    onClick={() =>
                                      updateElemTypo(opt.key, {
                                        fontWeightCss: isBold ? '400' : '700',
                                      })
                                    }
                                    className={`w-6 h-5 rounded border text-[10px] font-bold cursor-pointer ${
                                      isBold
                                        ? 'bg-[#17243D] text-white border-[#17243D]'
                                        : 'bg-[#F8FAFC] text-[#17243D] border-[#DCE5EF]'
                                    }`}
                                  >
                                    B
                                  </button>
                                  <button
                                    type="button"
                                    title="Miring"
                                    onClick={() =>
                                      updateElemTypo(opt.key, {
                                        fontStyle: isItalic ? 'normal' : 'italic',
                                      })
                                    }
                                    className={`w-6 h-5 rounded border text-[10px] italic cursor-pointer ${
                                      isItalic
                                        ? 'bg-[#17243D] text-white border-[#17243D]'
                                        : 'bg-[#F8FAFC] text-[#17243D] border-[#DCE5EF]'
                                    }`}
                                  >
                                    I
                                  </button>
                                </div>
                              </div>
                              <SliderRow
                                label="Ukuran"
                                value={ov.fontSize ? `${ov.fontSize}px` : 'Auto'}
                                min={opt.minSize}
                                max={opt.maxSize}
                                step={1}
                                current={ov.fontSize ?? opt.defaultSize}
                                onChange={(val) => updateElemTypo(opt.key, { fontSize: val })}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </AccordionSection>
        );
      })()}

      {selectedSubLayer && onClearSubLayer && (
        <button
          type="button"
          onClick={onClearSubLayer}
          className="w-full py-2 px-3 rounded-lg border border-dashed border-[#00C98A]/60 bg-white text-[11px] font-semibold text-[#008F63] hover:bg-[#ECFDF6] transition-colors cursor-pointer"
        >
          Tampilkan Semua Pengaturan Desain Komponen Induk
        </button>
      )}
    </div>
  );
}
