/**
 * DOM reader module for playwright-explorer skill.
 *
 * Extracts visible text, interactive elements, layout structure,
 * computed styles, and test IDs from a live page via page.evaluate().
 * Provides structured human-readable output with graceful error handling.
 *
 * @module dom-reader
 * @see Issue #1632 — Story: DOM Reader
 */

'use strict';

const { errorMessage } = require('./error-message');

// Every callback passed to page.evaluate carries /* istanbul ignore next */.
// Playwright re-creates the callback from its source text inside the browser,
// where Istanbul's coverage counters (cov_…) do not exist, so an instrumented
// callback throws "cov_… is not defined" under `jest --coverage` (#422).

/**
 * Extract all visible text content from the page.
 * Walks text nodes, so text nested in several elements is emitted once (#426).
 * Excludes text whose parent element renders no box (display:none, itself or
 * an ancestor) or is visibility:hidden/collapse. A display:contents parent is
 * judged by its nearest box-generating ancestor (#438). Not offsetParent, which is
 * also null for visible position:fixed elements.
 * @param {Object} page - Playwright page object (injectable)
 * @returns {Promise<string>} Visible text content
 */
async function extractVisibleText(page) {
  return page.evaluate(/* istanbul ignore next */ () => {
    const SHOW_TEXT = 4; // NodeFilter.SHOW_TEXT
    const isVisible = (el) => {
      // display:contents generates no box of its own, yet its children render:
      // look past it to the nearest ancestor that does generate one (#438).
      let box = el;
      while (box && box.getClientRects().length === 0) {
        if (window.getComputedStyle(box).display !== 'contents') return false;
        box = box.parentElement;
      }
      if (!box) return false;
      const { visibility } = window.getComputedStyle(el);
      return visibility !== 'hidden' && visibility !== 'collapse';
    };
    const walker = document.createTreeWalker(document.body, SHOW_TEXT);
    const texts = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue.trim();
      const parent = node.parentElement;
      if (text && parent && isVisible(parent)) {
        texts.push(text);
      }
    }
    return texts.join('\n');
  });
}

/**
 * ARIA roles, passed to the page as an evaluate argument: a callback runs in
 * the page, where module scope does not exist (#418), and an argument lets
 * inventoryInteractiveElements and extractLayoutStructure apply one list (#503).
 */
const WIDGET_ROLES = [
  'button', 'checkbox', 'combobox', 'gridcell', 'link', 'menuitem',
  'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'scrollbar',
  'searchbox', 'slider', 'spinbutton', 'switch', 'tab', 'textbox', 'treeitem',
  // DPUB-ARIA roles that subclass link (#503).
  'doc-backlink', 'doc-biblioref', 'doc-glossref', 'doc-noteref'
];
// Every other ARIA role: landmarks, containers, structure. The role
// attribute is a fallback list and the browser applies its first
// recognized token, so that token alone decides (#428). Every other
// DPUB-ARIA doc-* role and every graphics-* role is recognized and not a
// widget (#503).
const OTHER_ROLES = [
  'alert', 'alertdialog', 'application', 'article', 'banner', 'blockquote',
  'caption', 'cell', 'code', 'columnheader', 'comment', 'complementary',
  'contentinfo', 'definition', 'deletion', 'dialog', 'directory',
  'document', 'emphasis', 'feed', 'figure', 'form', 'generic', 'grid',
  'group', 'heading', 'image', 'img', 'insertion', 'list', 'listbox',
  'listitem', 'log', 'main', 'mark', 'marquee', 'math', 'menu', 'menubar',
  'meter', 'navigation', 'none', 'note', 'paragraph', 'presentation',
  'progressbar', 'radiogroup', 'region', 'row', 'rowgroup', 'rowheader',
  'search', 'sectionfooter', 'sectionheader', 'separator', 'status',
  'strong', 'subscript', 'suggestion', 'superscript', 'table', 'tablist',
  'tabpanel', 'term', 'time', 'timer', 'toolbar', 'tooltip', 'tree',
  'treegrid'
];
const ROLES = { widget: WIDGET_ROLES, other: OTHER_ROLES };

/**
 * List all interactive elements: buttons, links, inputs, selects, textareas,
 * and elements whose role is an interactive widget role. A landmark or
 * container role (navigation, main, dialog, list, tablist…) is not an
 * interactive element, and its text is a whole region's (#428). Landmark roles
 * are reported by extractLayoutStructure(), which documents exactly which; a
 * non-landmark container (dialog, alertdialog, list, tablist…) is reported by
 * neither, and its text appears only under visible text (#503).
 * @param {Object} page - Playwright page object (injectable)
 * @returns {Promise<Array<{ tag: string, text?: string, role?: string, type?: string, name?: string, href?: string }>>}
 */
async function inventoryInteractiveElements(page) {
  return page.evaluate(/* istanbul ignore next */ (roles) => {
    // Defined inside the callback: Playwright runs it in the page, where module
    // scope does not exist (#418).
    const NATIVE_TAGS = ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'];
    const WIDGET_ROLES = roles.widget;
    const OTHER_ROLES = roles.other;
    const isRecognizedRole = (token) => WIDGET_ROLES.includes(token)
      || OTHER_ROLES.includes(token)
      || token.startsWith('doc-') || token.startsWith('graphics-');
    // extractVisibleText's visibility test, repeated: each evaluate callback
    // is serialized alone, so the two cannot share a helper (#418, #508).
    const isVisible = (el) => {
      let box = el;
      while (box && box.getClientRects().length === 0) {
        if (window.getComputedStyle(box).display !== 'contents') return false;
        box = box.parentElement;
      }
      if (!box) return false;
      const { visibility } = window.getComputedStyle(el);
      return visibility !== 'hidden' && visibility !== 'collapse';
    };
    const elements = document.querySelectorAll('button, a, input, select, textarea, [role]');
    const inventory = [];
    for (const el of elements) {
      const roleTokens = (el.getAttribute('role') || '').trim().toLowerCase().split(/\s+/);
      const effectiveRole = roleTokens.find(isRecognizedRole);
      const widgetRole = WIDGET_ROLES.includes(effectiveRole);
      // A hidden input is never rendered, and an anchor without href is
      // neither focusable nor a link unless a widget role makes it one (#508).
      const nativeInteractive = NATIVE_TAGS.includes(el.tagName)
        && !(el.tagName === 'INPUT' && (el.getAttribute('type') || '').toLowerCase() === 'hidden')
        && !(el.tagName === 'A' && el.getAttribute('href') === null);
      if (!nativeInteractive && !widgetRole) continue;
      if (!isVisible(el)) continue;
      const entry = {
        tag: el.tagName
      };
      const text = el.textContent ? el.textContent.trim() : '';
      if (text) {
        entry.text = text;
      }
      const role = el.getAttribute('role');
      if (role) {
        entry.role = role;
      }
      const type = el.getAttribute('type');
      if (type) {
        entry.type = type;
      }
      const name = el.getAttribute('name');
      if (name) {
        entry.name = name;
      }
      const href = el.getAttribute('href');
      if (href) {
        entry.href = href;
      }
      inventory.push(entry);
    }
    return inventory;
  }, ROLES);
}

/**
 * Extract layout structure: heading hierarchy and landmark roles. Landmarks are
 * the elements main, nav, aside, header, footer and search, and an element whose
 * role attribute holds, as a whitespace-separated token matched ASCII
 * case-insensitively, one of the ARIA landmark roles banner, contentinfo,
 * search, main, navigation, complementary, region or form, or one of the
 * DPUB-ARIA navigation roles doc-toc, doc-index and doc-pagelist (#514). As in
 * inventoryInteractiveElements, the first recognized token of a role attribute
 * decides: a recognized non-landmark role (presentation, list…) makes the
 * element no landmark, and unrecognized tokens leave its implicit role. A header
 * or footer inside article, aside, main, nav or section, or inside an element
 * whose effective role (its first recognized role token) is article,
 * complementary, main, navigation or region, has no landmark role (#515). A
 * section or form element, and a role of region or form, is reported only when
 * it has an accessible name (aria-labelledby, aria-label or title), as ARIA
 * landmark semantics require (#503).
 * @param {Object} page - Playwright page object (injectable)
 * @returns {Promise<{ headings: Array<{ level: number, text: string }>, landmarks: Array<{ tag: string, role?: string }> }>}
 */
async function extractLayoutStructure(page) {
  return page.evaluate(/* istanbul ignore next */ (roles) => {
    const headingEls = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const headings = [];
    for (const el of headingEls) {
      const level = parseInt(el.tagName.charAt(1), 10);
      headings.push({ level, text: el.textContent.trim() });
    }

    // Every ARIA landmark role, by element or by any token of the role
    // attribute, so the first-recognized-token rule below decides (#503, #514).
    const landmarkEls = document.querySelectorAll([
      'main', 'nav', 'aside', 'header', 'footer', 'section', 'form', 'search',
      '[role~="banner" i]', '[role~="contentinfo" i]', '[role~="search" i]', '[role~="main" i]',
      '[role~="navigation" i]', '[role~="complementary" i]', '[role~="region" i]', '[role~="form" i]',
      '[role~="doc-toc" i]', '[role~="doc-index" i]', '[role~="doc-pagelist" i]'
    ].join(', '));
    // A form or region is a landmark only when it has an accessible name.
    const hasAccessibleName = (el) => {
      const labelledBy = (el.getAttribute('aria-labelledby') || '').trim();
      if (labelledBy) {
        const labelled = labelledBy.split(/\s+/).some((id) => {
          const label = document.getElementById(id);
          return label !== null && (label.textContent || '').trim() !== '';
        });
        if (labelled) return true;
      }
      return (el.getAttribute('aria-label') || '').trim() !== ''
        || (el.getAttribute('title') || '').trim() !== '';
    };
    const LANDMARK_ROLES = [
      'banner', 'complementary', 'contentinfo', 'form', 'main', 'navigation', 'region', 'search'
    ];
    // DPUB-ARIA roles that subclass navigation, and so are navigation landmarks.
    const NAVIGATION_SUBCLASSES = ['doc-toc', 'doc-index', 'doc-pagelist'];
    // inventoryInteractiveElements's rule: the browser applies the first
    // recognized token of the role attribute and ignores the rest (#428).
    const isRecognizedRole = (token) => roles.widget.includes(token)
      || roles.other.includes(token)
      || token.startsWith('doc-') || token.startsWith('graphics-');
    // HTML-AAM: a header or footer descended from sectioning content by tag,
    // or from an element whose effective role is one of these, is generic (#515).
    const SCOPING_TAGS = ['ARTICLE', 'ASIDE', 'MAIN', 'NAV', 'SECTION'];
    const SCOPING_ROLES = ['article', 'complementary', 'main', 'navigation', 'region'];
    const effectiveRoleOf = (node) => (node.getAttribute('role') || '').trim().toLowerCase()
      .split(/\s+/).filter(Boolean).find(isRecognizedRole);
    const isScoped = (node) => {
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (SCOPING_TAGS.includes(ancestor.tagName)) return true;
        if (SCOPING_ROLES.includes(effectiveRoleOf(ancestor))) return true;
      }
      return false;
    };
    const IMPLICIT_ROLES = {
      MAIN: 'main', NAV: 'navigation', ASIDE: 'complementary', HEADER: 'banner',
      FOOTER: 'contentinfo', SECTION: 'region', FORM: 'form', SEARCH: 'search'
    };
    const landmarks = [];
    for (const el of landmarkEls) {
      const effectiveRole = effectiveRoleOf(el);
      let landmarkRole;
      if (effectiveRole) {
        // A recognized role overrides the element's implicit one: a role that
        // is no landmark (presentation, list…) makes the element none.
        landmarkRole = NAVIGATION_SUBCLASSES.includes(effectiveRole) ? 'navigation' : effectiveRole;
        if (!LANDMARK_ROLES.includes(landmarkRole)) continue;
      } else {
        // No role, or only unrecognized tokens: the element's implicit role.
        // A header or footer scoped inside sectioning content is generic.
        landmarkRole = IMPLICIT_ROLES[el.tagName];
        if ((el.tagName === 'HEADER' || el.tagName === 'FOOTER') && isScoped(el)) continue;
      }
      if ((landmarkRole === 'region' || landmarkRole === 'form') && !hasAccessibleName(el)) continue;
      const entry = { tag: el.tagName };
      const role = el.getAttribute('role');
      if (role) {
        entry.role = role;
      }
      landmarks.push(entry);
    }

    return { headings, landmarks };
  }, ROLES);
}

/**
 * Sample computed styles for a target element.
 * @param {Object} page - Playwright page object (injectable)
 * @param {Object} element - Target element handle
 * @returns {Promise<{ visibility: string, display: string, opacity: string, disabled: boolean }>}
 */
async function sampleComputedStyles(page, element) {
  return page.evaluate(/* istanbul ignore next */ (el) => {
    const styles = window.getComputedStyle(el);
    return {
      visibility: styles.visibility,
      display: styles.display,
      opacity: styles.opacity,
      // :disabled also matches a control inside a disabled <fieldset>, whose
      // el.disabled is false. closest() finds aria-disabled="true" on the
      // element or on an ancestor composite widget (#508). The attribute, not
      // the ariaDisabled reflection property, which not every browser
      // implements (#428). getComputedStyle above already requires an
      // Element, so matches() and closest() exist.
      disabled: el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null
    };
  }, element);
}

/**
 * Discover all elements with data-testid attributes.
 * @param {Object} page - Playwright page object (injectable)
 * @returns {Promise<Array<{ tag: string, testId: string }>>}
 */
async function discoverTestIds(page) {
  return page.evaluate(/* istanbul ignore next */ () => {
    const elements = document.querySelectorAll('[data-testid]');
    const testIds = [];
    for (const el of elements) {
      testIds.push({
        tag: el.tagName,
        testId: el.getAttribute('data-testid')
      });
    }
    return testIds;
  });
}

/**
 * Read the full DOM and return structured human-readable text.
 * Orchestrates all extraction functions with graceful error handling.
 * @param {Object} page - Playwright page object (injectable)
 * @returns {Promise<string>} Structured text summary of the page
 */
async function readDOM(page) {
  const sections = [];
  let hasError = false;

  // Extract visible text
  try {
    const text = await extractVisibleText(page);
    if (text) {
      sections.push('--- Visible Text ---');
      sections.push(text);
    } else {
      sections.push('--- Visible Text ---');
      sections.push('(no visible text)');
    }
  } catch (err) {
    hasError = true;
    sections.push('--- Visible Text ---');
    sections.push(`(error: ${errorMessage(err)})`);
  }

  // Extract interactive elements
  try {
    const elements = await inventoryInteractiveElements(page);
    sections.push('--- Interactive Elements ---');
    if (elements.length > 0) {
      for (const el of elements) {
        const parts = [el.tag];
        if (el.role) parts.push(`role="${el.role}"`);
        if (el.text) parts.push(`"${el.text}"`);
        if (el.type) parts.push(`type=${el.type}`);
        if (el.name) parts.push(`name=${el.name}`);
        if (el.href) parts.push(`href=${el.href}`);
        sections.push(`  ${parts.join(' ')}`);
      }
    } else {
      sections.push('(none)');
    }
  } catch (err) {
    hasError = true;
    sections.push('--- Interactive Elements ---');
    sections.push(`(error: ${errorMessage(err)})`);
  }

  // Extract layout structure
  try {
    const layout = await extractLayoutStructure(page);
    sections.push('--- Layout Structure ---');
    if (layout.headings.length > 0) {
      sections.push('Headings:');
      for (const h of layout.headings) {
        sections.push(`  ${'  '.repeat(h.level - 1)}H${h.level}: ${h.text}`);
      }
    }
    if (layout.landmarks.length > 0) {
      sections.push('Landmarks:');
      for (const l of layout.landmarks) {
        const label = l.role ? `${l.tag} (role="${l.role}")` : l.tag;
        sections.push(`  ${label}`);
      }
    }
    if (layout.headings.length === 0 && layout.landmarks.length === 0) {
      sections.push('(no headings or landmarks)');
    }
  } catch (err) {
    hasError = true;
    sections.push('--- Layout Structure ---');
    sections.push(`(error: ${errorMessage(err)})`);
  }

  // Discover test IDs
  try {
    const testIds = await discoverTestIds(page);
    sections.push('--- Test IDs ---');
    if (testIds.length > 0) {
      for (const t of testIds) {
        sections.push(`  ${t.tag} [data-testid="${t.testId}"]`);
      }
    } else {
      sections.push('(none)');
    }
  } catch (err) {
    hasError = true;
    sections.push('--- Test IDs ---');
    sections.push(`(error: ${errorMessage(err)})`);
  }

  if (hasError) {
    sections.unshift('(partial result — error during DOM read)');
  }

  return sections.join('\n');
}

module.exports = {
  extractVisibleText,
  inventoryInteractiveElements,
  extractLayoutStructure,
  sampleComputedStyles,
  discoverTestIds,
  readDOM
};
