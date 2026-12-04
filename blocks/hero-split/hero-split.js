import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Split hero: one art-directed desktop image with the text panel overlaid on its
 * right half; on mobile an optional second (portrait) image with the text stacked below.
 * Rows: image row (desktop picture, optional mobile picture), content row
 * (optional eyebrow, heading, optional paragraph, CTA link). Cells may be merged or missing.
 * @param {Element} block
 */
export default function decorate(block) {
  const media = document.createElement('div');
  media.className = 'hero-split-media';
  const content = document.createElement('div');
  content.className = 'hero-split-content';

  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      cell.querySelectorAll('picture').forEach((pic) => {
        const parent = pic.parentElement;
        media.append(pic);
        if (parent && parent !== cell && parent.tagName === 'P' && !parent.textContent.trim()
          && !parent.children.length) {
          parent.remove();
        }
      });
      content.append(...cell.childNodes);
    });
  });

  // drop whitespace-only text nodes and empty paragraphs
  [...content.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
    else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'P'
      && !node.textContent.trim() && !node.children.length) node.remove();
  });

  const pics = [...media.querySelectorAll('picture')];
  pics.slice(2).forEach((pic) => pic.remove());
  if (pics[0]) pics[0].classList.add('hero-split-image-desktop');
  if (pics[1]) {
    pics[1].classList.add('hero-split-image-mobile');
    block.classList.add('has-mobile-image');
  }

  // eager-load only when the hero is in the first section (LCP candidate)
  const section = block.closest('.section');
  const eager = !section || !section.previousElementSibling;

  media.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const picture = img.closest('picture');
    const isMobile = picture.classList.contains('hero-split-image-mobile');
    const optimized = createOptimizedPicture(
      img.src,
      img.alt,
      eager,
      [{ width: isMobile ? '960' : '2400' }],
    );
    optimized.className = picture.className;
    picture.replaceWith(optimized);
  });
  media.querySelectorAll('img').forEach((img) => {
    img.loading = eager ? 'eager' : 'lazy';
  });

  // eyebrow: a link-free paragraph directly before the heading
  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    heading.classList.add('hero-split-title');
    const prev = heading.previousElementSibling;
    if (prev && prev.tagName === 'P' && !prev.querySelector('a')) {
      prev.classList.add('hero-split-eyebrow');
    }
  }

  // CTA: last link, rendered as an outlined button
  const links = [...content.querySelectorAll('a[href]')];
  const cta = links[links.length - 1];
  if (cta) {
    cta.classList.add('hero-split-cta');
    const wrap = cta.closest('p');
    if (wrap) wrap.classList.add('hero-split-cta-wrapper');
  }

  if (pics.length) {
    block.replaceChildren(media, content);
  } else {
    block.replaceChildren(content);
    block.classList.add('no-image');
  }
}
