/*
 * Footer block: builds the site footer from the footer fragment (footer.plain.html).
 *
 * Fragment shape (all copy lives in the fragment, this file only reads it):
 *   section 1: sub-footer groups, each starting with an <h2>. A paragraph that is a single link
 *              (optionally followed by <em>label</em>) becomes a one-field form: the link
 *              text is the field label, the href the form action ("#..." = no endpoint),
 *              <em> the submit label.
 *   section 2: brand logo  -> <p><a><img></a></p>
 *   section 3: link columns -> <h3> + <ul> pairs
 *   section 4: utility row -> <p>toggle label</p>,
 *              <p>locale label <a href="#locale">current</a></p>,
 *              <ul> social links (a nested <ul> turns an icon into a small chooser)
 *   section 5: locale dialog copy -> <h2>, <p>, <h3>, <ul> of locations, <p>submit label</p>
 */

async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  return { doc, base: resp.url };
}

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.forEach((c) => c && node.append(c));
  return node;
}

function resolveImages(root, base) {
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, base).href;
    img.loading = 'lazy';
  });
}

/** Interface icons ship with the code (icons/chanel-*.svg), not with the content. */
function icon(base, name) {
  const img = el('img', 'footer-icon');
  img.src = `${window.hlx?.codeBasePath || ''}/icons/chanel-${name}`;
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  return img;
}

/** Splits a section into groups, each starting at a heading of the given tag. */
function groupsBy(section, tag) {
  const groups = [];
  [...section.children].forEach((child) => {
    if (child.tagName === tag || !groups.length) groups.push([]);
    groups[groups.length - 1].push(child);
  });
  return groups;
}

function buildFieldForm(p, base, index) {
  const a = p.querySelector('a');
  const submitLabel = p.querySelector('em')?.textContent.trim();
  const label = a.textContent.trim();
  const action = a.getAttribute('href') || '';
  const isEmail = /e-?mail/i.test(label);
  const form = el('form', 'footer-form');
  form.noValidate = true;
  if (!action.startsWith('#')) {
    form.action = action;
    form.method = 'get';
  }
  const id = `footer-field-${index}`;
  const field = el('div', 'footer-field');
  const lab = el('label', 'footer-field-label');
  lab.htmlFor = id;
  lab.textContent = label;
  const input = el('input', 'footer-field-input');
  input.id = id;
  input.type = isEmail ? 'email' : 'text';
  input.name = isEmail ? 'email' : 'q';
  input.autocomplete = isEmail ? 'email' : 'off';
  const sync = () => field.classList.toggle('is-filled', !!input.value);
  input.addEventListener('input', sync);
  input.addEventListener('focus', () => field.classList.add('is-focused'));
  input.addEventListener('blur', () => field.classList.remove('is-focused'));
  field.append(lab, input);
  if (!isEmail) {
    const clear = el('button', 'footer-field-clear', [icon(base, 'footer-icon-0.svg')]);
    clear.type = 'button';
    clear.setAttribute('aria-label', `Clear ${label}`);
    clear.addEventListener('click', () => {
      input.value = '';
      sync();
      input.focus();
    });
    field.append(clear);
  }
  const submit = el('button', 'footer-field-submit');
  submit.type = 'submit';
  if (submitLabel) {
    submit.append(el('span', '', [document.createTextNode(submitLabel)]), icon(base, 'footer-icon-3.svg'));
  } else {
    submit.setAttribute('aria-label', label);
    submit.append(icon(base, 'footer-icon-1.svg'));
  }
  field.append(submit);
  form.append(field);
  if (!isEmail) {
    const geo = el('button', 'footer-field-geo', [icon(base, 'footer-icon-2.svg')]);
    geo.type = 'button';
    geo.setAttribute('aria-label', 'Find your closest boutique');
    geo.addEventListener('click', () => { if (form.action) window.location.href = form.action; });
    form.append(geo);
  }
  form.addEventListener('submit', (e) => {
    if (action.startsWith('#') || !input.value.trim()) e.preventDefault();
  });
  return form;
}

function buildSubfooter(section, base) {
  const wrap = el('div', 'footer-sub');
  const row = el('div', 'footer-sub-inner');
  groupsBy(section, 'H2').forEach((group, gi) => {
    const col = el('div', 'footer-sub-col');
    group.forEach((child) => {
      if (child.tagName === 'H2') {
        child.className = 'footer-sub-heading';
        col.append(child);
        return;
      }
      const onlyLink = child.tagName === 'P' && child.querySelector('a')
        && child.firstElementChild === child.querySelector('a')
        && child.childNodes[0] === child.querySelector('a');
      if (onlyLink) col.append(buildFieldForm(child, base, gi));
      else {
        child.classList.add('footer-sub-text');
        col.append(child);
      }
    });
    row.append(col);
  });
  wrap.append(row);
  return wrap;
}

function buildColumns(section) {
  const grid = el('div', 'footer-columns');
  groupsBy(section, 'H3').forEach((group) => {
    const col = el('div', 'footer-column');
    group.forEach((child) => {
      if (child.tagName === 'H3') child.className = 'footer-column-heading';
      col.append(child);
    });
    grid.append(col);
  });
  return grid;
}

function buildLocaleDialog(section, base) {
  const dialog = el('dialog', 'footer-locale-dialog');
  if (!section) return dialog;
  const close = el('button', 'footer-locale-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close change location and language');
  close.addEventListener('click', () => dialog.close());
  const body = el('div', 'footer-locale-body');
  const links = [...section.querySelectorAll('ul a')];
  const submitText = section.querySelector('ul ~ p')?.textContent.trim();
  [...section.children].forEach((child) => {
    if (child.tagName === 'UL' || child === section.querySelector('ul ~ p')) return;
    body.append(child);
  });
  const sel = el('select', 'footer-locale-select');
  sel.setAttribute('aria-label', section.querySelector('h3')?.textContent.trim() || 'Location');
  links.forEach((a) => {
    const opt = el('option');
    opt.value = a.getAttribute('href');
    opt.textContent = a.textContent.trim();
    sel.append(opt);
  });
  const selWrap = el('div', 'footer-locale-select-wrap', [sel, icon(base, 'icon-chevron-down.svg')]);
  const go = el('button', 'footer-locale-submit');
  go.type = 'button';
  go.textContent = submitText || '';
  go.addEventListener('click', () => { window.location.href = sel.value; });
  body.append(selWrap, go);
  dialog.append(close, body);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  return dialog;
}

function buildUtility(section, base, dialog) {
  const util = el('div', 'footer-utility');
  const [toggleP, localeP] = section.querySelectorAll(':scope > p');
  if (toggleP) {
    const btn = el('button', 'footer-contrast');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', document.body.classList.contains('high-contrast') ? 'true' : 'false');
    btn.append(el('span', 'footer-contrast-label', [document.createTextNode(toggleP.textContent.trim())]), el('span', 'footer-contrast-switch', [el('span', 'footer-contrast-handle')]));
    btn.addEventListener('click', () => {
      const on = document.body.classList.toggle('high-contrast');
      document.querySelectorAll('.footer-contrast, .nav-action-toggle').forEach((b) => b.setAttribute('aria-pressed', on ? 'true' : 'false'));
    });
    util.append(btn);
  }
  const bottom = el('div', 'footer-bottom');
  if (localeP) {
    const a = localeP.querySelector('a');
    const desc = el('span', 'footer-locale-desc');
    desc.textContent = [...localeP.childNodes].filter((n) => n !== a).map((n) => n.textContent).join('').trim();
    const btn = el('button', 'footer-locale-button');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.append(desc, el('span', 'footer-locale-current', [document.createTextNode(a ? a.textContent.trim() : '')]), icon(base, 'icon-chevron-down.svg'));
    btn.addEventListener('click', () => dialog.showModal());
    bottom.append(btn);
  }
  const social = section.querySelector(':scope > ul');
  if (social) {
    social.className = 'footer-social';
    social.querySelectorAll(':scope > li').forEach((li) => {
      const sub = li.querySelector(':scope > ul');
      // Document Authoring wraps a list item's link in a paragraph: unwrap it
      const wrapped = li.querySelector(':scope > p > a');
      if (wrapped && !li.querySelector(':scope > a')) wrapped.parentElement.replaceWith(wrapped);
      const a = li.querySelector(':scope > a');
      if (a) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', a.querySelector('img')?.alt || a.textContent.trim());
      }
      if (sub && a) {
        sub.className = 'footer-social-menu';
        sub.querySelectorAll('a').forEach((s) => {
          s.target = '_blank';
          s.rel = 'noopener noreferrer';
        });
        // chooser icons are added the first time it opens (as on the source)
        const addIcons = () => {
          if (sub.dataset.ready) return;
          sub.dataset.ready = 'true';
          sub.querySelectorAll('a').forEach((s) => s.prepend(icon(base, 'social-instagram.svg')));
        };
        li.classList.add('has-menu');
        a.setAttribute('aria-expanded', 'false');
        a.addEventListener('click', (e) => {
          e.preventDefault();
          addIcons();
          const open = li.classList.toggle('is-open');
          a.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('click', (e) => {
          if (!li.contains(e.target) && li.classList.contains('is-open')) {
            li.classList.remove('is-open');
            a.setAttribute('aria-expanded', 'false');
          }
        });
      }
    });
    bottom.append(social);
  }
  util.append(bottom);
  return util;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fetched = await fetchFooter();
  if (!fetched) return;
  const { doc, base } = fetched;
  resolveImages(doc.body, base);
  const [subSec, logoSec, colsSec, utilSec, localeSec] = [...doc.body.children];

  block.textContent = '';
  const dialog = buildLocaleDialog(localeSec, base);
  if (subSec) block.append(buildSubfooter(subSec, base));

  // the main panel is fixed behind the page and revealed by a spacer of the same height
  const main = el('div', 'footer-main');
  if (logoSec) {
    const logo = el('div', 'footer-logo');
    [...logoSec.children].forEach((c) => logo.append(c));
    main.append(logo);
  }
  const content = el('div', 'footer-content');
  if (colsSec) content.append(buildColumns(colsSec));
  if (utilSec) content.append(buildUtility(utilSec, base, dialog));
  main.append(content);
  const spacer = el('div', 'footer-reveal-spacer');
  spacer.setAttribute('aria-hidden', 'true');
  block.append(spacer, main, dialog);

  // only show the fixed panel while the spacer is on screen (it would otherwise peek through)
  const observer = new IntersectionObserver(([entry]) => {
    main.classList.toggle('is-visible', entry.isIntersecting);
  });
  observer.observe(spacer);
}
