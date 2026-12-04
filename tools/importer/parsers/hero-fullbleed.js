/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-fullbleed (base block: hero).
 * Source: CHANEL "puls-parallax" takeover hero (#_2d7zbz1ev).
 *
 * Output table (1 column):
 *   row 1: picture(s) - desktop image first, optional mobile image second
 *   row 2: eyebrow paragraph, heading, CTA link
 *
 * The source repeats the text block twice (desktop copy: .puls-d-md-flex,
 * mobile copy: .puls-d-md-none); only the first (desktop) copy is used.
 *
 * Also handles the Fashion landing banners (.fs-media-image, /gb/fashion/):
 * desktop picture from <source media="(min-width: 960px)">, mobile picture
 * from the <img> srcset; eyebrow/heading from .fs-text h2 (eyebrow becomes a
 * <p>, <br> kept), CTA from .fs-commonBtn a. sr-only link labels are dropped.
 */
export default function parse(element, { document }) {
  const absolutize = (url) => {
    if (!url) return '';
    try {
      return new URL(url, 'https://www.chanel.com/').href;
    } catch (e) {
      return url;
    }
  };

  // CHANEL image URLs contain commas (c_limit,w_1920/...), so candidates are
  // split on ", " (comma + whitespace) only. Prefer the 1920w candidate, else
  // the largest candidate up to 1920w, else the first one.
  const pickFromSrcset = (srcset) => {
    if (!srcset) return '';
    const candidates = srcset.split(/,\s+/).map((c) => {
      const [url, descriptor] = c.trim().split(/\s+/);
      const width = parseInt((descriptor || '').replace(/w$/, ''), 10) || 0;
      return { url, width };
    }).filter((c) => c.url);
    if (!candidates.length) return '';
    const exact = candidates.find((c) => c.width === 1920);
    if (exact) return exact.url;
    const capped = candidates.filter((c) => c.width && c.width <= 1920)
      .sort((a, b) => b.width - a.width);
    return (capped[0] || candidates[0]).url;
  };

  const makePicture = (src, alt) => {
    const picture = document.createElement('picture');
    const img = document.createElement('img');
    img.src = absolutize(src);
    img.alt = alt || '';
    picture.append(img);
    return picture;
  };

  // ---- Fashion landing banners (.fs-media-image) ----
  // Handled in a separate branch so the homepage (puls) path below is unchanged.
  const fsBanner = element.matches('.fs-media-image')
    ? element
    : element.querySelector('.fs-media-image');
  if (fsBanner) {
    const fsCells = [];

    // Row 1: desktop picture (<source media="(min-width: 960px)">, 1920w),
    // then mobile picture (<img>, larger srcset candidate preferred).
    const fsImg = fsBanner.querySelector('.fs-image picture img, picture img');
    const fsAlt = fsImg ? (fsImg.getAttribute('alt') || '') : '';
    let fsDesktop = '';
    fsBanner.querySelectorAll('picture source').forEach((source) => {
      if (fsDesktop) return;
      const media = source.getAttribute('media') || '';
      if (media && /max-width/i.test(media) && !/min-width/i.test(media)) return;
      fsDesktop = pickFromSrcset(source.getAttribute('srcset') || source.getAttribute('data-srcset'));
    });
    let fsMobile = '';
    if (fsImg) {
      const mobileSet = (fsImg.getAttribute('srcset') || fsImg.getAttribute('data-srcset') || '')
        .split(/,\s+/).map((c) => {
          const [url, descriptor] = c.trim().split(/\s+/);
          return { url, width: parseInt((descriptor || '').replace(/w$/, ''), 10) || 0 };
        }).filter((c) => c.url);
      const preferred = mobileSet.find((c) => c.width === 1284)
        || mobileSet.filter((c) => c.width && c.width <= 1920).sort((a, b) => b.width - a.width)[0];
      fsMobile = (preferred && preferred.url)
        || fsImg.getAttribute('src') || fsImg.getAttribute('data-src') || '';
    }
    if (!fsDesktop && fsMobile) {
      fsDesktop = fsMobile;
      fsMobile = '';
    }
    const fsImageCell = [];
    if (fsDesktop) fsImageCell.push(makePicture(fsDesktop, fsAlt));
    if (fsMobile && absolutize(fsMobile) !== absolutize(fsDesktop)) {
      fsImageCell.push(makePicture(fsMobile, fsAlt));
    }

    // Row 2: eyebrow <p>, heading <h2>, CTA <p><a></a></p>.
    // Some banners repeat the text for mobile/desktop
    // (.fs-container--hide-mobile / --hide-desktop): use one copy only.
    const mention = fsBanner.querySelector('.fs-media-mention') || fsBanner;
    const textScope = mention.querySelector('.fs-container--hide-mobile') || mention;
    const headings = [...textScope.querySelectorAll('.fs-text h2, .fs-text h3, .fs-text p')]
      .filter((h) => !h.closest('.fs-container--hide-desktop') && h.textContent.trim());

    const fsContentCell = [];
    const eyebrowSrc = headings.length > 1 ? headings[0] : null;
    const headingSrc = headings.length ? headings[headings.length - 1] : null;
    if (eyebrowSrc) {
      const p = document.createElement('p');
      const parts = [];
      let buf = '';
      eyebrowSrc.childNodes.forEach((node) => {
        if (node.nodeType === 1 && node.tagName === 'BR') {
          parts.push(buf);
          buf = '';
        } else {
          buf += node.textContent;
        }
      });
      parts.push(buf);
      parts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach((t, i) => {
        if (i) p.append(document.createElement('br'));
        p.append(document.createTextNode(t));
      });
      if (p.textContent.trim()) fsContentCell.push(p);
    }
    if (headingSrc) {
      const h2 = document.createElement('h2');
      h2.textContent = headingSrc.textContent.replace(/\s+/g, ' ').trim();
      fsContentCell.push(h2);
    }

    const fsCta = mention.querySelector('.fs-commonBtn a[href]');
    const imageLink = fsBanner.querySelector('a.fs-media-image__link[href]');
    const ctaHref = (fsCta && fsCta.getAttribute('href'))
      || (imageLink && imageLink.getAttribute('href')) || '';
    if (ctaHref) {
      const labelEl = fsCta && (fsCta.querySelector('.fs-commonBtn__text') || fsCta);
      const label = labelEl ? labelEl.textContent.replace(/\s+/g, ' ').trim() : '';
      const a = document.createElement('a');
      a.href = ctaHref;
      a.textContent = label || (headingSrc ? headingSrc.textContent.trim() : ctaHref);
      const p = document.createElement('p');
      p.append(a);
      fsContentCell.push(p);
    }

    fsCells.push([fsImageCell.length ? fsImageCell : '']);
    fsCells.push([fsContentCell.length ? fsContentCell : '']);
    // category-landing banners are as tall as their photo -> auto-height option
    const fsBlock = WebImporter.Blocks.createBlock(document, { name: 'hero-fullbleed (auto-height)', cells: fsCells });
    element.replaceWith(fsBlock);
    return;
  }

  // ---- Row 1: images ----
  const mediaRoot = element.querySelector('.puls_parallax') || element;
  const img = mediaRoot.querySelector('picture img, img');
  const alt = img ? (img.getAttribute('alt') || '') : '';

  let desktopSrc = '';
  let mobileSrc = '';
  mediaRoot.querySelectorAll('picture source').forEach((source) => {
    const src = pickFromSrcset(source.getAttribute('srcset') || source.getAttribute('data-srcset'));
    if (!src) return;
    const media = source.getAttribute('media') || '';
    // widest breakpoint (min-width only) is the desktop art direction
    if (/desktop/i.test(src) || (/min-width/i.test(media) && !/max-width/i.test(media))) {
      if (!desktopSrc) desktopSrc = src;
    } else if (/mobile/i.test(src) || /max-width/i.test(media)) {
      if (!mobileSrc) mobileSrc = src;
    } else if (!desktopSrc) {
      desktopSrc = src;
    }
  });

  const imgSrc = img ? (img.getAttribute('src') || img.getAttribute('data-src') || '') : '';
  if (imgSrc) {
    if (/desktop/i.test(imgSrc)) {
      if (!desktopSrc) desktopSrc = imgSrc;
    } else if (!mobileSrc) {
      mobileSrc = imgSrc;
    }
  }

  const imageCell = [];
  if (desktopSrc) imageCell.push(makePicture(desktopSrc, alt));
  if (mobileSrc && absolutize(mobileSrc) !== absolutize(desktopSrc)) {
    imageCell.push(makePicture(mobileSrc, alt));
  }

  // ---- Row 2: text content ----
  const contentCell = [];
  const textBlock = element.querySelector('.positioner-text .puls-text h2, .puls-text h2');

  if (textBlock) {
    const eyebrowEl = textBlock.querySelector('span.cc-subtitle');
    const titleEl = textBlock.querySelector('span.cc-heading-2, span[class*="Text_heading"]');

    if (eyebrowEl && eyebrowEl.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = eyebrowEl.textContent.trim();
      contentCell.push(p);
    }

    const titleText = titleEl
      ? titleEl.textContent.replace(/\s+/g, ' ').trim()
      : textBlock.textContent.replace(/\s+/g, ' ').trim();
    if (titleText) {
      const h2 = document.createElement('h2');
      h2.textContent = titleText;
      contentCell.push(h2);
    }
  }

  const ctaLink = element.querySelector('.puls-cta a[href], .positioner-cta a[href]');
  if (ctaLink) {
    const a = document.createElement('a');
    a.href = ctaLink.getAttribute('href');
    const label = ctaLink.textContent.replace(/\s+/g, ' ').trim()
      || (ctaLink.getAttribute('title') || '').split(' - ')[0].trim();
    a.textContent = label;
    const p = document.createElement('p');
    p.append(a);
    contentCell.push(p);
  }

  const cells = [];
  cells.push([imageCell.length ? imageCell : '']);
  cells.push([contentCell.length ? contentCell : '']);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-fullbleed', cells });
  element.replaceWith(block);
}
