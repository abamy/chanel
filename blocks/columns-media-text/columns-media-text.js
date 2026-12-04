import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Media + text feature: each row has an image cell and a text cell. Cell order sets the
 * side the image is on (image first = image left). On mobile the image always stacks on top.
 * Text cell: optional eyebrow paragraph, heading, paragraph(s), text link.
 * @param {Element} block
 */
export default function decorate(block) {
  [...block.children].forEach((row) => {
    row.classList.add('columns-media-text-row');
    const cells = [...row.children];
    cells.forEach((cell) => {
      if (!cell.textContent.trim() && !cell.querySelector('picture, img')) {
        cell.remove();
        return;
      }
      if (cell.querySelector('picture') && !cell.textContent.trim()) {
        cell.classList.add('columns-media-text-image');
      } else {
        cell.classList.add('columns-media-text-text');
      }
    });

    const remaining = [...row.children];
    const imageIndex = remaining.findIndex((c) => c.classList.contains('columns-media-text-image'));
    if (imageIndex === -1 || remaining.length < 2) {
      row.classList.add('is-single');
    } else {
      row.classList.add(imageIndex === 0 ? 'is-image-first' : 'is-image-last');
    }

    remaining.filter((c) => c.classList.contains('columns-media-text-text')).forEach((text) => {
      const heading = text.querySelector('h1, h2, h3, h4, h5, h6');
      if (heading) {
        const prev = heading.previousElementSibling;
        if (prev && prev.tagName === 'P' && !prev.querySelector('a')) {
          prev.classList.add('columns-media-text-eyebrow');
        }
      }
      // CTA: a paragraph holding only a link renders as an underlined text link
      text.querySelectorAll('p').forEach((p) => {
        const a = p.querySelector('a[href]');
        if (a && p.textContent.trim() === a.textContent.trim()) {
          p.classList.remove('button-wrapper');
          p.classList.add('columns-media-text-cta');
          a.classList.remove('button', 'primary', 'secondary', 'accent');
        }
      });
      // a short closing label with no link (e.g. "Discover") renders like the CTA text link
      const paras = [...text.querySelectorAll('p')];
      const last = paras[paras.length - 1];
      const label = last ? last.textContent.trim() : '';
      if (last && heading && paras.length > 1 && !last.querySelector('a, picture')
        && !last.classList.contains('columns-media-text-eyebrow')
        && label && label.length <= 24 && !/[.!?:]$/.test(label)
        && heading.compareDocumentPosition(last) === Node.DOCUMENT_POSITION_FOLLOWING) {
        last.classList.add('columns-media-text-cta');
        const span = document.createElement('span');
        span.className = 'columns-media-text-cta-label';
        span.append(...last.childNodes);
        last.append(span);
      }
    });
  });

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '900' }]));
  });
}
