import { createOptimizedPicture } from '../../scripts/aem.js';

const PRICE_RE = /^(?:[£$€¥]\s?\d|\d[\d.,\s]*\s?(?:[£$€¥]|eur|gbp|usd)\b)/i;

/**
 * Tags the parts of a product card body: badge, product name, subtitle, price, extra links.
 * Commerce-only content (add to bag, wishlist) is not supported; any extra link is a plain link.
 * @param {Element} body
 * @returns {HTMLAnchorElement|null} the product link
 */
function decorateBody(body) {
  const children = [...body.children];
  let title = children.find((el) => /^H[1-6]$/.test(el.tagName));
  if (!title) {
    title = children.find((el) => el.tagName === 'P' && el.querySelector('a[href]')
      && el.textContent.trim() === el.querySelector('a[href]').textContent.trim());
  }
  if (!title) title = children.find((el) => el.textContent.trim());
  if (!title) return null;
  title.classList.add('cards-product-slider-name');

  const titleIndex = children.indexOf(title);
  children.forEach((el, i) => {
    if (el === title || !el.textContent.trim()) return;
    if (i < titleIndex) {
      el.classList.add('cards-product-slider-badge');
    } else if (el.querySelector('a[href]')) {
      el.classList.add('cards-product-slider-link');
    } else if (PRICE_RE.test(el.textContent.trim())) {
      el.classList.add('cards-product-slider-price');
    } else {
      el.classList.add('cards-product-slider-subtitle');
    }
  });

  // remove any button styling the author applied; links stay plain text links
  body.querySelectorAll('a.button').forEach((a) => a.classList.remove('button', 'primary', 'secondary', 'accent'));
  body.querySelectorAll('p.button-wrapper').forEach((p) => p.classList.remove('button-wrapper'));

  return title.querySelector('a[href]');
}

function buildControls(block, track) {
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'cards-product-slider-prev';
  prev.setAttribute('aria-label', 'Previous products');

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'cards-product-slider-next';
  next.setAttribute('aria-label', 'Next products');

  const pager = document.createElement('p');
  pager.className = 'cards-product-slider-pager';
  pager.setAttribute('aria-live', 'polite');
  const current = document.createElement('span');
  current.className = 'cards-product-slider-current';
  const total = document.createElement('span');
  total.className = 'cards-product-slider-total';
  const separator = document.createElement('span');
  separator.className = 'cards-product-slider-separator';
  separator.setAttribute('aria-hidden', 'true');
  separator.textContent = '/';
  const of = document.createElement('span');
  of.className = 'cards-product-slider-sr-only';
  of.textContent = ' of ';
  pager.append(current, of, separator, total);

  const items = () => [...track.children];

  const perView = () => {
    const value = parseInt(getComputedStyle(block).getPropertyValue('--cards-per-view'), 10);
    return Number.isNaN(value) || value < 1 ? 1 : value;
  };

  const pageCount = () => Math.max(1, Math.ceil(items().length / perView()));

  const pageStep = () => {
    const list = items();
    const n = perView();
    if (list.length > n) return list[n].offsetLeft - list[0].offsetLeft;
    return track.clientWidth;
  };

  const currentPage = () => {
    const max = track.scrollWidth - track.clientWidth;
    const pages = pageCount();
    if (max <= 1) return 1;
    if (track.scrollLeft >= max - 2) return pages;
    const step = pageStep() || 1;
    return Math.min(pages, Math.round(track.scrollLeft / step) + 1);
  };

  const update = () => {
    const pages = pageCount();
    const page = currentPage();
    current.textContent = page;
    total.textContent = pages;
    prev.disabled = page <= 1;
    next.disabled = page >= pages;
    block.classList.toggle('is-single-page', pages <= 1);
  };

  const goTo = (page) => {
    const list = items();
    const pages = pageCount();
    const target = Math.min(Math.max(page, 1), pages);
    const item = list[(target - 1) * perView()];
    if (!item) return;
    track.scrollTo({ left: item.offsetLeft - list[0].offsetLeft, behavior: 'smooth' });
  };

  prev.addEventListener('click', () => goTo(currentPage() - 1));
  next.addEventListener('click', () => goTo(currentPage() + 1));

  let ticking = false;
  const schedule = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };
  track.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(track);

  update();
  return { prev, next, pager };
}

/**
 * Product slider: one product card per row (image cell, text cell with optional badge,
 * linked product name, subtitle and price). Renders a horizontal scroll-snap track with
 * previous/next arrows and an "x / n" pager. Cards per view come from --cards-per-view.
 * @param {Element} block
 */
export default function decorate(block) {
  const track = document.createElement('ul');
  track.className = 'cards-product-slider-track';
  track.tabIndex = 0;

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-product-slider-card';
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      if (!cell.textContent.trim() && !cell.querySelector('picture, img')) {
        cell.remove();
      } else if (cell.querySelector('picture') && !cell.textContent.trim()) {
        cell.className = 'cards-product-slider-image';
      } else {
        cell.className = 'cards-product-slider-body';
      }
    });
    if (!li.children.length) return;

    const body = li.querySelector('.cards-product-slider-body');
    const link = body ? decorateBody(body) : null;
    if (link) {
      link.classList.add('cards-product-slider-name-link');
      li.classList.add('is-linked');
    }
    track.append(li);
  });

  track.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '500' }]));
  });

  const label = block.closest('.section')?.querySelector('.default-content-wrapper :is(h2, h3)');
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', label ? label.textContent.trim() : 'Products');

  const viewport = document.createElement('div');
  viewport.className = 'cards-product-slider-viewport';
  viewport.append(track);
  block.replaceChildren(viewport);

  const { prev, next, pager } = buildControls(block, track);
  block.append(prev, next, pager);
}
