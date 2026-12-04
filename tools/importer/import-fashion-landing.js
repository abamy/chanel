/* eslint-disable */
/* global WebImporter */

import heroFullbleedParser from './parsers/hero-fullbleed.js';
import cleanupTransformer from './transformers/chanel-cleanup.js';
import sectionsTransformer from './transformers/chanel-sections.js';

const PAGE_TEMPLATE = {
  "name": "fashion-landing",
  "urls": [
    "https://www.chanel.com/gb/fashion/"
  ],
  "representativeUrl": "https://www.chanel.com/gb/fashion/",
  "description": "CHANEL UK category landing page (Fashion): stacked campaign/editorial content groups",
  "blocks": [
    {
      "name": "hero-fullbleed",
      "instances": [
        ".fs-media-image"
      ]
    }
  ],
  "urlPattern": "/gb/fashion/",
  "sections": [
    {
      "id": "rc1",
      "name": "Hero - M\u00e9tiers d'art 2027 Show",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(2)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(2)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc2",
      "name": "Hero - Cruise 2026/27 Collection In boutiques",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(3)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(3)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc3",
      "name": "Hero - COCO NEIGE 2026 Collection In boutiques",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(4)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(4)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc4",
      "name": "Hero - Spring Summer 2027 Show",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(5)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(5)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc5",
      "name": "Hero - Fall Winter 2026 Collection In boutiques",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(6)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(6)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc6",
      "name": "Hero - FALL WINTER 2026 PRE-COLLECTION In boutiques",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(7)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(7)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc7",
      "name": "Hero - Fall Winter 2026 Haute Couture Show",
      "selector": [
        "#fs-app > .fs-container--group:nth-of-type(8)",
        "#fs-app > div.fs-container.fs-container--group.fs-container--center:nth-of-type(8)"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    },
    {
      "id": "rc8",
      "name": "Hero - Spring Summer 2026 Haute Couture Show",
      "selector": [
        "#fs-app > .fs-media-image",
        "#fs-app > div.fs-media-image.fs-media-image--none"
      ],
      "style": null,
      "blocks": [
        "hero-fullbleed"
      ],
      "defaultContent": []
    }
  ]
};

const parsers = { 'hero-fullbleed': heroFullbleedParser };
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
