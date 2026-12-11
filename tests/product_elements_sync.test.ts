import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';
import type { BuilderBlock, BuilderProject, ProductElementKey } from '../src/types/builder.ts';
import { createBlock, THEMES } from '../src/data/presets.ts';
import {
  ALL_PRODUCT_ELEMENT_KEYS,
  PRODUCT_BLOCK_TYPES,
  PRODUCT_ELEMENT_GROUPS,
  buildProductElementTogglePatch,
  canConfigureProductElements,
  cssPropsToInlineStyle,
  isProductBlockType,
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
} from '../src/utils/productElements.ts';
import {
  extractEditableCanvasProducts,
  findBlockInProject,
  updateBlockContentInProject,
  updateCanvasProductInProject,
} from '../src/utils/canvasProductEditor.ts';
import { sanitizeBuilderProject } from '../src/utils/htmlSanitizer.ts';
import { generateProjectHtml } from '../src/utils/htmlExporter.ts';

function makeProject(blocks: BuilderBlock[]): BuilderProject {
  return {
    title: 'Audit 14 Elemen Produk Universal',
    theme: THEMES[0],
    blocks,
    advanceOptions: {
      blockLayout: 'default',
      showUnitSold: true,
    },
    cartCheckout: {
      enabled: true,
      storeName: 'Dapur Nusantara',
      orderButtons: [
        {
          id: 'btn_primary',
          orderTypeKey: 'siap_order',
          label: 'Beli Sekarang',
          enabled: true,
          isPrimary: true,
          destination: 'loop_pesanan',
          waContactTarget: '6281234567890',
        },
      ],
    },
  };
}

function assertAllExportedScriptsValid(html: string) {
  const scriptRegex =
    /<script(?![^>]*type="application\/(?:json|ld\+json)")(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = scriptRegex.exec(html)) !== null) {
    const code = match[1].trim();
    if (!code) continue;
    count += 1;
    assert.doesNotThrow(
      () => new vm.Script(code),
      `Exported inline <script> #${count} must parse with zero JS syntax errors`
    );
  }
  assert.ok(count > 0, 'Expected at least one inline <script> block in exported HTML');
}

describe('Universal 14-Element Product Standard & Typography Sync', () => {
  it('defines all 15 standard product elements across 5 groups (including + Teks under Identitas) and covers every product block + standalone tools', () => {
    assert.equal(PRODUCT_ELEMENT_GROUPS.length, 5);
    assert.equal(ALL_PRODUCT_ELEMENT_KEYS.length, 15);
    assert.equal(PRODUCT_ELEMENT_GROUPS[0].items[4].key, 'extraText');
    assert.equal(PRODUCT_ELEMENT_GROUPS[0].items[4].label, '+ Teks');

    const expectedKeys: ProductElementKey[] = [
      'media',
      'title',
      'category',
      'description',
      'extraText',
      'price',
      'comparePrice',
      'promoBadge',
      'variants',
      'stock',
      'shipping',
      'rating',
      'quantity',
      'cta',
      'wishlist',
    ];
    for (const key of expectedKeys) {
      assert.ok(ALL_PRODUCT_ELEMENT_KEYS.includes(key), `Missing element key: ${key}`);
    }

    assert.ok(PRODUCT_BLOCK_TYPES.length >= 12);
    for (const type of PRODUCT_BLOCK_TYPES) {
      assert.equal(isProductBlockType(type), true);
    }

    // Standalone tools like image, text, container, button, cart_button can all configure product elements
    assert.equal(canConfigureProductElements(createBlock('image')), true);
    assert.equal(canConfigureProductElements(createBlock('container')), true);
    assert.equal(canConfigureProductElements(createBlock('cart_button')), true);
    assert.equal(canConfigureProductElements(createBlock('divider')), false);
  });

  it('respects legacy visibility flags when productElements.show is unset, and overrides them when toggled explicitly', () => {
    const ibs = createBlock('interactive_box_showcase');
    ibs.content.boxShowcaseShowCartButton = false;
    ibs.content.boxShowcaseShowRating = false;
    ibs.content.boxShowcaseShowFavorite = false;

    const legacyVis = resolveProductElementsVisibility(ibs.content, ibs.type);
    assert.equal(legacyVis.cta, false);
    assert.equal(legacyVis.rating, false);
    assert.equal(legacyVis.wishlist, false);
    assert.equal(legacyVis.title, true);

    // Toggling ON via buildProductElementTogglePatch keeps both productElements.show and legacy flags synchronized
    const patchCta = buildProductElementTogglePatch(ibs, 'cta', true);
    ibs.content = { ...ibs.content, ...patchCta };
    assert.equal(ibs.content.boxShowcaseShowCartButton, true);
    assert.equal(ibs.content.cardActionButtons?.primaryEnabled, true);
    assert.equal(ibs.content.productElements?.show?.cta, true);

    const patchRating = buildProductElementTogglePatch(ibs, 'rating', true);
    ibs.content = { ...ibs.content, ...patchRating };
    assert.equal(ibs.content.boxShowcaseShowRating, true);

    const patchWish = buildProductElementTogglePatch(ibs, 'wishlist', true);
    ibs.content = { ...ibs.content, ...patchWish };
    assert.equal(ibs.content.boxShowcaseShowFavorite, true);

    const updatedVis = resolveProductElementsVisibility(ibs.content, ibs.type);
    assert.equal(updatedVis.cta, true);
    assert.equal(updatedVis.rating, true);
    assert.equal(updatedVis.wishlist, true);
  });

  it('connects block-level Desain -> Tipografi to product text slots and respects per-element overrides', () => {
    const block = createBlock('catalog');
    block.style.fontFamily = 'Playfair Display';
    block.style.fontSize = 18;
    block.style.fontWeightCss = '700';
    block.style.fontStyle = 'italic';
    block.style.letterSpacing = 1.2;
    block.style.align = 'center';
    block.style.useThemeTextColor = false;
    block.style.textColor = '#1E293B';

    // Connected by default (connectBlockTypography !== false)
    const connectedTypo = resolveProductTypography(block.style, block.content, THEMES[0]);
    assert.equal(connectedTypo.connected, true);
    assert.ok(String(connectedTypo.title.fontFamily || '').includes('Playfair Display'));
    assert.equal(connectedTypo.title.fontSize, '18px');
    assert.equal(connectedTypo.title.fontWeight, 700);
    assert.equal(connectedTypo.title.fontStyle, 'italic');
    assert.equal(connectedTypo.title.color, '#1E293B');
    assert.equal(connectedTypo.title.textAlign, 'center');
    assert.equal(connectedTypo.comparePrice.textDecoration, 'line-through');

    // Per-element override takes precedence over block typography
    block.content.productElements = {
      connectBlockTypography: true,
      typography: {
        price: {
          fontSize: 22,
          fontWeightCss: '800',
          color: '#DC2626',
        },
        category: {
          textTransform: 'uppercase',
          color: '#059669',
        },
      },
    };
    const overriddenTypo = resolveProductTypography(block.style, block.content, THEMES[0]);
    assert.equal(overriddenTypo.price.fontSize, '22px');
    assert.equal(overriddenTypo.price.fontWeight, 800);
    assert.equal(overriddenTypo.price.color, '#DC2626');
    assert.equal(overriddenTypo.category.textTransform, 'uppercase');
    assert.equal(overriddenTypo.category.color, '#059669');
    assert.ok(cssPropsToInlineStyle(overriddenTypo.price).includes('color:#DC2626'));

    // Disconnecting block typography stops inheriting blockStyle size/color/align/weight
    block.content.productElements.connectBlockTypography = false;
    const disconnectedTypo = resolveProductTypography(block.style, block.content, THEMES[0]);
    assert.equal(disconnectedTypo.connected, false);
    assert.equal(disconnectedTypo.title.fontSize, undefined);
    assert.equal(disconnectedTypo.title.color, undefined);
    assert.equal(disconnectedTypo.title.textAlign, undefined);
    // Per-element overrides still apply even when block typography is disconnected
    assert.equal(disconnectedTypo.price.color, '#DC2626');
  });

  it('resolves product element defaults and explicit placeholders cleanly', () => {
    const block = createBlock('fnb_catalog');
    block.content.productElements = {
      show: {
        category: true,
        extraText: true,
        comparePrice: true,
        promoBadge: true,
        variants: true,
        stock: true,
        shipping: true,
        rating: true,
        quantity: true,
        wishlist: true,
      },
      defaults: {
        category: 'Kuliner Khas',
        extraText: 'Gratis sambal korek & lalapan segar',
        comparePrice: 'Rp 85.000',
        promoBadge: 'Diskon 25%',
        variants: 'Original, Pedas, Extra Pedas',
        stockText: 'Sisa 4 porsi',
        shippingText: 'Pengiriman Instan',
        ratingText: '4.9',
        reviewCountText: '320 terjual',
      },
    };
    const vis = resolveProductElementsVisibility(block.content, block.type);
    const data = resolveProductElementData({ title: 'Sate Tampah', price: 'Rp 65.000' }, block.content, vis);
    assert.equal(data.category, 'Kuliner Khas');
    assert.equal(data.extraText, 'Gratis sambal korek & lalapan segar');
    assert.equal(data.comparePrice, 'Rp 85.000');
    assert.equal(data.promoBadge, 'Diskon 25%');
    assert.deepEqual(data.variants, ['Original', 'Pedas', 'Extra Pedas']);
    assert.equal(data.stockText, 'Sisa 4 porsi');
    assert.equal(data.shippingText, 'Pengiriman Instan');
    assert.equal(data.ratingText, '4.9');
    assert.equal(data.reviewCountText, '320 terjual');
  });

  it('sanitizes productElements cleanly while preserving valid toggles, defaults, and typography', () => {
    const block = createBlock('catalog');
    block.content.productElements = {
      connectBlockTypography: true,
      show: {
        media: true,
        title: true,
        extraText: true,
        comparePrice: true,
        promoBadge: true,
        quantity: true,
        wishlist: true,
      },
      defaults: {
        category: 'Makanan',
        extraText: 'Bisa request tanpa MSG',
        comparePrice: 'Rp 200.000',
        promoBadge: 'Terlaris',
        stockText: 'Tersedia',
        shippingText: 'Gratis Ongkir',
        ratingText: '4.8',
        reviewCountText: '95 ulasan',
        variants: 'S, M, L',
      },
      typography: {
        title: {
          fontSize: 20,
          color: '#111827',
          fontWeightCss: '700',
          textTransform: 'uppercase',
        },
        extraText: {
          fontSize: 13,
          color: '#0F766E',
        },
        price: {
          fontSize: 999, // should be clamped
          color: 'javascript:alert(1)', // should be rejected
        },
      },
    };

    const sanitized = sanitizeBuilderProject(makeProject([block]));
    const pe = sanitized.blocks[0].content.productElements;
    assert.ok(pe);
    assert.equal(pe?.connectBlockTypography, true);
    assert.equal(pe?.show?.extraText, true);
    assert.equal(pe?.show?.comparePrice, true);
    assert.equal(pe?.show?.quantity, true);
    assert.equal(pe?.show?.wishlist, true);
    assert.equal(pe?.defaults?.extraText, 'Bisa request tanpa MSG');
    assert.equal(pe?.defaults?.promoBadge, 'Terlaris');
    assert.equal(pe?.defaults?.shippingText, 'Gratis Ongkir');
    assert.equal(pe?.typography?.title?.fontSize, 20);
    assert.equal(pe?.typography?.title?.color, '#111827');
    assert.equal(pe?.typography?.title?.textTransform, 'uppercase');
    assert.equal(pe?.typography?.extraText?.color, '#0F766E');
    assert.equal(pe?.typography?.price?.fontSize, 48);
    assert.equal(pe?.typography?.price?.color, undefined);
  });

  it('exports valid HTML with 14-element toggles, connected Tipografi, and interactive handlers across product blocks & standalone tools', () => {
    const catalog = createBlock('catalog');
    catalog.id = 'cat_14_test';
    catalog.style.fontFamily = 'Poppins';
    catalog.style.fontSize = 16;
    catalog.content.catalogItems = [
      {
        id: 'c_item_1',
        title: 'Nasi Box Spesial',
        subtitle: 'Komplit ayam bakar + sambal',
        price: 'Rp 35.000',
        image: 'https://example.com/nasibox.png',
        ctaLabel: 'Pesan',
        url: '',
        unitSold: 88,
      },
    ];
    catalog.content.productElements = {
      connectBlockTypography: true,
      show: {
        media: true,
        title: true,
        category: true,
        description: true,
        extraText: true,
        price: true,
        comparePrice: true,
        promoBadge: true,
        variants: true,
        stock: true,
        shipping: true,
        rating: true,
        quantity: true,
        cta: true,
        wishlist: true,
      },
      defaults: {
        category: 'Nasi Box',
        extraText: 'Minimal pemesanan 10 box, gratis sendok & tisu',
        comparePrice: 'Rp 45.000',
        promoBadge: 'Hemat 22%',
        variants: 'Pedas, Sedang',
        stockText: 'Sisa 5 box',
        shippingText: 'Gratis Ongkir',
        ratingText: '4.9',
        reviewCountText: '88 terjual',
      },
      typography: {
        price: { color: '#B91C1C', fontSize: 19 },
        extraText: { color: '#0F766E' },
      },
    };

    const hiddenCatalog = createBlock('catalog');
    hiddenCatalog.id = 'cat_hidden_test';
    hiddenCatalog.content.catalogItems = [
      {
        id: 'c_item_2',
        title: 'Produk Rahasia Tersembunyi',
        subtitle: 'Deskripsi tersembunyi',
        price: 'Rp 99.000',
        image: 'https://example.com/hidden.png',
        ctaLabel: 'Pesan',
        url: '',
        unitSold: 0,
      },
    ];
    hiddenCatalog.content.productElements = {
      show: {
        media: false,
        title: false,
        description: false,
        extraText: false,
        price: false,
        cta: false,
      },
      defaults: {
        extraText: 'Teks ekstra tidak boleh muncul',
      },
    };

    const standaloneImage = createBlock('image');
    standaloneImage.id = 'img_tool_product';
    standaloneImage.content.src = 'https://example.com/promo.png';
    standaloneImage.content.productElements = {
      connectBlockTypography: true,
      show: {
        category: true,
        extraText: true,
        comparePrice: true,
        promoBadge: true,
        stock: true,
        shipping: true,
        rating: true,
        quantity: true,
        wishlist: true,
      },
      defaults: {
        category: 'Promo Alat Gambar',
        extraText: 'Berlaku khusus pemesanan hari ini',
        comparePrice: 'Rp 150.000',
        promoBadge: 'Flash Sale',
        stockText: 'Tersedia',
        shippingText: 'Kirim Hari Ini',
        ratingText: '5.0',
        reviewCountText: '42 ulasan',
      },
    };

    const html = generateProjectHtml(makeProject([catalog, hiddenCatalog, standaloneImage]));

    // Enabled elements rendered in catalog
    assert.ok(html.includes('Nasi Box Spesial'));
    assert.ok(html.includes('Minimal pemesanan 10 box, gratis sendok &amp; tisu'));
    assert.ok(html.includes('color:#0F766E'));
    assert.ok(html.includes('Rp 45.000'));
    assert.ok(html.includes('Hemat 22%'));
    assert.ok(html.includes('Sisa 5 box'));
    assert.ok(html.includes('Gratis Ongkir'));
    assert.ok(html.includes('data-pe-wish='));
    assert.ok(html.includes('data-pe-qty-inc'));
    assert.ok(html.includes('data-pe-variant'));
    assert.ok(html.includes('color:#B91C1C'));

    // Hidden elements omitted in rendered DOM of hiddenCatalog
    const renderedDom = html.split('<script')[0];
    assert.equal(renderedDom.includes('Produk Rahasia Tersembunyi'), false);
    assert.equal(renderedDom.includes('Deskripsi tersembunyi'), false);
    assert.equal(renderedDom.includes('Teks ekstra tidak boleh muncul'), false);

    // Standalone tool (image) also receives universal 15-element metadata & overlays
    assert.ok(html.includes('Promo Alat Gambar'));
    assert.ok(html.includes('Berlaku khusus pemesanan hari ini'));
    assert.ok(html.includes('Flash Sale'));
    assert.ok(html.includes('Kirim Hari Ini'));

    // All emitted inline scripts parse cleanly
    assertAllExportedScriptsValid(html);
  });

  it('connects Atur Elemen Produk (15 elements) bidirectionally with Produk in Pusat Pesanan', () => {
    const fnb = createBlock('fnb_catalog');
    fnb.id = 'blk_fnb_hub_sync';
    fnb.content.fnbItems = [
      {
        id: 'menu_hub_1',
        title: 'Tongseng Kambing',
        description: 'Kuah santan rempah khas',
        category: 'Olahan Kambing',
        price: 'Rp 45.000',
      },
    ];

    let project = makeProject([fnb]);

    // 1. Toggle 15-element rules directly from Produk in Pusat Pesanan via updateBlockContentInProject
    const foundBefore = findBlockInProject(project, fnb.id);
    assert.ok(foundBefore);
    project = updateBlockContentInProject(project, fnb.id, {
      productElements: {
        connectBlockTypography: true,
        show: {
          extraText: true,
          comparePrice: true,
          promoBadge: true,
          variants: true,
          stock: true,
          shipping: true,
          rating: true,
        },
      },
    });

    const foundAfter = findBlockInProject(project, fnb.id);
    assert.ok(foundAfter);
    const vis = resolveProductElementsVisibility(foundAfter.content, foundAfter.type);
    assert.equal(vis.extraText, true);
    assert.equal(vis.comparePrice, true);
    assert.equal(vis.stock, true);
    assert.equal(vis.shipping, true);
    assert.equal(vis.rating, true);

    // 2. Patch per-product 15-element fields from Pusat Pesanan -> Produk
    const extractedBefore = extractEditableCanvasProducts(project);
    assert.equal(extractedBefore.length, 1);
    project = updateCanvasProductInProject(project, extractedBefore[0], {
      extraText: 'Free acar & sambal kecap',
      comparePrice: 'Rp 55.000',
      badge: 'Terlaris',
      promoBadge: 'Terlaris',
      variants: 'Original, Pedas',
      stockText: 'Sisa 6 porsi',
      shippingText: 'Kirim Instan',
      rating: '4.9',
      reviewCountText: '185 terjual',
    });

    const extractedAfter = extractEditableCanvasProducts(project);
    assert.equal(extractedAfter[0].extraText, 'Free acar & sambal kecap');
    assert.equal(extractedAfter[0].comparePrice, 'Rp 55.000');
    assert.equal(extractedAfter[0].promoBadge, 'Terlaris');
    assert.equal(extractedAfter[0].variants, 'Original, Pedas');
    assert.equal(extractedAfter[0].stockText, 'Sisa 6 porsi');
    assert.equal(extractedAfter[0].shippingText, 'Kirim Instan');
    assert.equal(extractedAfter[0].rating, '4.9');
    assert.equal(extractedAfter[0].reviewCountText, '185 terjual');

    // 3. Exported HTML renders the updated product element values with valid inline scripts
    const html = generateProjectHtml(sanitizeBuilderProject(project));
    assert.ok(html.includes('Free acar &amp; sambal kecap'));
    assert.ok(html.includes('Rp 55.000'));
    assert.ok(html.includes('Sisa 6 porsi'));
    assert.ok(html.includes('Kirim Instan'));
    assertAllExportedScriptsValid(html);
  });

  it('activates default "Kategori" preview text when Kategori toggle is ON without inline input inside Elemen card, and hides when OFF', () => {
    const catDef = PRODUCT_ELEMENT_GROUPS[0].items.find((it) => it.key === 'category');
    assert.ok(catDef);
    assert.equal(catDef.defaultField, undefined);

    const catalog = createBlock('catalog');
    catalog.id = 'cat_toggle_logic';
    const testItem: NonNullable<typeof catalog.content.catalogItems>[number] = {
      id: 'cat_item_1',
      title: 'Kopi Susu Aren',
      subtitle: 'Segar dingin',
      price: 'Rp 22.000',
      image: 'https://example.com/kopi.png',
      ctaLabel: 'Pesan',
      url: '',
      unitSold: 0,
    };
    catalog.content.catalogItems = [testItem];

    const stripScripts = (html: string) => html.replace(/<script[\s\S]*?<\/script>/gi, '');

    // Default OFF when no item has category data
    const initialVis = resolveProductElementsVisibility(catalog.content, catalog.type);
    assert.equal(initialVis.category, false);
    const initialData = resolveProductElementData(testItem, catalog.content, initialVis);
    assert.equal(initialData.category, '');

    // Toggle ON -> preview immediately shows default "Kategori"
    catalog.content = {
      ...catalog.content,
      ...buildProductElementTogglePatch(catalog, 'category', true),
    };
    const onVis = resolveProductElementsVisibility(catalog.content, catalog.type);
    assert.equal(onVis.category, true);
    const onDefaultData = resolveProductElementData(testItem, catalog.content, onVis);
    assert.equal(onDefaultData.category, 'Kategori');

    const htmlDefault = generateProjectHtml(makeProject([catalog]));
    assert.ok(stripScripts(htmlDefault).includes('>Kategori<'));

    // Fill custom category from Detail Produk -> overrides default "Kategori"
    testItem.category = 'Minuman Dingin';
    const onCustomData = resolveProductElementData(testItem, catalog.content, onVis);
    assert.equal(onCustomData.category, 'Minuman Dingin');
    const htmlCustom = generateProjectHtml(makeProject([catalog]));
    assert.ok(stripScripts(htmlCustom).includes('Minuman Dingin'));

    // Toggle OFF -> hides category even if custom text exists
    catalog.content = {
      ...catalog.content,
      ...buildProductElementTogglePatch(catalog, 'category', false),
    };
    const offVis = resolveProductElementsVisibility(catalog.content, catalog.type);
    assert.equal(offVis.category, false);
    const htmlOff = generateProjectHtml(makeProject([catalog]));
    assert.equal(stripScripts(htmlOff).includes('Minuman Dingin'), false);
    assertAllExportedScriptsValid(htmlOff);
  });

  it('scales individual product item images via per-item imageZoom without altering sibling items and exports CSS scale', () => {
    const fnb = createBlock('fnb_catalog');
    fnb.id = 'blk_fnb_zoom';
    fnb.content.fnbItems = [
      {
        id: 'fnb_z1',
        title: 'Kepala Kambing Porsi Kecil',
        description: 'Dimasak tongseng',
        category: 'Olahan Kambing',
        price: 'Rp 150.000',
        image: 'https://example.com/kambing1.png',
      },
      {
        id: 'fnb_z2',
        title: 'Sate Kambing',
        description: 'Bumbu kecap rempah',
        category: 'Olahan Kambing',
        price: 'Rp 65.000',
        image: 'https://example.com/kambing2.png',
      },
    ];

    const catalog = createBlock('catalog');
    catalog.id = 'blk_cat_zoom';
    catalog.content.catalogItems = [
      {
        id: 'cat_z1',
        title: 'Kopi Tubruk',
        subtitle: 'Kopi hitam khas',
        price: 'Rp 18.000',
        image: 'https://example.com/kopi1.png',
        ctaLabel: 'Pesan',
        url: '',
        unitSold: 0,
      },
      {
        id: 'cat_z2',
        title: 'Teh Tarik',
        subtitle: 'Manis lembut',
        price: 'Rp 15.000',
        image: 'https://example.com/teh2.png',
        ctaLabel: 'Pesan',
        url: '',
        unitSold: 0,
      },
    ];

    let project = makeProject([fnb, catalog]);
    const extracted = extractEditableCanvasProducts(project);
    assert.equal(extracted.length, 4);

    // Scale only the first F&B item to 135% and first catalog item to 125%
    project = updateCanvasProductInProject(project, extracted[0], { imageZoom: 135 });
    project = updateCanvasProductInProject(project, extracted[2], { imageZoom: 125 });

    const after = extractEditableCanvasProducts(project);
    assert.equal(after[0].imageZoom, 135);
    assert.equal(after[1].imageZoom, undefined);
    assert.equal(after[2].imageZoom, 125);
    assert.equal(after[3].imageZoom, undefined);

    const sanitized = sanitizeBuilderProject(project);
    const html = generateProjectHtml(sanitized);
    assert.ok(html.includes('scale(1.35)'));
    assert.ok(html.includes('scale(1.25)'));
    assertAllExportedScriptsValid(html);
  });

  it('applies per-element left/center/right alignment independently in typography and exported HTML', () => {
    const catalog = createBlock('catalog');
    catalog.id = 'blk_align_test';
    catalog.content.catalogItems = [
      {
        id: 'al_1',
        title: 'Buku Catatan Keuangan',
        subtitle: 'Catat pemasukan harian',
        category: 'Keuangan',
        extraText: 'Bonus template excel',
        price: 'Rp 49.000',
        image: 'https://example.com/buku.png',
        ctaLabel: 'Order Sekarang',
        url: '',
        unitSold: 0,
      },
    ];
    catalog.content.productElements = {
      connectBlockTypography: true,
      show: {
        title: true,
        category: true,
        description: true,
        extraText: true,
        price: true,
      },
      typography: {
        title: { align: 'left' },
        category: { align: 'right' },
        description: { align: 'center' },
        extraText: { align: 'right' },
      },
    };

    const sanitized = sanitizeBuilderProject(makeProject([catalog]));
    const pe = sanitized.blocks[0].content.productElements;
    assert.equal(pe?.typography?.title?.align, 'left');
    assert.equal(pe?.typography?.category?.align, 'right');
    assert.equal(pe?.typography?.description?.align, 'center');
    assert.equal(pe?.typography?.extraText?.align, 'right');

    const resolved = resolveProductTypography(sanitized.blocks[0].style, sanitized.blocks[0].content, THEMES[0]);
    assert.equal(resolved.title.textAlign, 'left');
    assert.equal(resolved.category.textAlign, 'right');
    assert.equal(resolved.description.textAlign, 'center');
    assert.equal(resolved.extraText.textAlign, 'right');

    const html = generateProjectHtml(sanitized);
    assert.ok(html.includes('text-align:left'));
    assert.ok(html.includes('text-align:right'));
    assert.ok(html.includes('justify-content:flex-end;'));
    assertAllExportedScriptsValid(html);
  });
});


