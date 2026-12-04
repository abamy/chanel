/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-category (base block: cards).
 * Source: CHANEL puls MediumPush tile list ([data-subtype="MediumPush"] ul[data-test="layout"]),
 * "Shop by category" (Women, Men, Les Exclusifs de CHANEL, Les Eaux de CHANEL).
 *
 * Output table (2 columns), one row per <li> tile in DOM order:
 *   [ picture | <p><a>label</a></p> ]
 * The source label is an H3 holding the link; it becomes a linked paragraph (block contract).
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

  const absolutize = (url) => {
    if (!url) return '';
    try { return new URL(url, 'https://www.chanel.com/').href; } catch (e) { return url; }
  };

  const relativize = (href) => {
    if (!href) return '';
    try {
      const u = new URL(href, 'https://www.chanel.com/');
      if (u.hostname === 'www.chanel.com' && u.pathname.startsWith('/gb/')) {
        return `${u.pathname}${u.search}${u.hash}`;
      }
      return u.href;
    } catch (e) { return href; }
  };

  // CHANEL image URLs contain commas: split candidates on comma + whitespace only.
  // Tiles are small (~250px): take the largest candidate up to 800w.
  const pick = (srcset, max) => {
    const list = (srcset || '').split(/,\s+/).map((c) => {
      const [url, d] = c.trim().split(/\s+/);
      return { url, width: parseInt((d || '').replace(/w$/, ''), 10) || 0 };
    }).filter((c) => c.url);
    if (!list.length) return '';
    const capped = list.filter((c) => c.width && c.width <= max).sort((a, b) => b.width - a.width);
    return (capped[0] || list[0]).url;
  };

  const tiles = [...element.querySelectorAll(':scope > li')];
  const items = tiles.length ? tiles : [...element.querySelectorAll('[data-subtype="Push"]')];

  const cells = [];
  items.forEach((tile) => {
    const img = tile.querySelector('[data-blocktype="Image"] img') || tile.querySelector('img');
    const imageCell = [];
    if (img) {
      const src = pick(img.getAttribute('srcset') || img.getAttribute('data-srcset'), 800)
        || img.getAttribute('src') || img.getAttribute('data-src');
      if (src) {
        const picture = document.createElement('picture');
        const pImg = document.createElement('img');
        pImg.src = absolutize(src);
        pImg.alt = img.getAttribute('alt') || '';
        picture.append(pImg);
        imageCell.push(picture);
      }
    }

    const textBlock = tile.querySelector('[data-blocktype="Text"]') || tile;
    const link = textBlock.querySelector('a[href]') || tile.querySelector('a[href]');
    const labelSrc = textBlock.querySelector('h1, h2, h3, h4, h5, h6, p') || link;
    const label = clean(labelSrc ? labelSrc.textContent : '');

    const textCell = [];
    if (label) {
      const p = document.createElement('p');
      if (link) {
        const a = document.createElement('a');
        a.href = relativize(link.getAttribute('href'));
        a.textContent = label;
        p.append(a);
      } else {
        p.textContent = label;
      }
      textCell.push(p);
    }

    if (!imageCell.length && !textCell.length) return;
    cells.push([imageCell.length ? imageCell : '', textCell.length ? textCell : '']);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-category', cells });
  element.replaceWith(block);
}
