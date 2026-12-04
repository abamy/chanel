/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-editorial (base block: cards).
 * Source: CHANEL puls two-up Push cards in an unnamed Container
 * ([data-blocktype="Container"]:not([data-subtype]) > ul[data-test="layout"]),
 * "GIVE WITH CARE, GIVE CHANEL" and "LES RENDEZ-VOUS CHANEL".
 *
 * Output table (2 columns), one row per <li> card in DOM order:
 *   [ picture | <h2>, paragraph(s), CTA <p><a></a></p> ]
 *
 * The first card's image sits inside an <h2 data-testid="image-wrapper">; only the
 * image is taken from it (it is not a heading).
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
  const pick = (srcset, max) => {
    const list = (srcset || '').split(/,\s+/).map((c) => {
      const [url, d] = c.trim().split(/\s+/);
      return { url, width: parseInt((d || '').replace(/w$/, ''), 10) || 0 };
    }).filter((c) => c.url);
    if (!list.length) return '';
    const capped = list.filter((c) => c.width && c.width <= max).sort((a, b) => b.width - a.width);
    return (capped[0] || list[0]).url;
  };

  const cards = [...element.querySelectorAll(':scope > li')];
  const items = cards.length ? cards : [...element.querySelectorAll('[data-subtype="Push"]')];

  const cells = [];
  items.forEach((card) => {
    // ---- image cell ----
    const img = card.querySelector('[data-blocktype="Image"] img') || card.querySelector('img');
    const imageCell = [];
    if (img) {
      const src = pick(img.getAttribute('srcset') || img.getAttribute('data-srcset'), 1920)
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

    // ---- text cell ----
    const textCell = [];
    [...card.querySelectorAll('[data-blocktype="Text"]')].forEach((tb) => {
      const heading = [...tb.querySelectorAll('h1, h2, h3, h4, h5, h6')]
        .find((h) => h.getAttribute('data-testid') !== 'image-wrapper');
      if (heading) {
        const text = clean(heading.textContent);
        if (text) {
          const h = document.createElement('h2');
          h.textContent = text;
          textCell.push(h);
        }
        return;
      }
      const paras = [...tb.querySelectorAll('p')];
      (paras.length ? paras : [tb]).forEach((srcP) => {
        const text = clean(srcP.textContent);
        if (!text) return;
        const p = document.createElement('p');
        p.textContent = text;
        textCell.push(p);
      });
    });

    const ctaBlock = card.querySelector('[data-blocktype="CTA"]');
    if (ctaBlock) {
      const link = ctaBlock.querySelector('a[href]');
      const labelEl = ctaBlock.querySelector('[data-testid="text"]') || link || ctaBlock;
      const label = clean(labelEl.textContent);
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
    }

    if (!imageCell.length && !textCell.length) return;
    cells.push([imageCell.length ? imageCell : '', textCell.length ? textCell : '']);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-editorial', cells });
  element.replaceWith(block);
}
