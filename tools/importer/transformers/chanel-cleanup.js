/* eslint-disable */
/* global WebImporter */

/**
 * CHANEL cleanup transformer.
 * Removes non-authorable chrome (global header, footer, skip links, live chat,
 * cookie consent, tracking iframes) and empty layout spacers.
 * All selectors come from migration-work/cleaned.html and page-structure.json.
 */
export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Overlays / widgets that could interfere with block matching
    WebImporter.DOMUtils.remove(element, [
      '#onetrust-consent-sdk',
      '.onetrust-pc-dark-filter',
      '#embedded-messaging',
      '#embeddedMessagingSiteContextFrame',
      '.cc-livechat-container',
      '#cc-livechat-button',
      '.cc-skip-links',
    ]);

    // Empty puls-root spacer(s) inside main (no parallax hero, no media, no text)
    element.querySelectorAll('#main .puls-root').forEach((root) => {
      if (root.querySelector('.puls-parallax')) return;
      const hasMedia = root.querySelector('img, picture, video, iframe');
      const hasText = root.textContent.trim().length > 0;
      if (!hasMedia && !hasText) root.remove();
    });

    // Puls sticky-header spacer root (e.g. beauty landing pages): a .puls-root
    // whose only content is an empty .puls-sticky slot plus inline <style> text.
    // It holds no section/block selector targets, so removing it here is safe.
    element.querySelectorAll('#main .puls-root').forEach((root) => {
      if (!root.querySelector('.puls-sticky')) return;
      if (root.querySelector('img, picture, video, iframe, a, h1, h2, h3, h4, h5, h6, p, ul, ol')) return;
      const clone = root.cloneNode(true);
      clone.querySelectorAll('style, script').forEach((s) => s.remove());
      if (clone.textContent.trim().length === 0) root.remove();
    });

    // Fashion-style (#fs-app) pages: inline <style> tags sit between the
    // section containers and inside .fs-container__component. Remove those
    // outside the .fs-media-image banners so their CSS text cannot leak into
    // parsed content; anything inside a banner is left for the parser.
    // (Style elements do not affect div:nth-of-type section selectors.)
    element.querySelectorAll('#fs-app style').forEach((style) => {
      if (!style.closest('.fs-media-image')) style.remove();
    });
  }

  if (hookName === 'afterTransform') {
    // Global header (also contains #puls-main-sticky-container-shared), nav, footer
    WebImporter.DOMUtils.remove(element, [
      '#__next > div > header',
      'header',
      '#layout-footer',
      'footer',
      'nav.cc-menu__wrapper',
      'nav.cc-footer-breadcrumb',
      '#puls-main-sticky-container-shared',
    ]);

    // Fashion-style (#fs-app) pages. Done here, not in beforeTransform, because
    // removing direct children of #fs-app would shift the
    // div:nth-of-type section selectors in page-templates.json.
    // Nothing inside a .fs-media-image banner is touched.
    const fsApp = element.querySelector('#fs-app');
    if (fsApp) {
      // Visually hidden page-title label(s), e.g. <div class="sr-only">Haute Couture</div>
      fsApp.querySelectorAll('.sr-only').forEach((el) => {
        if (!el.closest('.fs-media-image')) el.remove();
      });

      // Empty fs-container wrappers (no media, no block table, no text);
      // innermost first so nested empty wrappers collapse fully.
      [...fsApp.querySelectorAll('.fs-container')].reverse().forEach((container) => {
        if (container.closest('.fs-media-image')) return;
        const hasContent = container.querySelector('img, picture, video, iframe, table, hr');
        const hasText = container.textContent.trim().length > 0;
        if (!hasContent && !hasText) container.remove();
      });
    }

    // Promo notice bar items if they ever render outside the shared sticky
    // container (e.g. portalled into #main).
    WebImporter.DOMUtils.remove(element, ['[id^="puls-sticky-item-"]']);

    // Puls layout spacers between content bands (8-64px empty Separator
    // positioners, data-blocktype="Separator"). Done after parsing so the
    // sibling-based (~ / :has()) section selectors are never affected; only
    // empty ones are removed and nothing inside a parsed block table is touched.
    element.querySelectorAll('.positioner-separator, [data-blocktype="Separator"]').forEach((sep) => {
      if (!sep.isConnected || sep.closest('table')) return;
      if (sep.querySelector('img, picture, video, iframe, table, hr')) return;
      if (sep.textContent.trim().length > 0) return;
      sep.remove();
    });

    // Visually hidden page label directly under <main> (e.g. <div class="is-sr-only">Fragrance</div>);
    // not visible content, the title comes from page metadata.
    WebImporter.DOMUtils.remove(element, ['#main > .is-sr-only']);

    // Tracking pixels / embeds, leftover non-content elements
    WebImporter.DOMUtils.remove(element, [
      'iframe',
      'link',
      'script',
      'style',
      'noscript',
    ]);

    // Third-party tracking pixels (e.g. ad-network pageView beacons) injected as <img>
    element.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      let host = '';
      try { host = new URL(src, 'https://www.chanel.com/').hostname; } catch (e) { return; }
      const isChanel = /(^|\.)chanel\.com$/.test(host) || src.startsWith('/') || src.startsWith('data:');
      const looksLikeBeacon = /[?&](action|event)=|\/(track|pixel|collect|beacon)\b/i.test(src);
      if (!isChanel && looksLikeBeacon) (img.closest('picture') || img).remove();
    });

    // Strip tracking / framework attributes
    element.querySelectorAll('[onclick], [data-gtm], [data-tracking], [data-analytics]').forEach((el) => {
      el.removeAttribute('onclick');
      el.removeAttribute('data-gtm');
      el.removeAttribute('data-tracking');
      el.removeAttribute('data-analytics');
    });
  }
}
