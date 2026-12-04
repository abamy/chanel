/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product-slider (base block: cards).
 * Source: CHANEL puls ProductCarousel slider
 * ([data-subtype="ProductCarousel"] [data-blocktype="Slider"]), "FRAGRANCE BESTSELLERS".
 *
 * Output table (2 columns), one row per [data-blocktype="Product"] tile in DOM order:
 *   [ packshot picture | optional badge <p>, <p><a>product name</a></p>, subtitle <p>, price <p> ]
 *
 * Dropped (commerce-only / chrome): wishlist button, "Add to bag", "Ref. …",
 * arrows and pager. The section heading (H2) sits outside the slider and stays
 * default content.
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
  const pick = (srcset, target) => {
    const list = (srcset || '').split(/,\s+/).map((c) => {
      const [url, d] = c.trim().split(/\s+/);
      return { url, width: parseInt((d || '').replace(/w$/, ''), 10) || 0 };
    }).filter((c) => c.url);
    if (!list.length) return '';
    const exact = list.find((c) => c.width === target);
    if (exact) return exact.url;
    const capped = list.filter((c) => c.width && c.width <= target).sort((a, b) => b.width - a.width);
    return (capped[0] || list[0]).url;
  };

  const textOf = (root, suffix) => {
    const el = root.querySelector(`[id$="${suffix}"]`);
    return el ? clean(el.textContent) : '';
  };

  const cells = [];
  const products = [...element.querySelectorAll('[data-blocktype="Product"]')];

  products.forEach((product) => {
    // ---- image cell ----
    const img = product.querySelector('img[id$="_main_image_main"]')
      || [...product.querySelectorAll('img')].find((i) => !/^data:/.test(i.getAttribute('src') || ''));
    const imageCell = [];
    if (img) {
      const src = pick(img.getAttribute('srcset') || img.getAttribute('data-srcset'), 640)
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
    const link = product.querySelector('a[id^="product_"][href]')
      || product.querySelector('[id$="_main_link_pdp"] a[href]')
      || product.querySelector('a[href]');
    const name = textOf(product, '_main_name');
    const subtitle = textOf(product, '_main_descriptionText') || textOf(product, '_main_description');
    const badge = textOf(product, '_main_flag');
    const price = textOf(product, '_main_price');

    const textCell = [];
    if (badge) {
      const p = document.createElement('p');
      p.textContent = badge;
      textCell.push(p);
    }
    if (name) {
      const p = document.createElement('p');
      if (link) {
        const a = document.createElement('a');
        a.href = relativize(link.getAttribute('href'));
        a.textContent = name;
        p.append(a);
      } else {
        p.textContent = name;
      }
      textCell.push(p);
    }
    if (subtitle) {
      const p = document.createElement('p');
      p.textContent = subtitle;
      textCell.push(p);
    }
    if (price) {
      const p = document.createElement('p');
      p.textContent = price;
      textCell.push(p);
    }

    if (!imageCell.length && !textCell.length) return;
    cells.push([imageCell.length ? imageCell : '', textCell.length ? textCell : '']);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-product-slider', cells });
  element.replaceWith(block);
}
