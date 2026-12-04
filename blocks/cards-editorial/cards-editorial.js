import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Editorial cards: one card per row (image cell, text cell with heading, paragraph
 * and an optional text link). A paragraph holding only a link renders as an
 * underlined uppercase text link.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-editorial-list';
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-editorial-card';
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      if (!cell.textContent.trim() && !cell.querySelector('picture, img')) {
        cell.remove();
      } else if (cell.querySelector('picture') && !cell.textContent.trim()) {
        cell.className = 'cards-editorial-image';
      } else {
        cell.className = 'cards-editorial-body';
      }
    });
    if (!li.children.length) return;

    li.querySelectorAll('.cards-editorial-body p').forEach((p) => {
      const a = p.querySelector('a[href]');
      if (a && p.textContent.trim() === a.textContent.trim()) {
        p.classList.remove('button-wrapper');
        p.classList.add('cards-editorial-cta');
        a.classList.remove('button', 'primary', 'secondary', 'accent');
      }
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '900' }]));
  });

  block.replaceChildren(ul);
}
