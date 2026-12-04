import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Full-bleed hero: background image row (desktop picture, optional mobile picture)
 * plus a content row (eyebrow paragraph, heading, optional CTA link).
 * The CTA link is stretched so the whole hero is clickable.
 * @param {Element} block
 */
export default function decorate(block) {
  const media = document.createElement('div');
  media.className = 'hero-fullbleed-media';
  const content = document.createElement('div');
  content.className = 'hero-fullbleed-content';

  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      // pictures anywhere in the block become background media
      cell.querySelectorAll('picture').forEach((pic) => {
        const parent = pic.parentElement;
        media.append(pic);
        if (parent && parent !== cell && parent.tagName === 'P' && !parent.textContent.trim()) {
          parent.remove();
        }
      });
      content.append(...cell.childNodes);
    });
  });

  // drop whitespace-only text nodes and empty paragraphs left behind
  [...content.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
    else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'P'
      && !node.textContent.trim() && !node.children.length) node.remove();
  });

  let pics = [...media.querySelectorAll('picture')];
  pics.slice(2).forEach((pic) => pic.remove());
  pics = pics.slice(0, 2);
  if (pics[0]) pics[0].classList.add('hero-fullbleed-image-desktop');
  if (pics[1]) {
    pics[1].classList.add('hero-fullbleed-image-mobile');
    block.classList.add('has-mobile-image');
  }

  media.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const picture = img.closest('picture');
    const optimized = createOptimizedPicture(img.src, img.alt, true, [{ width: '2000' }]);
    optimized.className = picture.className;
    picture.replaceWith(optimized);
  });
  media.querySelectorAll('img').forEach((img) => {
    img.loading = 'eager';
  });

  // eyebrow: a link-free paragraph directly before the heading
  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    const prev = heading.previousElementSibling;
    if (prev && prev.tagName === 'P' && !prev.querySelector('a')) {
      prev.classList.add('hero-fullbleed-eyebrow');
    }
  }

  // CTA: last link, stretched to make the whole hero clickable
  const links = [...content.querySelectorAll('a[href]')];
  const cta = links[links.length - 1];
  if (cta) {
    cta.classList.add('hero-fullbleed-cta');
    const wrap = cta.closest('p');
    if (wrap) wrap.classList.add('hero-fullbleed-cta-wrapper');
    block.classList.add('is-linked');
  }

  if (pics.length) {
    block.replaceChildren(media, content);
  } else {
    block.replaceChildren(content);
    block.classList.add('no-image');
  }
}
