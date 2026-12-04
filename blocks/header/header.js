/*
 * Header block: builds the site header from the nav fragment (nav.plain.html).
 *
 * Fragment shape (all copy lives in the fragment, this file only reads it):
 *   section 1: brand  -> <p><a><img logo></a></p>
 *   section 2: tools  -> <ul> of icon links; an href of "#search" opens the search overlay
 *   section 3: menu   -> [<p>group label</p>] <ul> of top-level items (one list per group).
 *                        An item with a nested <ul> opens a panel:
 *                        <li><a>Label</a> [<p>banner</p>] <ul>
 *                          <li> feature column: <p><a><img></a></p><p><a>link</a></p>... </li>
 *                          <li> link column: <h3>group</h3><ul><li>link [desc]</li></ul> ... </li>
 *                        </ul></li>
 *   section 4: mobile-only action links (shown at the bottom of the mobile drawer);
 *              an href of "#high-contrast" toggles the high-contrast mode
 */

const isDesktop = window.matchMedia('(width >= 1200px)');

/**
 * Fetches the nav fragment: /content first (local preview), then the site root (DA/EDS).
 * @returns {Promise<{doc: Document, base: string}|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  return { doc, base: resp.url };
}

/**
 * Makes fragment image paths absolute (they are relative to the fragment, not the page).
 * @param {Element} root
 * @param {string} base
 */
function resolveImages(root, base) {
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, base).href;
    img.loading = 'lazy';
  });
}

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.forEach((c) => c && node.append(c));
  return node;
}

function closeAllPanels(nav, except = null) {
  nav.querySelectorAll('.nav-item.is-open').forEach((item) => {
    if (item === except) return;
    item.classList.remove('is-open');
    const trigger = item.querySelector('.nav-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  });
  if (!nav.querySelector('.nav-item.is-open')) nav.classList.remove('has-open-panel');
}

function openPanel(nav, item) {
  closeAllPanels(nav, item);
  item.classList.add('is-open');
  item.querySelector('.nav-trigger').setAttribute('aria-expanded', 'true');
  nav.classList.add('has-open-panel');
}

/**
 * Builds a megamenu panel from the fragment's nested list.
 * @param {Element} li top-level fragment item
 * @param {string} label trigger label
 * @returns {Element}
 */
function buildPanel(li, label) {
  const panel = el('div', 'nav-panel');
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', label);
  const inner = el('div', 'nav-panel-inner');

  const head = el('div', 'nav-panel-head');
  const back = el('button', 'nav-panel-back');
  back.type = 'button';
  back.setAttribute('aria-label', 'Go back to main navigation');
  const title = el('p', 'nav-panel-title');
  title.textContent = label;
  head.append(back, title);
  inner.append(head);

  const top = el('div', 'nav-panel-top');
  const banner = li.querySelector(':scope > p');
  if (banner) {
    banner.className = 'nav-panel-banner';
    top.append(banner);
  }
  const close = el('button', 'nav-panel-close');
  close.type = 'button';
  close.setAttribute('aria-label', `Close ${label} navigation`);
  top.append(close);
  inner.append(top);

  const grid = el('div', 'nav-panel-grid');
  const columns = [...li.querySelectorAll(':scope > ul > li')];
  columns.forEach((col, i) => {
    const column = el('div', 'nav-panel-col');
    if (i === 0 && !col.querySelector('h3')) column.classList.add('nav-panel-feature');
    [...col.children].forEach((child) => column.append(child));
    column.querySelectorAll('h3').forEach((h, hi) => { if (hi > 0) h.classList.add('nav-panel-group-next'); });
    column.querySelectorAll('li').forEach((entry) => {
      const paras = entry.querySelectorAll(':scope > p');
      if (paras.length > 1) paras[paras.length - 1].className = 'nav-panel-desc';
      const link = entry.querySelector('a');
      if (link && link.querySelector('img')) {
        entry.classList.add(link.textContent.trim() ? 'has-icon' : 'has-logo');
      }
    });
    if (column.classList.contains('nav-panel-feature')) {
      column.querySelectorAll(':scope > p').forEach((p) => {
        p.classList.add(p.querySelector('img') ? 'nav-feature-media' : 'nav-feature-link');
      });
    }
    grid.append(column);
  });
  grid.style.setProperty('--nav-cols', Math.max(columns.length - 1, 1));
  inner.append(grid);
  panel.append(inner);
  return panel;
}

/**
 * Builds the full-screen search overlay (controls are created here, not in the fragment).
 * @param {Element} nav
 * @returns {{overlay: Element, open: Function}}
 */
function buildSearch(nav) {
  const overlay = el('div', 'nav-search');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Search');
  overlay.hidden = true;
  const form = el('form', 'nav-search-form');
  form.action = '/gb/search/';
  form.method = 'get';
  form.setAttribute('role', 'search');
  const input = el('input', 'nav-search-input');
  input.type = 'search';
  input.name = 'q';
  input.placeholder = 'Search';
  input.setAttribute('aria-label', 'Search');
  input.autocomplete = 'off';
  const submit = el('button', 'nav-search-submit');
  submit.type = 'submit';
  submit.setAttribute('aria-label', 'Submit search');
  form.append(input, submit);
  const close = el('button', 'nav-search-close');
  close.type = 'button';
  close.textContent = 'Close';
  overlay.append(close, form);

  const hide = () => {
    overlay.hidden = true;
    document.body.classList.remove('nav-search-open');
  };
  const open = () => {
    closeAllPanels(nav);
    overlay.hidden = false;
    document.body.classList.add('nav-search-open');
    input.focus();
  };
  close.addEventListener('click', hide);
  overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  return { overlay, open, hide };
}

function toggleMobileMenu(nav, force = null) {
  const expanded = force !== null ? force : nav.getAttribute('aria-expanded') !== 'true';
  nav.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  nav.closest('header')?.classList.toggle('nav-open', expanded && !isDesktop.matches);
  const btn = nav.querySelector('.nav-hamburger');
  if (btn) btn.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  document.body.classList.toggle('nav-menu-open', expanded && !isDesktop.matches);
  if (!expanded) closeAllPanels(nav);
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fetched = await fetchNav();
  if (!fetched) return;
  const { doc, base } = fetched;
  resolveImages(doc.body, base);
  const [brandSec, toolsSec, menuSec, mobileSec] = [...doc.body.children];

  block.textContent = '';
  const nav = el('nav', 'nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');

  // top bar: hamburger (mobile), centred logo, tools
  const topbar = el('div', 'nav-topbar');
  const hamburger = el('button', 'nav-hamburger', [el('span', 'nav-hamburger-icon')]);
  hamburger.type = 'button';
  hamburger.setAttribute('aria-controls', 'nav-menu');
  hamburger.setAttribute('aria-label', 'Open navigation');
  const brand = el('div', 'nav-brand');
  const brandLink = brandSec && brandSec.querySelector('a');
  if (brandLink) {
    brandLink.className = 'nav-logo';
    brandLink.setAttribute('aria-label', brandLink.querySelector('img')?.alt || 'Home');
    brand.append(brandLink);
  }
  const tools = el('ul', 'nav-tools');
  const search = buildSearch(nav);
  if (toolsSec) {
    toolsSec.querySelectorAll('li').forEach((li) => {
      const a = li.querySelector('a');
      if (!a) return;
      const label = a.textContent.trim() || a.querySelector('img')?.alt || '';
      a.title = label;
      [...a.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const span = el('span', 'nav-tool-label');
          span.textContent = node.textContent.trim();
          node.replaceWith(span);
        }
      });
      const item = el('li', 'nav-tool');
      if (a.getAttribute('href') === '#search') {
        a.setAttribute('role', 'button');
        a.addEventListener('click', (e) => { e.preventDefault(); search.open(); });
        item.classList.add('nav-tool-search');
      }
      item.append(a);
      tools.append(item);
    });
  }
  topbar.append(hamburger, brand, tools);

  // menu row + panels
  const menu = el('div', 'nav-menu');
  menu.id = 'nav-menu';
  const menuClose = el('button', 'nav-menu-close');
  menuClose.type = 'button';
  menuClose.setAttribute('aria-label', 'Close navigation');
  menu.append(menuClose);
  const list = el('ul', 'nav-list');
  const topItems = menuSec ? [...menuSec.querySelectorAll(':scope > ul > li')] : [];
  const groupLists = menuSec ? [...menuSec.querySelectorAll(':scope > ul')] : [];
  topItems.forEach((li, index) => {
    // Document Authoring wraps a list item's link in a paragraph: <li><p><a>…</a></p>…
    let a = li.querySelector(':scope > a');
    if (!a) {
      const wrap = li.querySelector(':scope > p:first-child');
      a = wrap && wrap.children.length === 1 ? wrap.querySelector(':scope > a') : null;
      if (a) wrap.replaceWith(a);
    }
    if (!a) return;
    const groupList = li.parentElement;
    const groupIndex = groupLists.indexOf(groupList);
    if (li === groupList.firstElementChild) {
      const labelEl = groupList.previousElementSibling;
      const groupLabel = el('li', 'nav-group-label');
      groupLabel.setAttribute('aria-hidden', 'true');
      if (labelEl && labelEl.tagName === 'P') groupLabel.textContent = labelEl.textContent.trim();
      if (groupIndex === 0) groupLabel.classList.add('is-first');
      if (groupIndex === groupLists.length - 1 && groupLists.length > 1) groupLabel.classList.add('is-last');
      list.append(groupLabel);
    }
    const item = el('li', 'nav-item');
    if (index === topItems.length - 1 && topItems.length > 1) item.classList.add('nav-item-last');
    a.className = 'nav-trigger';
    item.append(a);
    if (li.querySelector(':scope > ul')) {
      const label = a.textContent.trim();
      const panel = buildPanel(li, label);
      item.classList.add('has-panel');
      a.setAttribute('aria-expanded', 'false');
      a.setAttribute('aria-haspopup', 'true');
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (item.classList.contains('is-open')) closeAllPanels(nav);
        else openPanel(nav, item);
      });
      panel.querySelector('.nav-panel-close').addEventListener('click', () => {
        closeAllPanels(nav);
        if (isDesktop.matches) a.focus();
        else toggleMobileMenu(nav, false);
      });
      panel.querySelector('.nav-panel-back').addEventListener('click', () => {
        closeAllPanels(nav);
        a.focus();
      });
      item.append(panel);
    }
    list.append(item);
  });
  menu.append(list);

  // mobile-only actions (bottom of the drawer)
  if (mobileSec) {
    const actions = el('ul', 'nav-actions');
    mobileSec.querySelectorAll('li').forEach((li) => {
      const a = li.querySelector('a');
      if (!a) return;
      const item = el('li', 'nav-action');
      if (a.getAttribute('href') === '#high-contrast') {
        const btn = el('button', 'nav-action-toggle');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', document.body.classList.contains('high-contrast') ? 'true' : 'false');
        while (a.firstChild) btn.append(a.firstChild);
        btn.addEventListener('click', () => {
          const on = document.body.classList.toggle('high-contrast');
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        item.append(btn);
      } else {
        item.append(a);
      }
      actions.append(item);
    });
    nav.append(topbar, menu, actions);
  } else {
    nav.append(topbar, menu);
  }

  const backdrop = el('div', 'nav-backdrop');
  backdrop.addEventListener('click', () => toggleMobileMenu(nav, false));
  nav.append(backdrop);

  hamburger.addEventListener('click', () => toggleMobileMenu(nav));
  menuClose.addEventListener('click', () => toggleMobileMenu(nav, false));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (nav.querySelector('.nav-item.is-open')) closeAllPanels(nav);
    else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') toggleMobileMenu(nav, false);
  });

  // reset state when crossing the desktop breakpoint
  nav.setAttribute('aria-expanded', 'false');
  isDesktop.addEventListener('change', () => {
    closeAllPanels(nav);
    toggleMobileMenu(nav, false);
    search.hide();
  });

  const wrapper = el('div', 'nav-wrapper', [nav]);
  block.append(wrapper, search.overlay);
}
