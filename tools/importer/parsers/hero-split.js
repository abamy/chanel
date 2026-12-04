/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-split (base block: hero).
 * Source: CHANEL puls Hero container ([data-blocktype="Container"][data-subtype="Hero"]),
 * e.g. "GIVE YOUR BEST, GIVE CHANEL" and "THE PERFECT GIFT" on /gb/fragrance/ and /gb/makeup/.
 * The eyebrow is either a <br>-separated first line of the heading or (Makeup) a
 * subtitle span directly followed by the heading span.
 *
 * Output table (1 column):
 *   row 1: desktop picture, optional mobile picture
 *   row 2: optional eyebrow <p>, <h2> heading, optional paragraph(s), CTA <p><a></a></p>
 *
 * Images: one <picture> holds the art direction. Desktop = <source media="(min-width: …)">
 * (1920w candidate); mobile = the <img> srcset (smallest breakpoint, ~1284w candidate),
 * falling back to the tablet <source>. CHANEL URLs contain commas, so srcsets are split
 * on comma + whitespace only.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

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

  const parseSrcset = (srcset) => (srcset || '').split(/,\s+/).map((c) => {
    const [url, d] = c.trim().split(/\s+/);
    return { url, width: parseInt((d || '').replace(/w$/, ''), 10) || 0 };
  }).filter((c) => c.url);

  // candidate closest to `target` without exceeding `max`; else first candidate
  const pick = (srcset, target, max) => {
    const list = parseSrcset(srcset);
    if (!list.length) return '';
    const capped = list.filter((c) => c.width && c.width <= max);
    if (!capped.length) return list[0].url;
    capped.sort((a, b) => Math.abs(a.width - target) - Math.abs(b.width - target));
    return capped[0].url;
  };

  const makePicture = (src, alt) => {
    const picture = document.createElement('picture');
    const img = document.createElement('img');
    img.src = absolutize(src);
    img.alt = alt || '';
    picture.append(img);
    return picture;
  };

  // Split an element's text into segments at <br> (at any depth), in document order.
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

  // ---- Row 1: images ----
  const imageBlock = element.querySelector('[data-blocktype="Image"]') || element;
  const picture = imageBlock.querySelector('picture');
  const img = imageBlock.querySelector('img');
  const alt = img ? (img.getAttribute('alt') || '') : '';

  let desktopSrc = '';
  let tabletSrc = '';
  if (picture) {
    picture.querySelectorAll('source').forEach((source) => {
      const media = source.getAttribute('media') || '';
      const srcset = source.getAttribute('srcset') || source.getAttribute('data-srcset');
      if (/min-width/i.test(media) && !/max-width/i.test(media)) {
        if (!desktopSrc) desktopSrc = pick(srcset, 1920, 1920);
      } else if (!tabletSrc) {
        tabletSrc = pick(srcset, 1284, 1920);
      }
    });
  }
  let mobileSrc = '';
  if (img) {
    mobileSrc = pick(img.getAttribute('srcset') || img.getAttribute('data-srcset'), 1284, 1920)
      || img.getAttribute('src') || img.getAttribute('data-src') || '';
  }
  if (!mobileSrc) mobileSrc = tabletSrc;
  if (!desktopSrc) {
    desktopSrc = mobileSrc;
    mobileSrc = '';
  }

  const imageCell = [];
  if (desktopSrc) imageCell.push(makePicture(desktopSrc, alt));
  if (mobileSrc && absolutize(mobileSrc) !== absolutize(desktopSrc)) {
    imageCell.push(makePicture(mobileSrc, alt));
  }

  // ---- Row 2: text ----
  const contentCell = [];
  const textBlocks = [...element.querySelectorAll('[data-blocktype="Text"]')]
    .filter((t) => !t.closest('[data-blocktype="Image"]'));

  textBlocks.forEach((tb) => {
    const heading = tb.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading) {
      const segs = brSegments(heading);
      if (!segs.length) return;
      // Eyebrow and title in one heading without a <br> (e.g. /gb/makeup/):
      // a subtitle span then a heading span. Split only when the two spans hold
      // the heading's whole text, so nothing is dropped.
      if (segs.length === 1) {
        const subEl = heading.querySelector('span[class*="Text_subtitle"]');
        const titleEl = heading.querySelector('span[class*="Text_heading"]');
        const sub = subEl ? clean(subEl.textContent) : '';
        const title = titleEl ? clean(titleEl.textContent) : '';
        if (sub && title && !subEl.contains(titleEl) && !titleEl.contains(subEl)
          && clean(`${sub} ${title}`) === segs[0]) {
          const p = document.createElement('p');
          p.textContent = sub;
          contentCell.push(p);
          const h = document.createElement('h2');
          h.textContent = title;
          contentCell.push(h);
          return;
        }
      }
      if (segs.length > 1) {
        const p = document.createElement('p');
        p.textContent = segs[0];
        contentCell.push(p);
      }
      const h = document.createElement('h2');
      h.textContent = segs.length > 1 ? segs.slice(1).join(' ') : segs[0];
      contentCell.push(h);
      return;
    }
    const paras = [...tb.querySelectorAll('p')];
    (paras.length ? paras : [tb]).forEach((src) => {
      const text = clean(src.textContent.replace(/ /g, ' '));
      if (!text) return;
      const p = document.createElement('p');
      p.textContent = text;
      contentCell.push(p);
    });
  });

  const ctaBlock = element.querySelector('[data-blocktype="CTA"]');
  if (ctaBlock) {
    const link = ctaBlock.querySelector('a[href]');
    const labelEl = ctaBlock.querySelector('[data-testid="text"]') || link || ctaBlock;
    const label = clean(labelEl.textContent)
      || clean(((link && link.getAttribute('title')) || '').split(' - ')[0]);
    if (link && label) {
      const a = document.createElement('a');
      a.href = relativize(link.getAttribute('href'));
      a.textContent = label;
      const p = document.createElement('p');
      p.append(a);
      contentCell.push(p);
    }
  }

  const cells = [];
  cells.push([imageCell.length ? imageCell : '']);
  cells.push([contentCell.length ? contentCell : '']);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-split', cells });
  element.replaceWith(block);
}
