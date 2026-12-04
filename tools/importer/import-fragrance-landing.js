/* eslint-disable */
/* global WebImporter */

import heroSplitParser from './parsers/hero-split.js';
import cardsProductSliderParser from './parsers/cards-product-slider.js';
import columnsMediaTextParser from './parsers/columns-media-text.js';
import cardsCategoryParser from './parsers/cards-category.js';
import cardsEditorialParser from './parsers/cards-editorial.js';
import cleanupTransformer from './transformers/chanel-cleanup.js';
import sectionsTransformer from './transformers/chanel-sections.js';

const PAGE_TEMPLATE = {
  "name": "fragrance-landing",
  "urls": [
    "https://www.chanel.com/gb/fragrance/",
    "https://www.chanel.com/gb/makeup/"
  ],
  "representativeUrl": "https://www.chanel.com/gb/fragrance/",
  "description": "CHANEL UK beauty category landing pages (Fragrance, Makeup): split hero, product slider, editorial features, category cards",
  "blocks": [
    {
      "name": "hero-split",
      "instances": [
        ".puls-container.puls-hero",
        "[data-blocktype=\"Container\"][data-subtype=\"Hero\"]"
      ]
    },
    {
      "name": "cards-product-slider",
      "instances": [
        ".puls-productcarousel .puls-slider",
        "[data-subtype=\"ProductCarousel\"] [data-blocktype=\"Slider\"]"
      ]
    },
    {
      "name": "columns-media-text",
      "instances": [
        ".puls-container.puls-editopush",
        "[data-blocktype=\"Container\"][data-subtype=\"EditoPush\"]",
        ".puls-container.puls-edito",
        "[data-blocktype=\"Container\"][data-subtype=\"Edito\"]"
      ]
    },
    {
      "name": "cards-category",
      "instances": [
        ".puls-mediumpush ul:not(:has([data-blocktype=\"CTA\"]))",
        "[data-subtype=\"MediumPush\"] ul[data-test=\"layout\"]:not(:has([data-blocktype=\"CTA\"]))"
      ]
    },
    {
      "name": "cards-editorial",
      "instances": [
        ".puls-root-block > * > .positioner-container > .puls-container > ul",
        "[data-blocktype=\"Container\"]:not([data-subtype]) > ul[data-test=\"layout\"]:has(> li > [data-subtype=\"Push\"] [data-blocktype=\"CTA\"])",
        ".puls-mediumpush .puls-container > div > ul:has(> li > .puls-push .puls-cta)",
        "[data-subtype=\"MediumPush\"] [data-blocktype=\"Container\"]:not([data-subtype]) > div > ul[data-test=\"layout\"]:has(> li > [data-subtype=\"Push\"] [data-blocktype=\"CTA\"])"
      ]
    }
  ],
  "urlPattern": "/gb/fragrance/",
  "sections": [
    {
      "id": "s1",
      "name": "Hero - Give your best, give CHANEL",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> .puls-hero):not(section.positioner-container:has(> .puls-hero) ~ section)",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__5cd4f8024.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "hero-split"
      ],
      "defaultContent": []
    },
    {
      "id": "s2",
      "name": "Fragrance bestsellers",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> .puls-productcarousel)",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__cvf509dkp.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "cards-product-slider"
      ],
      "defaultContent": [
        ".puls-productcarousel .positioner-text h2"
      ]
    },
    {
      "id": "s3",
      "name": "Feature - Paris - St. Moritz (text left, image right)",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> :is(.puls-editopush, .puls-edito)):not(section.positioner-container:has(> :is(.puls-editopush, .puls-edito)) ~ section)",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__z9mxysxgc.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "columns-media-text"
      ],
      "defaultContent": []
    },
    {
      "id": "s4",
      "name": "Feature - The fragrance selection (image left, text right)",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> :is(.puls-editopush, .puls-edito)) ~ section.positioner-container:has(> :is(.puls-editopush, .puls-edito)):has(~ section > :is(.puls-editopush, .puls-edito))",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__ivuluonh8.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "columns-media-text"
      ],
      "defaultContent": []
    },
    {
      "id": "s5",
      "name": "Feature - The 1957 and Gardenia duo set (text left, image right)",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> :is(.puls-editopush, .puls-edito)):not(:has(~ section > :is(.puls-editopush, .puls-edito)))",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__c3rra14fg.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "columns-media-text"
      ],
      "defaultContent": []
    },
    {
      "id": "s6",
      "name": "Shop by category",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> .puls-mediumpush):not(:has([data-blocktype=\"CTA\"]))",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__c88xd1r2v.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "cards-category"
      ],
      "defaultContent": [
        ".puls-mediumpush .positioner-text h2:not(.puls-push h2)"
      ]
    },
    {
      "id": "s7",
      "name": "Promo - The perfect gift",
      "selector": [
        ".puls-root-block > * > section.positioner-container:has(> .puls-hero):not(:has(~ section > .puls-hero))",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > section.positioner__hge8l94ju.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "hero-split"
      ],
      "defaultContent": []
    },
    {
      "id": "s8",
      "name": "Editorial - Gifting service and Les Rendez-vous CHANEL",
      "selector": [
        ".puls-root-block > * > .positioner-container:has(> .puls-container ul[data-test=\"layout\"] > li > [data-subtype=\"Push\"] [data-blocktype=\"CTA\"])",
        "#_qf1c8dbo1 > div.Layout_root__Xjh8y.layout__qf1c8dbo1.puls-noRowMargin.puls-flex-direction-column > div.positioner__o7ftj3mhe.Block_root__SCqoy.puls-noColPadding.positioner-container.Positioner_root__N1nSO"
      ],
      "style": null,
      "blocks": [
        "cards-editorial"
      ],
      "defaultContent": []
    }
  ]
};

const parsers = {
  'hero-split': heroSplitParser,
  'cards-product-slider': cardsProductSliderParser,
  'columns-media-text': columnsMediaTextParser,
  'cards-category': cardsCategoryParser,
  'cards-editorial': cardsEditorialParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    // a URL ending in "/" is a folder page: /gb/fashion/ -> /gb/fashion/index
    const { pathname } = new URL(params.originalURL);
    const rawPath = (pathname.endsWith('/') ? `${pathname}index` : pathname).replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
