/* eslint-disable */
/* global WebImporter */

/**
 * CHANEL sections transformer.
 * Uses payload.template.sections (page-templates.json). In beforeTransform it
 * inserts an <hr> section break before every non-first section while the
 * section elements still exist (parsers may replace them afterwards). Styled
 * sections get a marked <hr>; a styled first section gets a temporary marked
 * <hr> that is removed in afterTransform. In afterTransform a Section Metadata
 * block is added for each styled section.
 * Templates with 0/1 sections are a no-op.
 */
const MARKER = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector in this environment, try the next one
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const sections = (payload && payload.template && payload.template.sections) || [];
  if (sections.length < 2) return;
  const doc = (payload && payload.document) || element.ownerDocument;

  if (hookName === 'beforeTransform') {
    // Resolve all section elements first so earlier insertions cannot shift selectors.
    const resolved = sections.map((section) => findSectionElement(element, section));
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = resolved[i];
      if (!el) continue;
      if (i === 0 && !section.style) continue;
      const hr = doc.createElement('hr');
      if (section.style) hr.setAttribute(MARKER, section.id);
      el.before(hr);
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;
      const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
      const metadata = WebImporter.Blocks.createBlock(doc, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });
      if (marker) {
        // Section Metadata goes at the end of the section: before the next break.
        let next = marker.nextElementSibling;
        while (next && next.tagName !== 'HR') next = next.nextElementSibling;
        if (next) next.before(metadata);
        else marker.parentElement.append(metadata);
        if (i === 0) marker.remove();
        else marker.removeAttribute(MARKER);
      } else {
        const el = findSectionElement(element, section);
        if (el) el.after(metadata);
      }
    }
  }
}
