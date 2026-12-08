import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import vm from 'node:vm';
import type { BuilderProject } from '../src/types/builder.ts';
import { createBlock, createDefaultBottomNavbar, resolveBottomNavbar, THEMES } from '../src/data/presets.ts';
import { sanitizeBuilderProject } from '../src/utils/htmlSanitizer.ts';
import { generateProjectHtml } from '../src/utils/htmlExporter.ts';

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
  assert.ok(count > 0);
}

describe('Navbar Category Action & Category Card Design Options', () => {
  it('preserves navbar category action fields through resolveBottomNavbar and sanitizeBuilderProject', () => {
    const nav = createDefaultBottomNavbar(THEMES[0], true);
    nav.items[0] = {
      ...nav.items[0],
      label: 'Kambing Guling',
      action: 'category',
      categoryMode: 'filter',
      categoryShowAll: false,
      categoryTargetTitle: 'Kambing Guling',
      categoryTargetIds: ['blk_kambing', 'blk_kambing::item_1'],
    };
    nav.items[1] = {
      ...nav.items[1],
      label: 'Semua Menu',
      action: 'category',
      categoryMode: 'filter',
      categoryShowAll: true,
    };

    const project: BuilderProject = {
      title: 'Test Navbar Kategori',
      theme: THEMES[0],
      blocks: [],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
      bottomNavbar: nav,
    };

    const resolved = resolveBottomNavbar(project);
    assert.equal(resolved.items[0].action, 'category');
    assert.equal(resolved.items[0].categoryMode, 'filter');
    assert.deepEqual(resolved.items[0].categoryTargetIds, ['blk_kambing', 'blk_kambing::item_1']);
    assert.equal(resolved.items[1].categoryShowAll, true);

    const sanitized = sanitizeBuilderProject(project);
    assert.equal(sanitized.bottomNavbar?.items[0].action, 'category');
    assert.equal(sanitized.bottomNavbar?.items[0].categoryTargetTitle, 'Kambing Guling');
    assert.deepEqual(sanitized.bottomNavbar?.items[0].categoryTargetIds, ['blk_kambing', 'blk_kambing::item_1']);
    assert.equal(sanitized.bottomNavbar?.items[1].categoryShowAll, true);
  });

  it('sanitizes and exports category_tabs with equal card width, 2-line labels, and separate normal/active icon box colors', () => {
    const cat = createBlock('category_tabs');
    cat.id = 'cat_card_opts';
    cat.content.categoryVisualVariant = 'vertical_icon_card';
    cat.content.categoryScrollMode = 'horizontal';
    cat.content.categoryEqualCardWidth = true;
    cat.content.categoryLabelLines = 2;
    cat.content.categoryIconBoxBg = '#EEF2F7';
    cat.content.categoryActiveIconBoxBg = '#FEF3C7';
    cat.content.categoryButtons = [
      { id: 'c1', label: 'Hot', iconKey: 'flame' },
      { id: 'c2', label: 'Catering Aqiqah Spesial', iconKey: 'utensils' },
    ];
    cat.content.categoryActiveId = 'c1';

    const nav = createDefaultBottomNavbar(THEMES[0], true);
    nav.items[0] = {
      ...nav.items[0],
      label: 'Aqiqah',
      action: 'category',
      categoryMode: 'filter',
      categoryTargetTitle: 'Aqiqah',
      categoryTargetIds: ['blk_aqiqah'],
    };

    const blk = createBlock('catalog');
    blk.id = 'blk_aqiqah';
    blk.label = 'Catering Aqiqah';

    const sanitized = sanitizeBuilderProject({
      title: 'Test Kategori & Navbar Export',
      theme: THEMES[0],
      blocks: [cat, blk],
      advanceOptions: { blockLayout: 'default', showUnitSold: false },
      bottomNavbar: nav,
    });

    assert.equal(sanitized.blocks[0].content.categoryIconBoxBg, '#EEF2F7');
    assert.equal(sanitized.blocks[0].content.categoryActiveIconBoxBg, '#FEF3C7');
    assert.equal(sanitized.blocks[0].content.categoryEqualCardWidth, true);
    assert.equal(sanitized.blocks[0].content.categoryLabelLines, 2);

    const html = generateProjectHtml(sanitized);

    // Separate normal & active icon box backgrounds emitted and handled in DOM + data attrs
    assert.ok(html.includes('data-cat-icon-bg="#EEF2F7"'));
    assert.ok(html.includes('data-cat-active-icon-bg="#FEF3C7"'));
    assert.ok(html.includes('background-color:#FEF3C7'));
    assert.ok(html.includes('background-color:#EEF2F7'));

    // 2-line clamp + stretch alignment + uniform width emitted
    assert.ok(html.includes('-webkit-line-clamp:2'));
    assert.ok(html.includes('align-items:stretch'));

    // Bottom navbar category trigger attrs & runtime handler emitted
    assert.ok(html.includes('data-nav-cat-id='));
    assert.ok(html.includes('data-nav-cat-target="aqiqah"'));
    assert.ok(html.includes('data-nav-cat-mode="filter"'));

    assertAllExportedScriptsValid(html);
  });
});
