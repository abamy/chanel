import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Category tiles: one tile per row (image cell, label cell holding one link).
 * The label link is stretched over the tile so the whole tile is clickable.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-category-card';
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      if (!cell.textContent.trim() && !cell.querySelector('picture, img')) {
        cell.remove();
      } else if (cell.querySelector('picture') && !cell.textContent.trim()) {
        cell.className = 'cards-category-image';
      } else {
        cell.className = 'cards-category-body';
      }
    });
    if (!li.children.length) return;

    // prefer the label link; fall back to a link wrapping the image
    const link = li.querySelector('.cards-category-body a[href]') || li.querySelector('a[href]');
    if (link) {
      link.classList.add('cards-category-link');
      link.classList.remove('button', 'primary', 'secondary', 'accent');
      link.closest('p')?.classList.remove('button-wrapper');
      li.classList.add('is-linked');
    }
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '500' }]));
  });

  block.replaceChildren(ul);
}
