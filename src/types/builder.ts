export type BlockType =
  | 'row'
  | 'container'
  | 'toggle_container'
  | 'text'
  | 'image'
  | 'button'
  | 'form'
  | 'divider'
  | 'youtube'
  | 'facebook_video'
  | 'tiktok_video'
  | 'instagram_video'
  | 'catalog'
  | 'social'
  | 'social_follower'
  | 'carousel'
  | 'social_feed'
  | 'maps_place'
  | 'bottom_sheet'
  | 'training_catalog'
  | 'hero_profile'
  | 'fnb_catalog'
  | 'fnb_hero_slider'
  | 'culinary_spin_slider'
  | 'floating_product_studio'
  | 'interactive_box_showcase'
  | 'product_box_reveal'
  | 'mix_rasa'
  | 'slide_mix_rasa'
  | 'orbit_menu_showcase'
  | 'category_tabs'
  | 'menu_icon'
  | 'cart_button'
  | 'consult_button'
  | 'showcase_card'
  | 'back_button';

export interface ConsultQuestionItem {
  id: string;
  text: string;
  tag?: string;
}

export interface ConsultFormField {
  id: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'tel' | 'textarea';
  required?: boolean;
}

export interface InteractiveBoxItem {
  id: string;
  title: string;
  category?: string;
  price: string;
  rating?: string;
  image?: string;
  imageZoom?: number;
  lidLogoImage?: string;
  lidLogoSize?: number;
  lidLogoPadding?: number;
  lidLogoFit?: 'contain' | 'cover';
  boxColorOverride?: string;
  variants?: string;
  description?: string;
  extraText?: string;
  comparePrice?: string;
  promoBadge?: string;
  stockText?: string;
  shippingText?: string;
  reviewCountText?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface ProductBoxRevealItem {
  id: string;
  title: string;
  category?: string;
  price: string;
  comparePrice?: string;
  promoBadge?: string;
  description?: string;
  extraText?: string;
  image?: string;
  imageZoom?: number;
  lidLogoImage?: string;
  lidLogoSize?: number;
  lidLogoPadding?: number;
  lidLogoFit?: 'contain' | 'cover';
  boxShapeOverride?: 'square' | 'rounded' | 'circle';
  boxColorOverride?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface MixRasaFlavorItem {
  id: string;
  name: string;
  category?: string;
  subtitle?: string;
  description?: string;
  extraText?: string;
  price: string;
  comparePrice?: string;
  promoBadge?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  image?: string;
  imageScale?: number;
  accentColor?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface OrbitMenuItem {
  id: string;
  title: string;
  category?: string;
  price: string;
  comparePrice?: string;
  description?: string;
  extraText?: string;
  badge?: string;
  promoBadge?: string;
  image?: string;
  imageZoom?: number;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  accentColor?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export type ShowcaseCardVariant =
  | 'quote_banner'
  | 'news_banner'
  | 'event_poster'
  | 'badge_tile'
  | 'store_card'
  | 'popout_product'
  | 'activity_post'
  | 'membership_ticket';

export interface ShowcaseFeeItem {
  id: string;
  label: string;
  value: string;
}

export type PrebuiltSectionCategory =
  | 'animasi_card'
  | 'kartu_info'
  | 'katalog_store'
  | 'event_kegiatan'
  | 'tarif_paket'
  | 'hero_profil'
  | 'menu_layout'
  | 'kontak_medsos';

export type ContainerLayoutMode =
  | 'normal'
  | 'slider_horizontal'
  | 'slider_vertical'
  | 'card_stack_3d'
  | 'widget_3d_slider'
  | 'widget_3d_single';

export type CardStackDirection = 'top' | 'bottom';
export type CardStackSwipeMode = 'both' | 'down_only' | 'up_only';
export type CardAnimTriggerMode = 'auto_interactive' | 'auto_only' | 'interactive_only';
export type CardAnimIntensity = 'subtle' | 'medium' | 'strong';
export type CardAnimSpeed = 'slow' | 'normal' | 'fast';
export type CardAnimHeightMode = 'auto' | 'manual' | 'fit_screen';
export type CardAnimAlignY = 'top' | 'center' | 'stretch';

export type MenuIconShape = 'circle' | 'rounded' | 'square' | 'pill';
export type BlockShapePreset = 'circle' | 'rounded' | 'square' | 'pill';
export type MenuIconAction = 'sheet' | 'card' | 'page' | 'url' | 'back';
export type MenuIconSheetPosition = 'bottom' | 'right' | 'left' | 'top';
export type UniversalActionType =
  | 'none'
  | 'order_type'
  | 'url'
  | 'whatsapp'
  | 'page'
  | 'sheet'
  | 'card'
  | 'cart'
  | 'back';

export type HeroProfileVariant = 'compact' | 'banner' | 'brand_bar';
export type HeroBarRole = 'primary' | 'secondary';
export type HeroBrandDisplay = 'logo_text' | 'image_only' | 'text_only';
export type HeroBarRightAction =
  | 'auto'
  | 'profile'
  | 'cart'
  | 'wa'
  | 'consult'
  | 'both'
  | 'none';
export type BottomNavbarLayoutStyle = 'bar' | 'icon_tiles' | 'curved_notch';
export type BottomNavbarNotchAnimStyle = 'smooth' | 'elastic' | 'snappy';
export type FloatingCartPosition =
  | 'bottom-floating'
  | 'bottom-docked'
  | 'top-floating'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right';
export type CategoryScrollMode = 'vertical' | 'horizontal' | 'wrap';

export type FnbImageShape = 'rounded' | 'square' | 'circle' | 'squircle' | 'pill';

export interface FnbMenuItem {
  id: string;
  title: string;
  description: string;
  extraText?: string;
  category: string;
  badge?: string;
  promoBadge?: string;
  price: string;
  comparePrice?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  image?: string;
  monogram?: string;
  monogramBg?: string;
  monogramColor?: string;
  /** Sembunyikan item menu ini secara independen dari tampilan katalog */
  hidden?: boolean;
  /** Bentuk wadah/shape foto produk per-item */
  imageShape?: FnbImageShape;
  /** Radius sudut kustom (px) saat shape = rounded */
  imageRadius?: number;
  /** Ukuran frame/shape foto produk per-item dalam px (44 - 160) */
  imageSize?: number;
  /** Besar gambar di dalam shape (zoom/scale %, 40 - 260) */
  imageZoom?: number;
  /** Mode isi gambar dalam shape: cover (penuh) atau contain (utuh) */
  imageFit?: 'cover' | 'contain';
  /** Jarak dalam (padding) foto di dalam shape (0 - 24 px) */
  imagePadding?: number;
  /** Fokus horizontal foto dalam shape (0 - 100%, default 50) */
  imagePositionX?: number;
  /** Fokus vertikal foto dalam shape (0 - 100%, default 50) */
  imagePositionY?: number;
  /** Warna latar belakang di dalam shape foto */
  imageBgColor?: string;
  /** Warna bingkai / border shape foto */
  imageBorderColor?: string;
  /** Ketebalan border shape foto (0 - 4 px) */
  imageBorderWidth?: number;
  /** Override warna latar kartu item */
  cardBgColor?: string;
  /** Override warna aksen harga & tombol item */
  accentColor?: string;
  /** Override warna latar badge item */
  badgeBgColor?: string;
  /** Override warna teks badge item */
  badgeTextColor?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface FnbHeroSlideItem {
  id: string;
  title: string;
  category?: string;
  price: string;
  comparePrice?: string;
  subtitle?: string;
  description?: string;
  extraText?: string;
  badge?: string;
  promoBadge?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  image: string;
  imageZoom?: number;
  gradientFrom: string;
  gradientTo: string;
  titleColor?: string;
  variants?: string;
  url?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export type CategoryVisualVariant = 'pill' | 'vertical_icon_card' | 'horizontal_icon_chip';

export type CategoryLineIconKey =
  | 'flame'
  | 'burger'
  | 'pizza'
  | 'fries'
  | 'drink'
  | 'coffee'
  | 'ice_cream'
  | 'donut'
  | 'hotdog'
  | 'chicken'
  | 'utensils'
  | 'star'
  | 'bag'
  | 'tag';

export interface CategoryJumpItem {
  id: string;
  label: string;
  targetTitle?: string;
  isShowAll?: boolean;
  targetIds?: string[];
  iconKey?: CategoryLineIconKey;
  emoji?: string;
  image?: string;
}

export type CarouselAspectRatio =
  | '1/1'
  | '4/5'
  | '3/4'
  | '4/3'
  | '3/2'
  | '16/9'
  | '9/16'
  | '21/9'
  | 'custom';

export type SlideDotsPosition = 'below' | 'overlay';

export type SlideIndicatorModel =
  | 'pill'
  | 'dots'
  | 'dash'
  | 'ring'
  | 'number'
  | 'bar';

export type SlideIndicatorSize = 'sm' | 'md' | 'lg';

export interface SlideIndicatorConfig {
  /** Model tampilan indikator slide */
  model?: SlideIndicatorModel;
  /** Opasitas keseluruhan indikator 10..100% (default 100) */
  opacity?: number;
  /** Tampilkan kapsul/latar belakang di balik indikator */
  showBackdrop?: boolean;
  /** Warna latar belakang kapsul (hex, default #0F172A) */
  backdropColor?: string;
  /** Opasitas latar belakang kapsul 0..100% (default 45 saat overlay) */
  backdropOpacity?: number;
  /** Blur kaca latar belakang 0..16px (default 4) */
  backdropBlur?: number;
  /** Warna indikator aktif (kosong = ikut aksen tema) */
  activeColor?: string;
  /** Warna indikator tidak aktif (kosong = otomatis kontras) */
  inactiveColor?: string;
  /** Ukuran indikator */
  size?: SlideIndicatorSize;
  /** Jarak antar titik (px, 3..14) */
  gap?: number;
}

export interface CarouselItem {
  id: string;
  image: string;
  title: string;
  caption: string;
  url?: string;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface SocialPostItem {
  id: string;
  mediaType: 'image' | 'video';
  imageUrl: string;
  videoUrl?: string;
  caption: string;
  likes?: string;
  comments?: string;
  url?: string;
}

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'threads'
  | 'twitter'
  | 'telegram'
  | 'linkedin'
  | 'pinterest'
  | 'discord'
  | 'twitch'
  | 'spotify'
  | 'snapchat'
  | 'line';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  url: string;
  visible: boolean;
}

export interface SocialFollowerAccount {
  id: string;
  platform: SocialPlatform;
  avatar?: string;
  accountName: string;
  handle: string;
  accountUrl?: string;
  verified?: boolean;
  postsCount?: string;
  postsLabel?: string;
  followers?: string;
  followersLabel?: string;
  following?: string;
  followingLabel?: string;
  bio?: string;
  followLabel?: string;
  /** Opsi tombol dropdown untuk menampilkan / embed postingan foto atau video */
  showPostsDropdown?: boolean;
  postsDropdownLabel?: string;
  postsDefaultOpen?: boolean;
  postsRatio?: CarouselAspectRatio;
  posts?: SocialPostItem[];
}

export type TextAlign = 'left' | 'center' | 'right';
export type ShadowPreset = 'none' | 'sm' | 'md' | 'lg';
export type BlockLayoutMode = 'default' | 'grid' | 'large-image' | 'compact';
export type ButtonIconStyle = 'outline' | 'fill';
export type ButtonIconId =
  | 'none'
  | 'home'
  | 'compass'
  | 'search'
  | 'grid'
  | 'menu'
  | 'layers'
  | 'bookmark'
  | 'flame'
  | 'zap'
  | 'rocket'
  | 'crown'
  | 'message-circle'
  | 'message-square'
  | 'whatsapp'
  | 'phone'
  | 'mail'
  | 'send'
  | 'megaphone'
  | 'headphones'
  | 'map-pin'
  | 'navigation'
  | 'shopping-bag'
  | 'shopping-cart'
  | 'store'
  | 'tag'
  | 'ticket'
  | 'percent'
  | 'gift'
  | 'credit-card'
  | 'wallet'
  | 'truck'
  | 'package'
  | 'briefcase'
  | 'coffee'
  | 'utensils'
  | 'cake'
  | 'image'
  | 'camera'
  | 'play'
  | 'video'
  | 'music'
  | 'palette'
  | 'wand'
  | 'file-text'
  | 'book-open'
  | 'newspaper'
  | 'qr-code'
  | 'graduation-cap'
  | 'award'
  | 'trophy'
  | 'calendar'
  | 'clock'
  | 'users'
  | 'user'
  | 'user-circle'
  | 'star'
  | 'heart'
  | 'thumbs-up'
  | 'sparkles'
  | 'shield-check'
  | 'badge-check'
  | 'check-circle'
  | 'plus-circle'
  | 'bell'
  | 'info'
  | 'help-circle'
  | 'eye'
  | 'settings'
  | 'sliders'
  | 'lock'
  | 'key'
  | 'wifi'
  | 'sun'
  | 'moon'
  | 'globe'
  | 'share-2'
  | 'download'
  | 'external-link'
  | 'arrow-left'
  | 'chevron-left';

export type CatalogProductType = 'physical' | 'digital' | 'service';
export type CatalogCartButtonSize = 'sm' | 'md' | 'lg';
export type BottomSheetTriggerStyle = 'icon' | 'pill' | 'button';

export type CustomFieldInputType =
  | 'text'
  | 'textarea'
  | 'name'
  | 'tel'
  | 'phone'
  | 'email'
  | 'number'
  | 'date'
  | 'time'
  | 'select'
  | 'radio'
  | 'checkbox_group'
  | 'file'
  | 'address'
  | 'section';

export type FormRequiredRule =
  | 'optional'
  | 'required_fill'
  | 'required_one'
  | 'required_multi'
  | 'required_consent_specific'
  | 'required_consent_all'
  | 'required_min_choices';

export interface CatalogCustomerField {
  id: string;
  label: string;
  placeholder: string;
  type: CustomFieldInputType;
  required?: boolean;
  requiredRule?: FormRequiredRule;
  minChoices?: number;
  defaultValue?: string;
  helpText?: string;
  errorMessage?: string;
  minValue?: number;
  maxValue?: number;
  minLength?: number;
  maxLength?: number;
  phoneFormat?: 'general' | 'whatsapp';
  pattern?: string;
  options?: string[];
  requiredOptionIndexes?: number[];
  conditionalFieldId?: string;
  conditionalValue?: string;
  description?: string;
}

export type WhatsappTemplateType =
  | 'pesanan_baru'
  | 'checkout_keranjang'
  | 'pendaftaran'
  | 'booking'
  | 'konsultasi'
  | 'templat_khusus';

export interface WhatsappTemplate {
  id: string;
  name: string;
  type: WhatsappTemplateType;
  purpose?: 'belanja' | 'konsultasi';
  businessCategory?: BusinessCategoryId;
  body: string;
  isDefault?: boolean;
  updatedAt: number;
}

export interface WhatsappLinkItem {
  id: string;
  name: string;
  functionType: WhatsappTemplateType;
  purpose?: 'belanja' | 'konsultasi';
  phone: string;
  templateId?: string;
  customMessage?: string;
  active: boolean;
  updatedAt: number;
}

export interface WhatsappCenterConfig {
  mainPhone: string;
  businessName: string;
  businessInfo?: string;
  defaultTemplateByType: Partial<Record<WhatsappTemplateType, string>>;
  templates: WhatsappTemplate[];
  links: WhatsappLinkItem[];
  updatedAt: number;
}

export interface FormSubmissionRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  slug: string;
  componentId: string;
  formTitle: string;
  formCategory?: string;
  values: Record<string, string | string[] | boolean>;
  sourceChannel?: AdChannel;
  isTest?: boolean;
  createdAt: number;
}

export interface TrainingMediaItem {
  id: string;
  type: 'image' | 'post';
  imageUrl: string;
  caption: string;
  linkUrl?: string;
  linkLabel?: string;
}

export interface TrainingProgramItem {
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  description: string;
  extraText?: string;
  category?: string;
  originalPrice?: string;
  comparePrice?: string;
  price: string;
  promoBadge?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  discountLabel?: string;
  cashbackLabel?: string;
  imageZoom?: number;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

export interface TrainingCustomBox {
  id: string;
  title: string;
  contentHtml: string;
  defaultFontWeight?: 'normal' | 'bold';
  defaultFontStyle?: 'normal' | 'italic';
  textColor?: string;
  lineHeight?: number;
  paragraphGap?: number;
  showBorder?: boolean;
}

export type ShippingMethodId = string;

export interface ShippingNoteGroup {
  id: string;
  title: string;
  items: string[];
}

export type CourierServiceId =
  | 'kurir_toko'
  | 'kurir_toko_express'
  | 'kurir_armada_toko'
  | 'kurir_armada_toko_express'
  | 'reguler'
  | 'maxim'
  | 'grab'
  | 'gosend';
export type CourierBillingMode = 'seller_billed' | 'seller_cod' | 'buyer_self';
export type CourierBillingPolicy = CourierBillingMode | 'buyer_choice';
export type CourierFeeLabelMode = 'auto' | 'ongkir' | 'biaya_transport';
export type LocalCourierPricingMode = 'per_kilo' | 'per_kota';

export interface LocalCourierPricingConfig {
  pricingMode?: LocalCourierPricingMode;
  regulerEnabled?: boolean;
  regulerBaseFare?: number;
  regulerBaseKm?: number;
  regulerPerKmFare?: number;
  regulerCityFare?: number;
  expressEnabled?: boolean;
  expressBaseFare?: number;
  expressBaseKm?: number;
  expressPerKmFare?: number;
  expressCityFare?: number;
}

export interface CourierServiceConfig {
  id: CourierServiceId;
  enabled: boolean;
  label: string;
  subtitle?: string;
  baseFare: number;
  baseKm: number;
  perKmFare: number;
  pricingMode?: LocalCourierPricingMode;
  flatCityFare?: number;
  maxDistanceKm?: number;
  freeShippingMinSubtotal?: number;
  localWhatsappPhone?: string;
}

export interface CourierEstimatorConfig {
  enabled: boolean;
  feeLabelMode?: CourierFeeLabelMode;
  bufferPercent?: number;
  billingPolicy?: CourierBillingPolicy;
  allowedBuyerBillingModes?: CourierBillingMode[];
  services: CourierServiceConfig[];
}

export interface StoreLocationConfig {
  enabled?: boolean;
  shippingEstimatorEnabled?: boolean;
  lat?: number;
  lng?: number;
  address?: string;
  label?: string;
  mapsUrl?: string;
  localCourierPhone?: string;
  localCourierName?: string;
  localCourierPricing?: LocalCourierPricingConfig;
  storeCourierEnabled?: boolean;
  storeCourierPhone?: string;
  storeCourierName?: string;
  storeCourierPricing?: LocalCourierPricingConfig;
}

export interface CatalogShippingOptionConfig {
  id: ShippingMethodId;
  enabled: boolean;
  label: string;
  askArrivalTime?: boolean;
  arrivalTimeRequired?: boolean;
  arrivalTimeLabel?: string;
  arrivalTimePlaceholder?: string;
  askGuestCount?: boolean;
  guestCountRequired?: boolean;
  guestCountLabel?: string;
  guestCountPlaceholder?: string;
  checklistEnabled?: boolean;
  checklistRequired?: boolean;
  checklistText?: string;
  checklistItems?: string[];
  noteTitle?: string;
  noteText?: string;
  notes?: ShippingNoteGroup[];
  courierEstimator?: CourierEstimatorConfig;
}

export interface CatalogItem {
  id: string;
  title: string;
  category?: string;
  subtitle: string;
  description?: string;
  extraText?: string;
  badge?: string;
  promoBadge?: string;
  variants?: string;
  gallery?: string[];
  productType?: 'inherit' | CatalogProductType;
  pickupNote?: string;
  price: string;
  comparePrice?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  reviewCountText?: string;
  ctaLabel: string;
  url: string;
  image: string;
  imageZoom?: number;
  imageAspectRatio?: 'auto' | '16/9' | '4/3' | '1/1';
  imageObjectFit?: 'cover' | 'contain';
  unitSold: number;
  /** Zona B: Blok tambahan universal tepat di bawah foto item ini */
  extraBlocks?: BuilderBlock[];
}

/** 15 Elemen Standar Produk (5 Kelompok) — berlaku universal di semua Alat & Blok Produk */
export type ProductElementKey =
  | 'media'
  | 'title'
  | 'category'
  | 'description'
  | 'extraText'
  | 'price'
  | 'comparePrice'
  | 'promoBadge'
  | 'variants'
  | 'stock'
  | 'shipping'
  | 'rating'
  | 'quantity'
  | 'cta'
  | 'wishlist';

export type ProductElementTypoKey =
  | 'title'
  | 'category'
  | 'description'
  | 'extraText'
  | 'price'
  | 'comparePrice'
  | 'promoBadge'
  | 'meta';

export interface ProductElementTypoOverride {
  fontFamily?: string;
  fontSize?: number;
  fontWeightCss?: '400' | '500' | '600' | '700' | '800';
  fontStyle?: 'normal' | 'italic';
  color?: string;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  align?: TextAlign;
}

export interface ProductElementsDefaults {
  category?: string;
  description?: string;
  extraText?: string;
  comparePrice?: string;
  promoBadge?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  ratingText?: string;
  reviewCountText?: string;
}

export interface ProductElementsConfig {
  /** ON/OFF per elemen (15 elemen standar produk). Undefined = ikuti bawaan blok/alat */
  show?: Partial<Record<ProductElementKey, boolean>>;
  /** Nilai bawaan saat item belum mengisi field spesifik (atau pada Alat/Kartu tunggal) */
  defaults?: ProductElementsDefaults;
  /** Override tipografi per elemen yang terhubung ke panel Tipografi */
  typography?: Partial<Record<ProductElementTypoKey, ProductElementTypoOverride>>;
  /** Hubungkan setting Tipografi blok (Font, Ukuran, Rata, Jarak Baris, Huruf, Warna) ke seluruh elemen teks produk (default: true) */
  connectBlockTypography?: boolean;
}

export type FullscreenButtonPosition = 'top_auto_hide' | 'bottom_right' | 'bottom_left' | 'hidden';
export type MobileFitMode = 'auto' | 'compact' | 'normal' | 'custom';

export interface AdvanceOptions {
  showUnitSold: boolean;
  blockLayout: BlockLayoutMode;
  pageTopPadding?: number;
  /** Posisi tombol "Lihat Penuh" agar tidak menutupi menu kategori sticky */
  fullscreenButtonPosition?: FullscreenButtonPosition;
  /** Penyesuaian skala tampilan website saat dibuka di HP */
  mobileFitMode?: MobileFitMode;
  /** Skala kustom layar HP (75 - 100%, aktif saat mobileFitMode = 'custom') */
  mobileFitScale?: number;
  /** Mode Layar Penuh (Tengah Vertikal & Kunci Scroll 100dvh, ideal untuk halaman khusus Tumpukan Card 3D) */
  pageViewportLock?: boolean;
}

export type BottomNavbarItemAction =
  | 'sheet'
  | 'scroll_top'
  | 'link'
  | 'page'
  | 'cart'
  | 'card'
  | 'category';

export interface BottomNavbarItem {
  id: string;
  label: string;
  icon: ButtonIconId;
  iconUrl?: string;
  /** Optional per-item override for passive icon style ('outline' | 'fill') */
  iconStyle?: ButtonIconStyle;
  /** Optional different icon when this menu item is active */
  activeIcon?: ButtonIconId;
  /** Optional custom icon URL when this menu item is active */
  activeIconUrl?: string;
  /** Optional per-item override for active icon style ('outline' | 'fill') */
  activeIconStyle?: ButtonIconStyle;
  enabled: boolean;
  action: BottomNavbarItemAction;
  linkUrl?: string;
  targetPageId?: string;
  targetBlockId?: string;
  /** Mode aksi saat action === 'category': filter card/blok atau lompat ke bagian */
  categoryMode?: 'filter' | 'jump';
  /** Jika true, tombol kategori di navbar akan menampilkan semua blok (reset filter) */
  categoryShowAll?: boolean;
  /** Kata kunci judul/kategori opsional (default mengikuti label menu navbar) */
  categoryTargetTitle?: string;
  /** Daftar ID blok atau ID card spesifik (`blockId` atau `blockId::itemId`) yang ditautkan */
  categoryTargetIds?: string[];
  sheetTitle: string;
  sheetPosition?: MenuIconSheetPosition;
  children: BuilderBlock[];
}

export interface BottomNavbarConfig {
  enabled: boolean;
  barBg: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  centerStyle: 'elevated' | 'inline';
  layoutStyle?: BottomNavbarLayoutStyle;
  showLabels?: boolean;
  tileSize?: number;
  tileGap?: number;
  iconSize?: number;
  labelSize?: number;
  barPaddingY?: number;
  barWidthPercent?: number;
  floating?: boolean;
  bottomOffset?: number;
  borderRadius?: number;
  barShadow?: ShadowPreset;
  /** Global icon rendering style when a menu item is active ('fill' | 'outline') */
  activeIconStyle?: ButtonIconStyle;
  /** Global icon rendering style when a menu item is passive ('outline' | 'fill') */
  inactiveIconStyle?: ButtonIconStyle;
  /** Curved notch: floating active circle color (default #FFFFFF) */
  notchOrbColor?: string;
  /** Curved notch: active icon color inside the floating circle */
  notchActiveIconColor?: string;
  /** Curved notch: diameter of floating circle in px (40-64, default 50) */
  notchOrbSize?: number;
  /** Curved notch: depth of curved cutout in px (28-48, default 38) */
  notchDepth?: number;
  /** Curved notch: gap between circle and curved wall in px (3-12, default 7) */
  notchGap?: number;
  /** Curved notch: sliding curve easing preset */
  notchAnimStyle?: BottomNavbarNotchAnimStyle;
  /** Curved notch: soft circular touch ripple feedback on tap */
  notchTouchRipple?: boolean;
  /** Default active menu item ID for curved_notch */
  activeItemId?: string;
  /** Gap in px between bottom sheet panel and bottom navbar (0-80) */
  sheetGapBottom?: number;
  /** Horizontal side margin in px for bottom sheet panel (0-32) */
  sheetMarginX?: number;
  /** Inner body padding in px inside bottom sheet (8-28) */
  sheetPadding?: number;
  items: BottomNavbarItem[];
}

export interface BlockStyle {
  blur: number;
  align: TextAlign;
  widthPercent: number;
  minWidth?: number;
  maxWidth?: number;
  heightPx?: number;
  minHeight: number;
  maxHeight?: number;
  // Tata Letak (Section D)
  displayMode?: 'block' | 'flex' | 'grid' | 'inline-flex';
  flexDirection?: 'column' | 'row' | 'column-reverse' | 'row-reverse';
  alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end';
  alignSelf?: 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  flexWrap?: 'nowrap' | 'wrap';
  gap?: number;
  overflow?: 'visible' | 'hidden' | 'auto' | 'scroll';
  // Posisi (Section D)
  positionMode?: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
  posTop?: number;
  posRight?: number;
  posBottom?: number;
  posLeft?: number;
  zIndex?: number;
  // Garis Tepi & Bayangan
  borderRadius: number;
  shadow: ShadowPreset;
  shadowColor?: string;
  borderWidth: number;
  borderColor: string;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
  // Latar Belakang
  backgroundColor: string;
  backgroundMode?: 'solid' | 'gradient';
  bgImageUrl?: string;
  bgPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  bgSize?: 'cover' | 'contain' | 'auto';
  /** Skala zoom foto latar belakang di dalam frame/shape/card (50% - 250%, default 100) */
  bgImageScale?: number;
  bgRepeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
  gradientColor1?: string;
  gradientColor2?: string;
  gradientColor3?: string;
  gradientAngle?: number;
  // Efek
  hoverLift?: boolean;
  opacity?: number;
  visibility?: 'visible' | 'hidden';
  transformScale?: number;
  transformRotate?: number;
  transitionMs?: number;
  // Tipografi
  textColor: string;
  useThemeTextColor?: boolean;
  fontFamily?: string;
  fontSize?: number;
  fontWeightCss?: '400' | '500' | '600' | '700' | '800';
  fontStyle?: 'normal' | 'italic';
  lineHeight?: number;
  letterSpacing?: number;
  textDecoration?: 'none' | 'underline' | 'line-through';
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  paragraphGap?: number;
  maxLines?: 0 | 1 | 2 | 3 | 4;
  shapePreset?: BlockShapePreset;
  shadowSize?: number;
  // Jarak
  padding: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  paddingX?: number;
  fullBleed?: boolean;
  marginTop?: number;
  marginBottom: number;
  marginLeft?: number;
  marginRight?: number;
  locked?: boolean;
  themeOverrideMode?: 'global' | 'local';
  themeOverrideTokens?: {
    textColor?: boolean;
    backgroundColor?: boolean;
    borderColor?: boolean;
    fontFamily?: boolean;
    accentColor?: boolean;
  };
  responsive?: {
    tablet?: ResponsiveStyleOverride;
    mobile?: ResponsiveStyleOverride;
  };
}

export type ViewportBreakpoint = 'desktop' | 'tablet' | 'mobile';

export interface ResponsiveStyleOverride {
  widthPercent?: number;
  minWidth?: number;
  maxWidth?: number;
  heightPx?: number;
  minHeight?: number;
  maxHeight?: number;
  displayMode?: 'block' | 'flex' | 'grid' | 'inline-flex';
  flexDirection?: 'column' | 'row' | 'column-reverse' | 'row-reverse';
  alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  flexWrap?: 'nowrap' | 'wrap';
  gap?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginBottom?: number;
}

export interface BlockContent {
  // Text
  text?: string;
  variant?: 'h1' | 'h2' | 'body';
  fontWeight?: 'normal' | 'semibold' | 'bold';
  // Image
  src?: string;
  imageName?: string;
  alt?: string;
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1';
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  objectPosition?: string;
  imageShape?: 'rect' | 'circle';
  circleSize?: number;
  imageZoom?: number;
  /** Mode Gambar PNG Transparan (latar transparan, contain, anti-potong, shadow siluet) */
  imagePngMode?: boolean;
  /** Aktifkan bayangan siluet mengikuti bentuk PNG (CSS filter: drop-shadow) */
  imageDropShadowEnabled?: boolean;
  imageDropShadowX?: number;
  imageDropShadowY?: number;
  imageDropShadowBlur?: number;
  imageDropShadowColor?: string;
  /** Aktifkan kontrol Pop-Out & Anti-Potong (overflow: visible + geser X/Y + rotasi) */
  imagePopoutEnabled?: boolean;
  imageOffsetX?: number;
  imageOffsetY?: number;
  imageRotate?: number;
  /** Efek Interaktif Floating 3D saat hover / disentuh */
  imageHoverFloat3D?: boolean;
  // Button (3-Layer Standard: Wadah, Icon, Teks)
  label?: string;
  url?: string;
  buttonBg?: string;
  buttonHoverBg?: string;
  buttonText?: string;
  buttonIcon?: ButtonIconId;
  buttonIconUrl?: string;
  buttonIconSize?: number;
  buttonIconColor?: string;
  buttonIconStrokeWidth?: number;
  buttonIconTooltip?: string;
  buttonHideIcon?: boolean;
  buttonHideText?: boolean;
  /** When true (default for cart/order_type buttons), syncs colors/icon/size with Pengaturan Keranjang */
  buttonSyncCartStyle?: boolean;
  buttonActionKind?: 'url' | 'page' | 'scroll' | 'form' | 'whatsapp' | 'action';
  buttonWhatsappNumber?: string;
  buttonWhatsappMessage?: string;
  buttonCustomAction?: string;
  buttonTooltip?: string;
  buttonDisabled?: boolean;
  buttonConfirmAction?: boolean;
  buttonConfirmMessage?: string;
  buttonVisualState?: 'normal' | 'hover' | 'active' | 'focus' | 'disabled';
  buttonStateStyles?: Partial<
    Record<
      'normal' | 'hover' | 'active' | 'focus' | 'disabled',
      {
        bg?: string;
        borderColor?: string;
        textColor?: string;
        opacity?: number;
        scale?: number;
      }
    >
  >;
  buttonIconStyle?: Partial<BlockStyle>;
  buttonTextStyle?: Partial<BlockStyle>;
  // Form Dinamis (Section H)
  formTitle?: string;
  formCategory?: WhatsappTemplateType;
  formFields?: CatalogCustomerField[];
  namePlaceholder?: string;
  emailPlaceholder?: string;
  formNameRequired?: boolean;
  formEmailRequired?: boolean;
  formChecklistEnabled?: boolean;
  formChecklistTitle?: string;
  formChecklistItems?: string[];
  formChecklistRequired?: boolean;
  formChecklistRule?: FormRequiredRule;
  formChecklistMinChoices?: number;
  formSaveToDatabase?: boolean;
  formWhatsappEnabled?: boolean;
  formWhatsappNumber?: string;
  formWhatsappTemplateId?: string;
  submitLabel?: string;
  successMessage?: string;
  buttonColor?: string;
  // Wadah / Parent Slider (Section G) & Pembungkus Animasi Card 3D
  containerLayoutMode?: ContainerLayoutMode;
  sliderVisibleItems?: number;
  sliderGap?: number;
  sliderSpeedMs?: number;
  sliderTransition?: 'smooth' | 'fade' | 'instant';
  sliderLoop?: boolean;
  sliderAutoplay?: boolean;
  sliderAutoplayIntervalMs?: number;
  sliderShowArrows?: boolean;
  sliderShowDots?: boolean;
  sliderDotsPosition?: SlideDotsPosition;
  /** Gaya kustom indikator slide (model, % transparansi, latar belakang, warna, ukuran) */
  slideIndicator?: SlideIndicatorConfig;
  sliderShowScrollbar?: boolean;
  sliderTouchSwipe?: boolean;
  sliderMouseDrag?: boolean;
  sliderSnap?: boolean;
  sliderOverflow?: 'hidden' | 'visible' | 'auto';
  cardAnimTrigger?: CardAnimTriggerMode;
  cardAnimIntensity?: CardAnimIntensity;
  cardAnimSpeed?: CardAnimSpeed;
  cardAnimCardWidthPct?: number;
  cardAnimFloatingShadow?: boolean;
  cardAnimSheen?: boolean;
  cardAnimHeightMode?: CardAnimHeightMode;
  cardAnimHeightPx?: number;
  cardAnimAlignY?: CardAnimAlignY;
  cardAnimInnerScroll?: boolean;
  /** Tumpukan Card 3D Vertikal (Depth Stack): jarak antar kotak menyembul (4-64px) */
  cardStackPeekGap?: number;
  /** Skala pengecilan tiap lapisan belakang (3-12%) */
  cardStackScaleStep?: number;
  /** Jumlah card belakang yang terlihat menyembul (2-5) */
  cardStackVisibleCount?: number;
  /** Arah menyembul tumpukan ('top' = menyembul ke atas, 'bottom' = menyembul ke bawah) */
  cardStackDirection?: CardStackDirection;
  /** Mode arah geser Tumpukan Card 3D ('both' = aktif keduanya, 'down_only' = hanya atas ke bawah, 'up_only' = hanya bawah ke atas) */
  cardStackSwipeMode?: CardStackSwipeMode;
  /** Tampilkan tombol "Lihat Selengkapnya" (pop-up scroll) otomatis saat isi card melebihi tinggi seragam */
  cardStackExpandOverflow?: boolean;
  /** Label tombol perluas isi card (default: "Lihat Selengkapnya") */
  cardStackExpandLabel?: string;
  // Integrasi Pusat WhatsApp (Single Source of Truth)
  whatsappTemplateId?: string;
  whatsappLinkId?: string;
  // Video Embeds (YouTube, Facebook, TikTok)
  youtubeUrl?: string;
  youtubeAspectRatio?: '16/9' | '1/1' | '4/5' | '9/16';
  youtubeAutoplay?: boolean;
  youtubeVolume?: number;
  videoUrl?: string;
  videoPoster?: string;
  videoAspectRatio?: '16/9' | '1/1' | '4/5' | '9/16';
  videoAutoplay?: boolean;
  videoMuted?: boolean;
  videoVolume?: number;
  /** Manual zoom/scale video embed di dalam bingkai (50% - 350%, default 100) */
  videoZoom?: number;
  // Divider
  lineColor?: string;
  thickness?: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  // Catalog
  catalogItems?: CatalogItem[];
  catalogProductType?: CatalogProductType;
  catalogDetailEnabled?: boolean;
  catalogCartEnabled?: boolean;
  catalogCartButtonSize?: CatalogCartButtonSize;
  catalogWhatsappNumber?: string;
  catalogStoreName?: string;
  catalogWhatsappIntro?: string;
  catalogAskCustomerInfo?: boolean;
  catalogCustomerFields?: CatalogCustomerField[];
  catalogShippingEnabled?: boolean;
  catalogPickupNote?: string;
  catalogShippingNote?: string;
  catalogShippingOptions?: CatalogShippingOptionConfig[];
  // Training Catalog (Katalog Produk Pelatihan)
  trainingHeading?: string;
  trainingBatch?: string;
  trainingSchedule?: string;
  trainingSubheading?: string;
  trainingExpandLabel?: string;
  trainingCollapseLabel?: string;
  trainingDefaultExpanded?: boolean;
  trainingPrograms?: TrainingProgramItem[];
  trainingCustomBoxes?: TrainingCustomBox[];
  trainingMedia?: TrainingMediaItem[];
  trainingMediaRatio?: CarouselAspectRatio;
  trainingChecklistTitle?: string;
  trainingChecklistItems?: string[];
  trainingChecklistRequired?: boolean;
  trainingChecklistRule?: FormRequiredRule;
  trainingChecklistMinChoices?: number;
  trainingFormTitle?: string;
  trainingFormFields?: CatalogCustomerField[];
  trainingWaNumber?: string;
  trainingWaButtonLabel?: string;
  trainingWaIntro?: string;
  // Photo Carousel
  carouselItems?: CarouselItem[];
  carouselAspectRatio?: CarouselAspectRatio;
  carouselHeightPx?: number;
  carouselWidthPx?: number;
  carouselObjectFit?: 'cover' | 'contain';
  carouselShowDots?: boolean;
  carouselDotsPosition?: SlideDotsPosition;
  carouselShowArrows?: boolean;
  carouselShowScrollbar?: boolean;
  // Social Profile & Postings Carousel
  socialFeedPlatform?: SocialPlatform;
  socialFeedAvatar?: string;
  socialFeedAccountName?: string;
  socialFeedHandle?: string;
  socialFeedAccountUrl?: string;
  socialFeedVerified?: boolean;
  socialFeedPostsCount?: string;
  socialFeedFollowers?: string;
  socialFeedFollowersLabel?: string;
  socialFeedFollowing?: string;
  socialFeedBio?: string;
  socialFeedFollowLabel?: string;
  socialFeedRatio?: CarouselAspectRatio;
  socialFeedShowDots?: boolean;
  socialFeedDotsPosition?: SlideDotsPosition;
  socialFeedPosts?: SocialPostItem[];
  // Maps Place Card
  mapsPhotoUrl?: string;
  mapsPhotoBadgeLabel?: string;
  mapsPhotoRatio?: '16/9' | '4/3' | '4/5' | '1/1';
  mapsTitle?: string;
  mapsRating?: number;
  mapsReviewCount?: string;
  mapsService?: string;
  mapsAccessible?: boolean;
  mapsServicesList?: string;
  mapsAddress?: string;
  mapsUrl?: string;
  mapsButtonLabel?: string;
  // Social Media Icons
  socialItems?: SocialLinkItem[];
  socialStyle?: 'filled' | 'outline' | 'minimal';
  socialShape?: 'circle' | 'rounded';
  socialSize?: 'sm' | 'md' | 'lg';
  socialIconSize?: number;
  socialGap?: number;
  socialUseBrandColors?: boolean;
  socialColor?: string;
  // Social Media + Follower Cards
  socialFollowerAccounts?: SocialFollowerAccount[];
  socialFollowerGap?: number;
  // Toggle Container (Show / Hide)
  toggleShowLabel?: string;
  toggleHideLabel?: string;
  toggleDefaultOpen?: boolean;
  toggleButtonBg?: string;
  toggleButtonText?: string;
  toggleButtonStyle?: 'solid' | 'outline';
  toggleButtonIcon?: ButtonIconId;
  toggleButtonIconUrl?: string;
  // Bottom Sheet
  sheetTitle?: string;
  sheetTriggerStyle?: BottomSheetTriggerStyle;
  sheetTriggerLabel?: string;
  sheetTriggerSublabel?: string;
  sheetTriggerIcon?: ButtonIconId;
  sheetTriggerIconUrl?: string;
  sheetTriggerBg?: string;
  sheetTriggerText?: string;
  sheetIconSize?: number;
  // Hero Profil (Compact & Banner Cover)
  heroVariant?: HeroProfileVariant;
  heroTextAlign?: 'left' | 'center' | 'right';
  heroStatusEnabled?: boolean;
  heroStatusText?: string;
  heroStatusColor?: string;
  heroStatusTextColor?: string;
  heroStatusBgColor?: string;
  heroStatusFontSize?: number;
  heroStatusShowDot?: boolean;
  heroStatusFontStyle?: 'bold' | 'normal' | 'italic-bold';
  heroStatusRadius?: number;
  heroLogoImage?: string;
  heroLogoMonogram?: string;
  heroLogoBg?: string;
  heroLogoColor?: string;
  heroLogoSize?: number;
  /** Skala zoom foto avatar/logo di dalam bentuk lingkaran Hero Profil (50% - 250%, default 100) */
  heroLogoZoom?: number;
  heroCoverImage?: string;
  /** Skala zoom foto banner cover di dalam bingkai Hero Profil (50% - 250%, default 100) */
  heroCoverZoom?: number;
  heroCoverTitle?: string;
  heroCoverTitleEnabled?: boolean;
  heroCoverFontFamily?: string;
  heroCoverTitleSize?: number;
  heroCoverTitleColor?: string;
  heroCoverHeight?: number;
  heroOverlapPx?: number;
  heroTitle?: string;
  heroTitleSize?: number;
  heroSubtitle?: string;
  heroSubtitleSize?: number;
  heroRating?: string;
  heroHours?: string;
  heroLocation?: string;
  heroInfoSize?: number;
  heroCardRadius?: number;
  heroHideDefaultContent?: boolean;
  heroChildrenPosition?: 'on_cover' | 'inside_card' | 'below_card' | 'overlap_cover';
  // Hero Brand Bar (Primary & Secondary/Scroll)
  heroBarRole?: HeroBarRole;
  heroBarScrollThreshold?: number;
  heroBarSticky?: boolean;
  heroBrandDisplay?: HeroBrandDisplay;
  heroBarBg?: string;
  heroBarTextColor?: string;
  heroBarIconColor?: string;
  heroBarBadgeBg?: string;
  heroBarPaddingY?: number;
  heroBarPaddingX?: number;
  heroBarGap?: number;
  heroBarTopOffset?: number;
  heroBarRightAction?: HeroBarRightAction;
  heroBarRightOnlyWhenActive?: boolean;
  heroBarRightIcon?: ButtonIconId;
  heroBarCartIcon?: ButtonIconId;
  heroBarProfilePageId?: string;
  heroBarWaNumber?: string;
  heroBarWaMessage?: string;
  // Katalog F&B
  fnbItems?: FnbMenuItem[];
  fnbShowSearch?: boolean;
  fnbSearchPlaceholder?: string;
  fnbShowCategories?: boolean;
  fnbGroupByCategory?: boolean;
  fnbAccentColor?: string;
  fnbItemImageSize?: number;
  fnbItemImageShape?: FnbImageShape;
  fnbItemImageRadius?: number;
  fnbItemImageFit?: 'cover' | 'contain';
  fnbItemImagePadding?: number;
  fnbItemImageBg?: string;
  fnbItemTitleSize?: number;
  fnbItemDescSize?: number;
  fnbCategoryActiveBg?: string;
  fnbCategoryActiveText?: string;
  fnbCategoryInactiveBg?: string;
  fnbCategoryInactiveText?: string;
  fnbCategoryRadius?: number;
  fnbCategoryFontSize?: number;
  fnbSearchBg?: string;
  fnbSearchBorderColor?: string;
  fnbSearchTextColor?: string;
  fnbSearchRadius?: number;
  fnbHeadingSize?: number;
  fnbHeadingColor?: string;
  fnbCardBg?: string;
  fnbCardBorderColor?: string;
  fnbCardRadius?: number;
  fnbButtonLabel?: string;
  fnbFloatingCartEnabled?: boolean;
  fnbFloatingCartPosition?: FloatingCartPosition;
  fnbFloatingCartOffsetY?: number;
  fnbFloatingCartBg?: string;
  fnbFloatingCartLabel?: string;
  fnbChildrenPosition?: 'below' | 'above';
  fnbHideDefaultMenu?: boolean;
  fnbItemOrder?: string[];
  // Tombol Kategori Lompat Judul
  categoryButtons?: CategoryJumpItem[];
  categoryVisualVariant?: CategoryVisualVariant;
  categoryScrollMode?: CategoryScrollMode;
  categoryShowScrollbar?: boolean;
  categoryMaxHeight?: number;
  categoryActiveBg?: string;
  categoryActiveText?: string;
  categoryActiveBorderColor?: string;
  categoryInactiveBg?: string;
  categoryInactiveText?: string;
  categoryIconBoxBg?: string;
  categoryActiveIconBoxBg?: string;
  categoryEqualCardWidth?: boolean;
  categoryLabelLines?: 1 | 2;
  categoryRadius?: number;
  categoryFontSize?: number;
  categoryButtonPaddingX?: number;
  categoryButtonPaddingY?: number;
  categoryGap?: number;
  categoryActiveId?: string;
  categoryActionMode?: 'filter' | 'jump';
  categoryStickyHeader?: boolean;
  categoryStickyBg?: string;
  categoryStickyTopOffset?: number;
  categoryFilterFnbOnClick?: boolean;
  // Kolom / Row Dinamis (1-20 Kolom, Grid Baris x Kolom / Slide Horizontal 3 Titik / Slide Vertikal)
  rowLayoutMode?: 'grid' | 'horizontal' | 'vertical';
  rowColumns?: number;
  rowGridRows?: number;
  rowColumnWidth?: number;
  rowColumnMinHeight?: number;
  rowGap?: number;
  rowShowDots?: boolean;
  rowDotsPosition?: SlideDotsPosition;
  rowShowScrollbar?: boolean;
  // Menu Icon (Upload/URL gambar, Bulat/Segi Empat/Kotak, Sheet 4 Arah / Menuju Card Lain)
  menuIconImage?: string;
  menuIconShape?: MenuIconShape;
  menuIconRadius?: number;
  menuIconSize?: number;
  menuIconImageSize?: number;
  menuIconImageFit?: 'cover' | 'contain';
  /** Skala zoom foto di dalam bentuk Menu Icon (50% - 250%, default 100) */
  menuIconImageZoom?: number;
  menuIconLabel?: string;
  menuIconShowLabel?: boolean;
  menuIconAction?: MenuIconAction;
  menuIconSheetPosition?: MenuIconSheetPosition;
  sheetPosition?: MenuIconSheetPosition;
  menuIconTargetBlockId?: string;
  menuIconBg?: string;
  menuIconTextColor?: string;
  // Tombol Keranjang Mandiri (bisa diletakkan di card manapun)
  cartProductName?: string;
  cartProductDesc?: string;
  cartProductPrice?: string;
  cartProductImage?: string;
  cartButtonLabel?: string;
  cartShowProductInfo?: boolean;
  cartAccentColor?: string;
  cartWhatsappNumber?: string;
  cartStoreName?: string;
  cartFloatingEnabled?: boolean;
  cartFloatingLabel?: string;
  cartFloatingBg?: string;
  cartFloatingPosition?: FloatingCartPosition;
  // Tombol Konsultasi / Tanya Admin (dengan Floating Bar & Modal Pertanyaan + Formulir + Kirim WA)
  consultTitle?: string;
  consultSubtitle?: string;
  consultButtonLabel?: string;
  consultShowInfo?: boolean;
  consultAccentColor?: string;
  consultImage?: string;
  consultFloatingEnabled?: boolean;
  consultFloatingLabel?: string;
  consultFloatingSubtitle?: string;
  consultFloatingActionLabel?: string;
  consultFloatingBg?: string;
  consultFloatingTextColor?: string;
  consultFloatingPosition?: FloatingCartPosition;
  consultFloatingOffsetY?: number;
  consultModalTitle?: string;
  consultModalSubtitle?: string;
  consultQuestions?: ConsultQuestionItem[];
  consultFormFields?: ConsultFormField[];
  consultExtraInfoTitle?: string;
  consultExtraInfoText?: string;
  consultWaNumber?: string;
  consultWaIntro?: string;
  consultSendButtonLabel?: string;
  // UI Standar Seluruh Blok: Judul Bagian (Rata Kiri / Tengah / Kanan) & Tautan Opsional
  sectionHeaderEnabled?: boolean;
  sectionHeaderTitle?: string;
  sectionHeaderAlign?: TextAlign;
  sectionHeaderLinkLabel?: string;
  sectionHeaderLinkUrl?: string;
  sectionHeaderColor?: string;
  sectionHeaderSize?: number;
  // Satukan Warna Card: warna latar dalam menyatu penuh menjadi warna card luar (default true jika undefined)
  mergeInnerCardBg?: boolean;
  // Kartu Dinamis (Quote Banner, Berita/Info, Even/Promo, Sertifikasi, Store, Feed Kegiatan, Tiket Keanggotaan)
  cardVariant?: ShowcaseCardVariant;
  cardHeaderTitle?: string;
  cardMoreLabel?: string;
  cardMoreUrl?: string;
  cardTitle?: string;
  cardSubtitle?: string;
  cardBadge?: string;
  cardQuote?: string;
  cardDate?: string;
  cardViews?: string;
  cardImage?: string;
  cardImagePosition?: 'left' | 'right';
  cardGalleryImages?: string[];
  cardGradientFrom?: string;
  cardGradientTo?: string;
  cardAccentColor?: string;
  cardTextColor?: string;
  cardPrice?: string;
  cardTotalLabel?: string;
  cardTotalValue?: string;
  cardFeeItems?: ShowcaseFeeItem[];
  cardActionUrl?: string;
  cardShowPlayIcon?: boolean;
  cardEnableCart?: boolean;
  cardWhatsappNumber?: string;
  // Pengaturan Ukuran Box Foto, Zoom Foto, & Tipografi Kartu Dinamis
  cardMediaSize?: number;
  cardMediaHeight?: number;
  cardImageZoom?: number;
  cardImageFit?: 'cover' | 'contain';
  cardImageRadius?: number;
  cardTitleSize?: number;
  cardTitleStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  cardPriceSize?: number;
  cardPriceStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  cardSubtitleSize?: number;
  cardSubtitleStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
  cardTitleLines?: 0 | 1 | 2 | 3;
  cardSubtitleLines?: 0 | 1 | 2 | 3;
  cardTextGap?: number;
  cardLineHeight?: number;
  cardLetterSpacing?: number;
  cardHideDefaultContent?: boolean;
  cardHideDefaultFooter?: boolean;
  /** Zona A: Blok tambahan universal di atas visual / panggung (berlaku global untuk blok ini) */
  topSlotBlocks?: BuilderBlock[];
  cardFooterBlocks?: BuilderBlock[];
  /** Urutan dinamis gabungan (bagian bawaan 'card_header'|'card_media'|'card_body'|'card_footer' & blok anak 'child:<id>') */
  cardLayerOrder?: string[];
  /** Fix Drag (Mode Susun Rapi vs Bebas X/Y di dalam kartu/blok) */
  subLayerLayoutMode?: 'flow' | 'free';
  /** Urutan sub-elemen internal (mode Susun Rapi) */
  subLayerOrder?: string[];
  /** Koordinat persen bebas X/Y (0–100) untuk sub-elemen internal di dalam kartu/blok */
  subLayerPositions?: Record<string, SubLayerPosition>;
  /** Koordinat persen bebas X/Y (0–100) untuk blok tambahan yang dimasukkan ke dalam kartu/blok */
  freePosition?: BlockFreePosition;
  /** Fix Pesanan/Keranjang: Opsi Tombol Seragam di Setiap Item Card */
  cardActionButtons?: CardActionButtonsConfig;
  /** Aturan Universal 14 Elemen Produk (ON/OFF + Default + Tipografi Terhubung) untuk semua Alat & Blok Produk */
  productElements?: ProductElementsConfig;
  /** Garis vertikal aksen halus di kiri bawah harga pada Kartu Produk 3D Pop-Out */
  cardPopoutAccentLine?: boolean;
  /** Posisi tombol keranjang / aksi pada Kartu Produk 3D Pop-Out (9 arah) */
  cardPopoutCartPosition?: CardButtonPosition;
  /** Arah tampilan stepper kuantitas (- 1 +) pada Kartu Produk 3D Pop-Out */
  cardPopoutCartLayout?: 'horizontal' | 'vertical';
  // Aksi Universal (Berlaku pada semua lapisan: Tipe Pesanan Pusat, URL, WhatsApp, Halaman, Sheet 4 Arah, Bagian/Card, Keranjang, Kembali)
  actionType?: UniversalActionType;
  /** Terhubung langsung ke salah satu Tipe dan Aksi Pesanan (OrderCanvasButton.id) di Pusat Atur Pesanan */
  actionOrderButtonId?: string;
  /** Opsional Produk Cepat untuk Tombol Biasa / Ikon Menu saat terhubung ke Tipe Pesanan */
  actionOrderProductName?: string;
  actionOrderProductPrice?: string;
  actionOrderMessage?: string;
  actionUrl?: string;
  buttonOpenInNewTab?: boolean;
  actionWhatsappNumber?: string;
  actionWhatsappMessage?: string;
  actionSheetPosition?: MenuIconSheetPosition;
  actionSheetTitle?: string;
  actionSheetBlocks?: BuilderBlock[];
  actionTargetPageId?: string;
  actionTargetBlockId?: string;
  // Fungsi Keranjang Universal (Dapat diaktifkan pada semua lapisan card)
  universalCartEnabled?: boolean;
  universalCartName?: string;
  universalCartPrice?: string;
  universalCartUnitSold?: number;
  universalCartShowUnitSold?: boolean;
  universalCartButtonLabel?: string;
  universalCartAccentColor?: string;
  universalCartImage?: string;
  universalCartWhatsappNumber?: string;
  universalCartStoreName?: string;
  universalCartFloatingEnabled?: boolean;
  universalCartFloatingLabel?: string;
  universalCartFloatingBg?: string;
  universalCartFloatingPosition?: FloatingCartPosition;
  // Tombol Kembali (Back Button)
  backButtonLabel?: string;
  backButtonBg?: string;
  backButtonText?: string;
  backButtonIcon?: ButtonIconId;
  backButtonIconColor?: string;
  backTargetPageId?: string;
  // Slide Produk F&B (Curved Arch Dynamic Color Morphing + Center-Focus Peek Carousel + Hero Expand Detail)
  fnbSliderItems?: FnbHeroSlideItem[];
  fnbSliderShowHeader?: boolean;
  fnbSliderShowSearch?: boolean;
  fnbSliderShowCart?: boolean;
  fnbSliderShowDots?: boolean;
  fnbSliderDotsPosition?: SlideDotsPosition;
  fnbSliderEnableDetail?: boolean;
  fnbSliderEnableCart?: boolean;
  fnbSliderAutoplay?: boolean;
  fnbSliderArchHeight?: number;
  fnbSliderArchCurve?: number;
  fnbSliderProductSize?: number;
  fnbSliderImageZoom?: number;
  fnbSliderPeekScale?: number;
  fnbSliderDropShadow?: boolean;
  fnbSliderCardBg?: string;
  fnbSliderWhatsappNumber?: string;
  fnbSliderStoreName?: string;
  fnbSliderFloatingCartEnabled?: boolean;
  fnbSliderFloatingCartLabel?: string;
  fnbSliderFloatingCartBg?: string;
  fnbSliderFloatingCartPosition?: FloatingCartPosition;
  // Slide Kuliner Putar (Ambient Blurred Mirror Backdrop + Spin-Arc Rotational Swipe)
  culinarySpinItems?: FnbHeroSlideItem[];
  culinaryShowHeader?: boolean;
  culinaryShowBackButton?: boolean;
  culinaryShowCartBadge?: boolean;
  culinaryShowAmbientBlur?: boolean;
  culinaryShowInfo?: boolean;
  culinaryShowPrice?: boolean;
  culinaryShowDescription?: boolean;
  culinaryShowCartButton?: boolean;
  culinaryShowDots?: boolean;
  culinaryDotsPosition?: SlideDotsPosition;
  culinaryEnableDetail?: boolean;
  culinaryAutoplay?: boolean;
  culinaryPlateSize?: number;
  culinaryImageZoom?: number;
  culinarySpinAngle?: number;
  culinaryBlurOpacity?: number;
  culinaryBlurAmount?: number;
  culinaryDropShadow?: boolean;
  culinaryCardBg?: string;
  culinaryAccentColor?: string;
  culinaryWhatsappNumber?: string;
  culinaryStoreName?: string;
  culinaryFloatingCartEnabled?: boolean;
  culinaryFloatingCartLabel?: string;
  culinaryFloatingCartBg?: string;
  culinaryFloatingCartPosition?: FloatingCartPosition;
  // Studio Produk Melayang (Full-Bleed Color Studio + Levitating Ground Shadow + Corner Next-Item Switcher)
  floatingStudioItems?: FnbHeroSlideItem[];
  studioShowHeader?: boolean;
  studioShowCornerPreview?: boolean;
  studioShowInfo?: boolean;
  studioShowPrice?: boolean;
  studioShowSwatches?: boolean;
  studioShowDescription?: boolean;
  studioShowCartButton?: boolean;
  studioShowDots?: boolean;
  studioDotsPosition?: SlideDotsPosition;
  studioLevitateEnabled?: boolean;
  studioGroundShadow?: boolean;
  studioAutoplay?: boolean;
  studioProductSize?: number;
  studioImageZoom?: number;
  studioCornerSize?: number;
  studioMinHeight?: number;
  studioTextColor?: string;
  studioWhatsappNumber?: string;
  studioStoreName?: string;
  studioFloatingCartEnabled?: boolean;
  studioFloatingCartLabel?: string;
  studioFloatingCartBg?: string;
  studioFloatingCartPosition?: FloatingCartPosition;
  // Interactive Box Showcase (3D Shoebox Lid-Open Swipe Showcase)
  boxShowcaseItems?: InteractiveBoxItem[];
  boxShowcaseSlideMode?: 'manual' | 'auto';
  boxShowcaseAutoIntervalSec?: number;
  boxShowcaseColor?: string;
  boxShowcaseBrandLabel?: string;
  boxShowcaseBgColor?: string;
  boxShowcaseShowRating?: boolean;
  boxShowcaseShowFavorite?: boolean;
  boxShowcaseShowCartButton?: boolean;
  boxShowcaseBoxWidth?: number;
  boxShowcaseBoxHeight?: number;
  boxShowcaseImageScale?: number;
  boxShowcaseCardGap?: number;
  boxShowcaseLidLogoImage?: string;
  boxShowcaseLidLogoSize?: number;
  boxShowcaseLidLogoPadding?: number;
  boxShowcaseLidLogoFit?: 'contain' | 'cover';
  boxShowcaseLidLogoPlacement?: 'both' | 'front' | 'inside';
  boxShowcaseWhatsappNumber?: string;
  boxShowcaseStoreName?: string;
  boxShowcaseFloatingCartEnabled?: boolean;
  boxShowcaseFloatingCartLabel?: string;
  boxShowcaseFloatingCartBg?: string;
  boxShowcaseFloatingCartPosition?: FloatingCartPosition;
  // Animated Product Box Reveal (One-Shot Wooden Box Closed -> Open Product Reveal)
  boxRevealItems?: ProductBoxRevealItem[];
  boxRevealColor?: string;
  boxRevealBgColor?: string;
  boxRevealShowCartButton?: boolean;
  boxRevealShowDots?: boolean;
  boxRevealDotsPosition?: 'right' | 'left' | 'bottom' | 'top';
  boxRevealVerticalSwipeEnabled?: boolean;
  boxRevealSlideMode?: 'manual' | 'auto';
  boxRevealAutoIntervalSec?: number;
  boxRevealZoomEffectEnabled?: boolean;
  boxRevealProductZoomStart?: number;
  boxRevealProductZoomEnd?: number;
  boxRevealBoxSize?: number;
  boxRevealBorderThickness?: number;
  boxRevealBoxShape?: 'square' | 'rounded' | 'circle';
  boxRevealBoxCornerRadius?: number;
  boxRevealLidOpenStyle?: 'hinge_top' | 'hinge_left' | 'hinge_right' | 'lift' | 'spin_lift';
  boxRevealInnerRimAccent?: boolean;
  boxRevealInnerRimColor?: string;
  boxRevealShadowIntensity?: number;
  boxRevealLidLogoImage?: string;
  boxRevealLidLogoSize?: number;
  boxRevealLidLogoPadding?: number;
  boxRevealLidLogoFit?: 'contain' | 'cover';
  boxRevealTransitionEffect?: 'slide_vertical' | 'fade' | 'zoom_out' | 'flip';
  boxRevealTransitionDurationMs?: number;
  boxRevealWhatsappNumber?: string;
  boxRevealStoreName?: string;
  boxRevealFloatingCartEnabled?: boolean;
  boxRevealFloatingCartLabel?: string;
  boxRevealFloatingCartBg?: string;
  boxRevealFloatingCartPosition?: FloatingCartPosition;
  // Orbit Menu Showcase (Circular Dashed Orbit Carousel + Hero Center Dish + Curved Arch)
  orbitMenuItems?: OrbitMenuItem[];
  orbitMenuBackdropColor?: string;
  orbitMenuSurfaceColor?: string;
  orbitMenuTrackColor?: string;
  orbitMenuArrowColor?: string;
  orbitMenuAccentColor?: string;
  orbitMenuHeroSize?: number;
  orbitMenuThumbSize?: number;
  orbitMenuDisplayMode?: 'screen_priority' | 'full_orbit';
  orbitMenuVisibleSlots?: 'auto' | 3 | 4 | 5;
  orbitMenuShowTrack?: boolean;
  orbitMenuShowInfo?: boolean;
  orbitMenuShowPrice?: boolean;
  orbitMenuShowDescription?: boolean;
  orbitMenuShowCartButton?: boolean;
  orbitMenuAutoplay?: boolean;
  orbitMenuAutoplaySec?: number;
  orbitMenuWhatsappNumber?: string;
  orbitMenuStoreName?: string;
  orbitMenuFloatingCartEnabled?: boolean;
  orbitMenuFloatingCartLabel?: string;
  orbitMenuFloatingCartBg?: string;
  orbitMenuFloatingCartPosition?: FloatingCartPosition;
  // Mix Rasa (Konfigurator Kombinasi Rasa Produk Bundar + Keranjang Melayang + Link WhatsApp)
  mixRasaTitle?: string;
  mixRasaProductSize?: string;
  mixRasaShowProductSize?: boolean;
  mixRasaShowDescription?: boolean;
  mixRasaDescription?: string;
  mixRasaSliceCount?: 2 | 3 | 4;
  mixRasaAllowSliceSwitch?: boolean;
  mixRasaPreviewSize?: number;
  mixRasaDividerWidth?: number;
  mixRasaDividerColor?: string;
  mixRasaShowBackButton?: boolean;
  mixRasaCenterHeader?: boolean;
  mixRasaBackActionType?: 'back' | 'page' | 'url';
  mixRasaBackTargetPageId?: string;
  mixRasaBackUrl?: string;
  mixRasaFlavors?: MixRasaFlavorItem[];
  mixRasaDefaultSelectionIds?: string[];
  mixRasaBgColor?: string;
  mixRasaAccentColor?: string;
  mixRasaFloatingCartEnabled?: boolean;
  mixRasaFloatingCartPosition?: FloatingCartPosition;
  mixRasaFloatingCartLabel?: string;
  mixRasaFloatingCartBg?: string;
  mixRasaCartButtonLabel?: string;
  mixRasaStoreName?: string;
  mixRasaWaEnabled?: boolean;
  mixRasaWaNumber?: string;
  mixRasaWaLabel?: string;
  mixRasaWaIntro?: string;
  mixRasaWaIncludeDetails?: boolean;
  // Slide Mix Rasa (Dual Vertical Half-Split Wheel Configurator + Fitur Lynk Builder)
  slideMixTitle?: string;
  slideMixProductSize?: string;
  slideMixShowProductSize?: boolean;
  slideMixShowDescription?: boolean;
  slideMixDescription?: string;
  slideMixShowBackButton?: boolean;
  slideMixBackLabel?: string;
  slideMixCenterHeader?: boolean;
  slideMixBackActionType?: 'back' | 'page' | 'url';
  slideMixBackTargetPageId?: string;
  slideMixBackUrl?: string;
  slideMixFlavors?: MixRasaFlavorItem[];
  slideMixDefaultLeftId?: string;
  slideMixDefaultRightId?: string;
  slideMixShowDiceButton?: boolean;
  slideMixLoop?: boolean;
  slideMixAutoSlide?: boolean;
  slideMixAutoSlideMs?: number;
  slideMixPreviewSize?: number;
  slideMixPeekSize?: number;
  slideMixPeekOpacity?: number;
  slideMixItemGap?: number;
  slideMixTransitionMs?: number;
  slideMixDividerWidth?: number;
  slideMixDividerColor?: string;
  slideMixBgColor?: string;
  slideMixAccentColor?: string;
  slideMixPricePrefix?: string;
  slideMixButtonSize?: 'sm' | 'md' | 'lg';
  slideMixButtonDisplay?: 'icon_text' | 'icon_only';
  slideMixButtonLayout?: 'stack' | 'row';
  slideMixFloatingCartEnabled?: boolean;
  slideMixFloatingCartPosition?: FloatingCartPosition;
  slideMixFloatingCartLabel?: string;
  slideMixFloatingCartBg?: string;
  slideMixCartButtonLabel?: string;
  slideMixStoreName?: string;
  slideMixWaEnabled?: boolean;
  slideMixWaNumber?: string;
  slideMixWaLabel?: string;
  slideMixWaIntro?: string;
  slideMixWaIncludeDetails?: boolean;
  // Opsi Tombol Tanya Admin (Interactive Box Showcase, Animated Product Box Reveal, Slide Produk F&B, Slide Kuliner Putar, Slide Mix Rasa)
  adminCtaEnabled?: boolean;
  adminCtaLabel?: string;
  adminCtaActionType?: 'whatsapp' | 'page' | 'sheet';
  adminCtaWhatsappNumber?: string;
  adminCtaWhatsappMessage?: string;
  adminCtaTargetPageId?: string;
  adminCtaBgColor?: string;
  adminCtaTextColor?: string;
  // Independent Sub-Layer Storage (per-element styling, visibility, deletion & lock without mutating siblings/parent)
  hiddenSubLayers?: string[];
  deletedSubLayers?: string[];
  lockedSubLayers?: string[];
  subLayerStyles?: Record<string, Partial<BlockStyle>>;
  subLayerMeta?: Record<string, { label?: string; alt?: string; imageName?: string; objectFit?: BlockContent['objectFit']; objectPosition?: string; borderRadius?: number }>;
}

export interface BuilderBlock {
  id: string;
  type: BlockType;
  label: string;
  style: BlockStyle;
  content: BlockContent;
  children?: BuilderBlock[];
}

export interface PageTheme {
  id: string;
  name: string;
  category?: 'brand' | 'basic' | 'aesthetic';
  brandSource?: string;
  canvasBg: string;
  cardBg: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  fontFamily?: string;
}

export type AdChannel = 'meta' | 'meta_wa_addon' | 'tiktok' | 'google' | 'organic';

export type MetaWaEventName = 'Lead' | 'Contact' | 'InitiateCheckout' | 'Purchase';

export interface ProjectPublishingConfig {
  slug: string;
  customDomain: string;
  useCustomDomain: boolean;
  isPublished: boolean;
  publishedAt?: number;
  seoTitle?: string;
  seoDescription?: string;
  seoImage?: string;
  seoImageAlt?: string;
  seoSiteName?: string;
  seoShareText?: string;
}

export interface ProjectAdsConfig {
  metaPixelId: string;
  metaTestEventCode?: string;
  metaWaEvent: MetaWaEventName;
  metaCapiForwarding: boolean;
  tiktokPixelId: string;
  googleTagId: string;
  googleAdsConversionLabel?: string;
  gtmContainerId?: string;
  waAddonEnabled: boolean;
  waAddonNumber: string;
  waAddonGreeting?: string;
  appendAdAttributionToWa: boolean;
}

export interface AnalyticsEventRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  slug: string;
  eventType: 'page_view' | 'wa_click' | 'form_open' | 'form_submit';
  channel: AdChannel;
  sourceLabel: string;
  ctaLabel?: string;
  waPhone?: string;
  orderValue?: number;
  componentId?: string;
  componentType?: string;
  buttonLabel?: string;
  waLinkId?: string;
  waTemplateId?: string;
  productId?: string;
  productName?: string;
  dedupeKey?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  clickIdType?: 'fbclid' | 'ctwa_clid' | 'ttclid' | 'gclid';
  deviceType: 'mobile' | 'desktop';
  isTest?: boolean;
  createdAt: number;
}

export interface BuilderSubPage {
  id: string;
  title: string;
  showBackButton?: boolean;
  backButtonLabel?: string;
  blocks: BuilderBlock[];
}

export interface GlobalConsultCenterConfig {
  enabled: boolean;
  floatingEnabled: boolean;
  floatingAlwaysShow: boolean;
  floatingTitle: string;
  floatingSubtitle: string;
  floatingActionLabel: string;
  floatingBg: string;
  floatingTextColor: string;
  floatingPosition: FloatingCartPosition;
  floatingOffsetY: number;
  pageTitle: string;
  pageSubtitle: string;
  backButtonLabel: string;
  accentColor: string;
  whatsappNumber: string;
  whatsappIntro: string;
  sendButtonLabel: string;
  questions: ConsultQuestionItem[];
  formFields: ConsultFormField[];
  extraInfoTitle: string;
  extraInfoText: string;
}

export interface GlobalCombinedCenterConfig {
  mode: 'auto' | 'always' | 'off';
  position: FloatingCartPosition;
  offsetY: number;
  shopBg: string;
  shopTextColor: string;
  shopActionLabel: string;
  shopEmptySubtitle: string;
  shopEmptyTitle: string;
  consultBg: string;
  consultTextColor: string;
  consultSubtitle: string;
  consultTitle: string;
  consultActionLabel: string;
  backButtonLabel: string;
  pageTitle: string;
  shopSectionTitle: string;
  consultSectionTitle: string;
  combinedSendLabel: string;
  accentColor: string;
}

export interface SubLayerPosition {
  x: number;
  y: number;
  mode?: 'flow' | 'free';
  zIndex?: number;
}

export interface BlockFreePosition {
  enabled: boolean;
  x: number;
  y: number;
  zIndex?: number;
}

export type CardActionSecondaryKind = 'order_type' | 'whatsapp' | 'detail' | 'url' | 'direct_wa';
export type CardActionLayoutStyle = 'full' | 'side_by_side' | 'compact' | 'card_click';

export type OrderButtonDestination = 'loop_pesanan' | 'direct_wa';

export interface OrderCanvasButton {
  id: string;
  orderTypeKey: string;
  label: string;
  description?: string;
  enabled: boolean;
  isPrimary?: boolean;
  destination: OrderButtonDestination;
  waMessageTemplate?: string;
  /** Optional WhatsApp target for this Tipe Pesanan (`contact:<id>` or direct phone; empty = WA Utama) */
  waContactTarget?: string;
}

export type ExtraActionButtonKind = 'order_type' | 'whatsapp' | 'detail' | 'url' | 'call';
export type MultiButtonLayoutMode = 'row' | 'grid' | 'stack';

export interface ExtraActionButtonConfig {
  id: string;
  enabled: boolean;
  /** Distinct function for this button slot (cart/order type, WA chat, product detail, external link, phone call) */
  kind: ExtraActionButtonKind;
  /** Linked OrderCanvasButton id when kind === 'order_type' (supports cart pop-up & direct WA) */
  orderButtonId?: string;
  label?: string;
  icon?: OrderButtonIconId;
  iconOnly?: boolean;
  bgColor?: string;
  textColor?: string;
  iconColor?: string;
  /** Target URL when kind === 'url' */
  url?: string;
  /** Phone override when kind === 'call' or 'whatsapp' (empty = Pusat WA Utama) */
  phone?: string;
  /** Custom WhatsApp message template when kind === 'whatsapp' */
  waMessage?: string;
  paddingX?: number;
  paddingY?: number;
}

export interface CardActionButtonsConfig {
  primaryEnabled?: boolean;
  primaryLabel?: string;
  /** Binding to a configured OrderCanvasButton in Pusat Atur Pesanan (Tipe dan Aksi Pesanan) */
  orderButtonId?: string;
  /** Optional manual color/icon override for primary button (empty = follow Pusat default) */
  primaryStyleOverride?: ItemOrderButtonStyle;
  secondaryEnabled?: boolean;
  secondaryKind?: CardActionSecondaryKind;
  /** Binding to a configured OrderCanvasButton when secondary button uses Tipe dan Aksi Pesanan */
  secondaryOrderButtonId?: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
  secondaryWhatsappMessage?: string;
  /** Optional manual color/icon override for secondary button (empty = follow Pusat default) */
  secondaryStyleOverride?: ItemOrderButtonStyle;
  /** Extra button slots (Tombol 2, 3, 4) with distinct actions & styles, synced with Cart/Order center */
  extraButtons?: ExtraActionButtonConfig[];
  /** Multi-button arrangement ('row' | 'grid' | 'stack') when 2-4 buttons are active */
  buttonsLayout?: MultiButtonLayoutMode;
  layout?: CardActionLayoutStyle;
  /** Penempatan tombol/ikon di kartu (9 posisi arah) */
  buttonPosition?: CardButtonPosition;
}

export type BusinessCategoryId =
  | 'fnb'
  | 'belanja_fisik'
  | 'produk_jasa'
  | 'produk_digital'
  | 'produk_pelatihan'
  | 'produk_layanan';

export type CheckoutTrackId =
  | 'belanja_fisik'
  | 'kuliner_fnb'
  | 'produk_digital'
  | 'booking_reservasi'
  | 'konsultasi_admin'
  | 'kombinasi';

export type CheckoutActionMode = 'cart' | 'direct_checkout';

export interface OrderWaContact {
  id: string;
  name: string;
  phone: string;
  isPrimary?: boolean;
}

export type OrderTypeCheckoutPricingMode = 'auto' | 'estimate' | 'confirm_admin';

export interface OrderTypeCheckoutConfig {
  /** Show Opsi Pengiriman / Layanan radio options inside this Tipe Order card */
  shippingEnabled?: boolean;
  shippingSectionTitle?: string;
  shippingOptions?: CatalogShippingOptionConfig[];
  /** Show per-item note input below each item inside this Tipe Order card */
  itemNoteEnabled?: boolean;
  itemNotePlaceholder?: string;
  /** Require buyer to fill per-item note before submitting Checkout */
  itemNoteRequired?: boolean;
  /** Pricing display mode in Ringkasan Total ('auto' = Hitung Total Rp, 'estimate' = Estimasi Harga, 'confirm_admin' = Konfirmasi Admin) */
  pricingMode?: OrderTypeCheckoutPricingMode;
  /** Unit label in summary, e.g. 'produk' | 'menu' | 'porsi' | 'paket' | 'meja' | 'peserta' */
  unitLabel?: string;
  /** Independent info/warning box inside this Tipe Order card (visible even when shippingEnabled is off) */
  cardNoticeEnabled?: boolean;
  cardNoticeTitle?: string;
  cardNoticeText?: string;
}

export interface CheckoutSummaryRowConfig {
  id: string;
  label: string;
  value: string;
  enabled?: boolean;
}

export interface WhatsappCheckoutFormatConfig {
  showStoreName?: boolean;
  showItemPrice?: boolean;
  showItemNotes?: boolean;
  showShippingDetails?: boolean;
  showSummary?: boolean;
  showCustomerInfo?: boolean;
  closingText?: string;
}

export type OrderButtonIconId =
  | 'shopping-bag'
  | 'shopping-cart'
  | 'message-circle'
  | 'utensils'
  | 'package'
  | 'calendar'
  | 'zap'
  | 'plus'
  | 'check-circle'
  | 'eye'
  | 'external-link'
  | 'phone'
  | 'info'
  | 'none';

export type CardButtonPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface ItemOrderButtonStyle {
  /** Explicit ON/OFF visibility controlled from Pusat Atur Pesanan (overrides legacy block flags) */
  enabled?: boolean;
  /** Custom button text shown on the product card */
  label?: string;
  /** Icon rendered inside the product order button */
  icon?: OrderButtonIconId;
  /** When true, renders only the icon button without text label */
  iconOnly?: boolean;
  /** Hex background color of the product order button */
  bgColor?: string;
  /** Optional text color override */
  textColor?: string;
  /** Optional icon color override */
  iconColor?: string;
  /** Penempatan posisi tombol/ikon di kartu (9 posisi arah) */
  buttonPosition?: CardButtonPosition;
  /** Ukuran lebar dalam kiri/kanan tombol (px) untuk penyeragaman */
  paddingX?: number;
  /** Ukuran tinggi dalam atas/bawah tombol (px) untuk penyeragaman */
  paddingY?: number;
  /** Extra button slots (Tombol 2, 3, 4) configured from Pusat Atur Pesanan (per-item or per-group) */
  extraButtons?: ExtraActionButtonConfig[];
  /** Multi-button arrangement ('row' | 'grid' | 'stack') when 2-4 buttons are configured */
  buttonsLayout?: MultiButtonLayoutMode;
}

export interface ProductStockTypeConfig {
  id: string;
  label: string;
  color: string;
  /** True when this stock type marks the product as out of stock / unavailable */
  isOutOfStock?: boolean;
}

export interface ProductStockAssignment {
  stockTypeId: string;
  /** Optional stock quantity or short label (e.g. "5 porsi", "Sisa 3") */
  quantity?: string;
}

export interface GlobalCartCheckoutConfig {
  enabled: boolean;
  /** Master ON/OFF toggle in Usaha & WA connected to all category_tabs and fnb_catalog category tools/blocks */
  productCategoriesEnabled?: boolean;
  /** Managed list of custom product categories configured in Menu Produk */
  productCategories?: string[];
  businessCategory?: BusinessCategoryId;
  orderButtons?: OrderCanvasButton[];
  /** Per-item / per-block OrderCanvasButton binding map: key = `${blockId}::${itemId}` or `${blockId}` */
  itemOrderButtonMap?: Record<string, string>;
  /** Per-item / per-block order button visual style map (icon, label, color) */
  itemButtonStyleMap?: Record<string, ItemOrderButtonStyle>;
  /** Uniform default button color & icon across all connected cards (editable manually per card) */
  defaultOrderButtonStyle?: ItemOrderButtonStyle;
  /** Stock type definitions configured in Catatan & Stok */
  stockTypes?: ProductStockTypeConfig[];
  /** Per-group product notes (e.g. cooking duration) displayed at Checkout */
  groupProductNotes?: Record<string, string[]>;
  /** Per-item product notes (e.g. cooking duration) displayed at Checkout */
  itemProductNotes?: Record<string, string[]>;
  /** Per-group assigned stock types */
  groupStockMap?: Record<string, ProductStockAssignment[]>;
  /** Per-item assigned stock types */
  itemStockMap?: Record<string, ProductStockAssignment[]>;
  /** Multiple named WhatsApp numbers for orders (primary + extra admins/branches) */
  waContacts?: OrderWaContact[];
  /** Per-item / per-block WA destination override: `contact:<id>` or direct phone string; empty = WA Utama */
  itemWaPhoneMap?: Record<string, string>;
  /** Per-Tipe-Order checkout settings keyed by OrderCanvasButton.id */
  orderTypeCheckoutConfigs?: Record<string, OrderTypeCheckoutConfig>;
  /** Dynamic ordering of Checkout cards: 'order_type:<id>' and 'customer_info' (CTA summary is always bottom) */
  checkoutCardOrder?: string[];
  /** Customer-facing Checkout page title (toggle on/off + create/edit/delete) */
  checkoutPageTitleEnabled?: boolean;
  checkoutPageTitle?: string;
  /** Customer-facing bottom summary card heading (toggle on/off + edit/delete) */
  checkoutSummaryTitleEnabled?: boolean;
  checkoutSummaryTitle?: string;
  /** Grand total option label in bottom summary card (e.g. 'Total Pesanan', 'Total Bayar', 'List Tanya') */
  checkoutTotalEnabled?: boolean;
  checkoutTotalLabel?: string;
  /** Custom summary option rows (create/edit/delete) displayed inside the summary card */
  checkoutSummaryRows?: CheckoutSummaryRowConfig[];
  checkoutTrack?: CheckoutTrackId;
  checkoutActionMode?: CheckoutActionMode;
  whatsappNumber?: string;
  storeName?: string;
  storeLocation?: StoreLocationConfig;
  whatsappIntro?: string;
  /** Structure toggles & closing note for Checkout WhatsApp message */
  whatsappFormat?: WhatsappCheckoutFormatConfig;
  askCustomerInfo?: boolean;
  customerFields?: CatalogCustomerField[];
  shippingEnabled?: boolean;
  shippingSectionTitle?: string;
  shippingOptions?: CatalogShippingOptionConfig[];
  shippingNote?: string;
  floatingCartEnabled?: boolean;
  floatingCartPosition?: FloatingCartPosition;
  floatingCartOffsetY?: number;
  floatingCartLabel?: string;
  floatingCartBg?: string;
  floatingCartAlwaysShow?: boolean;
  floatingCartDisplay?: FloatingCartDisplayConfig;
  checkoutAccentColor?: string;
  checkoutButtonLabel?: string;
  consultCenter?: GlobalConsultCenterConfig;
  combinedCenter?: GlobalCombinedCenterConfig;
  updatedAt?: number;
}

export type FloatingCartCombinedTotalMode =
  | 'auto'
  | 'total_only'
  | 'confirm_only'
  | 'custom'
  | 'hidden';

export type FloatingCartPopupStyle =
  | 'capsule'
  | 'modern_card'
  | 'glass'
  | 'compact_badge'
  | 'neon_dark'
  | 'outline_clean';

export interface FloatingCartDisplayConfig {
  /** Visual preset for the floating cart pop-up bar */
  popupStyle?: FloatingCartPopupStyle;
  /** Mode Tunggal */
  singleIcon?: OrderButtonIconId;
  singleItemUnit?: string;
  singleActionLabel?: string;
  singleActionIcon?: OrderButtonIconId;
  /** Mode Gabungan */
  combinedIcon?: OrderButtonIconId;
  combinedBadgeLabel?: string;
  combinedItemUnit?: string;
  combinedShowOrderTypes?: boolean;
  combinedTotalMode?: FloatingCartCombinedTotalMode;
  combinedConfirmLabel?: string;
  combinedTotalCustomText?: string;
  combinedActionLabel?: string;
  combinedActionIcon?: OrderButtonIconId;
}

export type FlowMethodMode = 'wa_only' | 'wa_courier' | 'app_payment' | 'flexible';

export type FlowScreenId =
  | 'splash'
  | 'home'
  | 'product_detail'
  | 'subpages'
  | 'order_popup'
  | 'checkout'
  | 'payment_method'
  | 'payment_confirm'
  | 'payment_success';

export interface SplashScreenConfig {
  enabled: boolean;
  showLogo?: boolean;
  showTitle?: boolean;
  showSubtitle?: boolean;
  title: string;
  subtitle: string;
  bgMode?: 'gradient' | 'solid' | 'image';
  bgColor: string;
  bgGradientTo?: string;
  bgImageUrl?: string;
  bgOverlayOpacity?: number;
  textColor: string;
  logoUrl?: string;
  heroImageUrl?: string;
  transitionMode?: 'auto' | 'button';
  nextButtonLabel?: string;
  nextButtonBg?: string;
  nextButtonTextColor?: string;
  durationMs: number;
  oncePerSession: boolean;
  skipWhenTransactionActive: boolean;
}

export interface ProductDetailScreenConfig {
  showGallery?: boolean;
  showBadge?: boolean;
  showCategory?: boolean;
  showPriceStrike?: boolean;
  showDescription?: boolean;
  showVariants?: boolean;
  showStock?: boolean;
  showShipping?: boolean;
  showRating?: boolean;
  showQty?: boolean;
  showWishlist?: boolean;
  ctaLabel?: string;
  photoAspect?: '4/3' | '1/1' | '16/10';
}

export interface FlowPaymentMethodItem {
  id: string;
  type: 'bank_transfer' | 'qris' | 'ewallet' | 'cod' | 'wa_confirm';
  label: string;
  bankOrProvider?: string;
  accountName?: string;
  accountNumber?: string;
  qrisImageUrl?: string;
  instructions?: string;
  enabled: boolean;
}

export interface ProjectFlowConfig {
  method: FlowMethodMode;
  screens: {
    splash: boolean;
    product_detail: boolean;
    subpages: boolean;
    order_popup: boolean;
    checkout: boolean;
    payment_method: boolean;
    payment_confirm: boolean;
    payment_success: boolean;
  };
  splash: SplashScreenConfig;
  productDetail?: ProductDetailScreenConfig;
  paymentMethods: FlowPaymentMethodItem[];
  paymentConfirmTitle?: string;
  paymentConfirmNote?: string;
  successTitle?: string;
  successSubtitle?: string;
  successBackLabel?: string;
}

export interface BuilderProject {
  title: string;
  theme: PageTheme;
  blocks: BuilderBlock[];
  pages?: BuilderSubPage[];
  advanceOptions: AdvanceOptions;
  bottomNavbar?: BottomNavbarConfig;
  publishing?: ProjectPublishingConfig;
  adsConfig?: ProjectAdsConfig;
  whatsappCenter?: WhatsappCenterConfig;
  cartCheckout?: GlobalCartCheckoutConfig;
  flowConfig?: ProjectFlowConfig;
}

export interface ProjectRecord {
  id: string;
  revision?: number;
  project: BuilderProject;
  updatedAt: number;
  lastSavedAt?: number;
}

export interface WorkspaceBundle {
  version: 1;
  activeProjectId: string;
  projects: ProjectRecord[];
}

export type AccessRole = 'super_admin' | 'admin' | 'editor' | 'viewer';

export type FeaturePermissionKey =
  | 'editor'
  | 'projects'
  | 'publishing'
  | 'ads_wa'
  | 'analytics'
  | 'export_backup'
  | 'access_control';

export type FeaturePermissionsMap = Record<FeaturePermissionKey, boolean>;

export interface AccessMemberRecord {
  id: string;
  name: string;
  email: string;
  role: AccessRole;
  isActive: boolean;
  unitScope: 'all' | string[];
  permissions: FeaturePermissionsMap;
  createdAt: number;
}

export interface AccessSettingsConfig {
  allUsersSuperAdmin: boolean;
  autoGrantSuperAdminOnJoin: boolean;
  defaultRole: AccessRole;
  activeMemberId: string;
  members: AccessMemberRecord[];
  updatedAt: number;
}

export type SaasPlanTier = 'free' | 'pro' | 'pos_bundle' | 'enterprise';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AccessRole;
  isActive: boolean;
  unitScope: 'all' | string[];
  permissions: FeaturePermissionsMap;
  planTier?: SaasPlanTier;
  maxSites?: number;
  subscriptionExpiresAt?: number | null;
  createdAt: number;
  lastLoginAt?: number;
}

export type WebhookEventName =
  | 'wa_click'
  | 'form_submit'
  | 'project_save'
  | 'project_publish';

export interface ApiSettingsConfig {
  publicApiEnabled: boolean;
  requireAuthForBuilder: boolean;
  demoLoginEnabled?: boolean;
  webhookUrl: string;
  webhookEvents: WebhookEventName[];
  corsOrigins: string;
  rateLimitPerMinute: number;
  metaApiVersion: string;
  waDefaultCountryCode: string;
  autoPublishOnSave: boolean;
  updatedAt: number;
}

export interface DemoAccountDirectoryEntry {
  id: string;
  name: string;
  username: string;
  email: string;
  password: string;
  role: AccessRole;
  isActive: boolean;
  unitScope: 'all' | string[];
  permissions: FeaturePermissionsMap;
}

export interface DemoDirectoryRoleEntry {
  role: AccessRole;
  label: string;
  shortLabel: string;
  description: string;
  defaultPermissions: FeaturePermissionsMap;
  account: DemoAccountDirectoryEntry | null;
}

export interface DemoDirectoryResponse {
  demoEnabled: boolean;
  projectCount: number;
  roles: DemoDirectoryRoleEntry[];
}

export interface WebhookLogRecord {
  id: string;
  eventType: string;
  targetUrl: string;
  statusCode?: number;
  success: boolean;
  payloadSummary: string;
  errorMessage?: string;
  createdAt: number;
}

export type UiAppearanceLabelsMap = Record<string, string>;
export type UiAppearanceHiddenMap = Record<string, boolean>;

export interface UiAppearanceSettingsConfig {
  labels: UiAppearanceLabelsMap;
  hiddenKeys?: UiAppearanceHiddenMap;
  updatedAt: number;
}

export interface DbDiagnostics {
  engine: 'postgresql' | 'local-json';
  connected: boolean;
  ready: boolean;
  degraded: boolean;
  corrupt?: boolean;
  host?: string;
  database?: string;
  ssl?: boolean;
  sslVerifyMode?: 'strict' | 'custom-ca' | 'insecure-dev-override' | 'disabled';
  lastError?: string;
  appliedMigrations?: string[];
  envStatus: {
    postgresConfigured: boolean;
    sessionSecretConfigured: boolean;
    metaCapiConfigured: boolean;
    webhookSecretConfigured: boolean;
  };
  tables: {
    users: number;
    sessions: number;
    projects: number;
    analyticsEvents: number;
    apiSettings: number;
    webhookLogs: number;
    accessPolicies: number;
    mediaAssets?: number;
    uiAppearance?: number;
    webTemplates?: number;
    formSubmissions?: number;
  };
}

export type ServerSyncState =
  | 'idle'
  | 'local_saved'
  | 'pending'
  | 'syncing'
  | 'server_saved'
  | 'conflict'
  | 'error';

export interface MediaAssetMeta {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  createdAt: number;
}

export type BackupRestoreMode = 'full' | 'project';

export interface RestorePreviewSummary {
  valid: boolean;
  sourceType?: 'json' | 'zip';
  appVersion?: string;
  databaseMode?: 'local-json' | 'postgresql';
  schemaVersion: number;
  checksumValid: boolean;
  manifestValid?: boolean;
  fileCount?: number;
  errors: string[];
  warnings: string[];
  existingCounts: {
    users: number;
    projects: number;
    analyticsEvents: number;
    media: number;
    webhookLogs?: number;
  };
  incomingCounts: {
    users: number;
    projects: number;
    analyticsEvents: number;
    media: number;
    webhookLogs?: number;
  };
  projectChanges: Array<{
    id: string;
    title: string;
    slug: string;
    action: 'create' | 'overwrite';
    existingRevision?: number;
    incomingRevision: number;
  }>;
}

export type SavedItemTemplateTarget = 'alat' | 'blok';

export interface SavedItemTemplate {
  id: string;
  name: string;
  description?: string;
  target: SavedItemTemplateTarget;
  blockType: BlockType;
  block: BuilderBlock;
  createdAt: number;
  updatedAt: number;
}

export type WebTemplateCategory =
  | 'bisnis'
  | 'kuliner'
  | 'toko'
  | 'portofolio'
  | 'event'
  | 'jasa'
  | 'lainnya';

export type WebTemplateVisibility = 'shared' | 'private';

export interface WebTemplateSnapshot {
  theme: PageTheme;
  blocks: BuilderBlock[];
  pages: BuilderSubPage[];
  advanceOptions: AdvanceOptions;
  bottomNavbar: BottomNavbarConfig;
}

export interface SavedWebTemplate {
  id: string;
  name: string;
  description: string;
  category: WebTemplateCategory;
  visibility: WebTemplateVisibility;
  allowCollaborativeEdit: boolean;
  snapshot: WebTemplateSnapshot;
  mainBlockCount: number;
  subPageCount: number;
  totalBlockCount: number;
  subPageTitles: string[];
  paletteColors: string[];
  createdByUserId: string;
  createdByName: string;
  updatedByName?: string;
  usageCount: number;
  createdAt: number;
  updatedAt: number;
}



