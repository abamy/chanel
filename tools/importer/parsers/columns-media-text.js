/* eslint-disable */
/* global WebImporter */

/**
 * Parser for columns-media-text (base block: columns).
 * Source: CHANEL puls EditoPush container ([data-blocktype="Container"][data-subtype="EditoPush"],
 * /gb/fragrance/) and the same-layout Edito container ([data-subtype="Edito"], /gb/makeup/).
 *
 * Output table: one row, two cells in desktop visual order.
 *   text cell : optional eyebrow <p>, <h2>, paragraph(s), CTA <p><a></a></p>
 *   image cell: <picture>
 *
 * The DOM always has the text container first and the image container second; the
 * layout element's class "puls-md-flex-direction-row-reverse" flips them on desktop
 * (image left), so the cells are reversed in that case.
 *
 * The source puts the eyebrow inside the H2 (spans separated by <br>); it is split
 * out into its own paragraph. The CTA href comes from the CTA block's link or, when
 * the CTA is a <button>/<p> without href, from the H2's link. If neither has an href
 * (e.g. "PARIS – ST. MORITZ" opens a quick-view dialog), the label is kept as plain
 * text: no URL is invented.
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

  const brSegments = (el) => {
    const segs = [''];
    const walk = (node) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) segs[segs.length - 1] += n.textContent;
        else if (n.nodeType === 1 && n.tagName === 'BR') segs.push('');
        else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return segs.map(clean).filter(Boolean);
  };

  // ---- image cell ----
  const imageBlock = element.querySelector('[data-blocktype="Image"]');
  const imageCell = [];
  if (imageBlock) {
    const img = imageBlock.querySelector('img');
    const source = imageBlock.querySelector('picture source[media*="min-width"]');
    const src = (source && pick(source.getAttribute('srcset'), 1920))
      || (img && pick(img.getAttribute('srcset') || img.getAttribute('data-srcset'), 1920))
      || (img && (img.getAttribute('src') || img.getAttribute('data-src')));
    if (src) {
      const picture = document.createElement('picture');
      const pImg = document.createElement('img');
      pImg.src = absolutize(src);
      pImg.alt = (img && img.getAttribute('alt')) || '';
      picture.append(pImg);
      imageCell.push(picture);
    }
  }

  // ---- text cell ----
  const textCell = [];
  let headingHref = '';
  [...element.querySelectorAll('[data-blocktype="Text"]')].forEach((tb) => {
    const heading = tb.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading) {
      const hLink = heading.querySelector('a[href]');
      if (hLink && !headingHref) headingHref = hLink.getAttribute('href');
      const segs = brSegments(heading);
      if (!segs.length) return;
      // Eyebrow and title without a <br>: subtitle span then heading span. Split only
      // when the two spans hold the heading's whole text, so nothing is dropped.
      if (segs.length === 1) {
        const subEl = heading.querySelector('span[class*="Text_subtitle"]');
        const titleEl = heading.querySelector('span[class*="Text_heading"]');
        const sub = subEl ? clean(subEl.textContent) : '';
        const title = titleEl ? clean(titleEl.textContent) : '';
        if (sub && title && !subEl.contains(titleEl) && !titleEl.contains(subEl)
          && clean(`${sub} ${title}`) === segs[0]) {
          const p = document.createElement('p');
          p.textContent = sub;
          textCell.push(p);
          const h = document.createElement('h2');
          h.textContent = title;
          textCell.push(h);
          return;
        }
      }
      if (segs.length > 1) {
        const p = document.createElement('p');
        p.textContent = segs[0];
        textCell.push(p);
      }
      const h = document.createElement('h2');
      h.textContent = segs.length > 1 ? segs.slice(1).join(' ') : segs[0];
      textCell.push(h);
      return;
    }
    // Title styled as a heading but not marked up as one (e.g. "THE HOLIDAY MAKEUP
    // SELECTION" on /gb/makeup/: <div class="Text_subtitle"><p>&nbsp;</p><span
    // class="Text_heading2">…</span></div>). Any other text in the block is kept
    // as a paragraph before the heading.
    const headingSpan = tb.querySelector('[class*="Text_heading"]');
    const spanTitle = headingSpan ? clean(headingSpan.textContent) : '';
    if (spanTitle) {
      const rest = tb.cloneNode(true);
      rest.querySelectorAll('style, script').forEach((n) => n.remove());
      const restHeading = rest.querySelector('[class*="Text_heading"]');
      if (restHeading) restHeading.remove();
      const restText = clean(rest.textContent);
      if (restText) {
        const p = document.createElement('p');
        p.textContent = restText;
        textCell.push(p);
      }
      const h = document.createElement('h2');
      h.textContent = spanTitle;
      textCell.push(h);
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

  const ctaBlock = element.querySelector('[data-blocktype="CTA"]');
  if (ctaBlock) {
    const ctaLink = ctaBlock.querySelector('a[href]');
    const labelEl = ctaBlock.querySelector('[data-testid="text"]') || ctaLink || ctaBlock;
    const label = clean(labelEl.textContent);
    const href = (ctaLink && ctaLink.getAttribute('href')) || headingHref;
    if (label) {
      const p = document.createElement('p');
      if (href) {
        const a = document.createElement('a');
        a.href = relativize(href);
        a.textContent = label;
        p.append(a);
      } else {
        p.textContent = label; // source CTA has no destination; kept as text
      }
      textCell.push(p);
    }
  }

  // ---- visual order ----
  const layout = element.querySelector('[data-test="layout"]');
  const layoutClass = layout ? (layout.getAttribute('class') || '') : '';
  const imageFirst = /\bpuls-md-flex-direction-row-reverse\b/.test(layoutClass);

  const imageValue = imageCell.length ? imageCell : '';
  const textValue = textCell.length ? textCell : '';
  const cells = [imageFirst ? [imageValue, textValue] : [textValue, imageValue]];

  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-media-text', cells });
  element.replaceWith(block);
}
