/**
 * Natural language interaction module for playwright-explorer skill.
 *
 * Provides priority-based selector resolution (data-testid > ARIA role >
 * visible text > CSS) and action execution mapped to Playwright API calls.
 * Reports selector strategy used and provides partial match suggestions
 * on resolution failure.
 *
 * @module nl-interaction
 * @see Issue #1633 — Story: Natural Language Interaction
 */

'use strict';

const { readDOM } = require('./dom-reader');

// Every callback passed to page.evaluate carries /* istanbul ignore next */.
// Playwright re-creates the callback from its source text inside the browser,
// where Istanbul's coverage counters (cov_…) do not exist, so an instrumented
// callback throws "cov_… is not defined" under `jest --coverage` (#422).

/**
 * Escape a value for safe use in a CSS attribute selector.
 * Prevents selector injection when values contain quotes or brackets.
 * @param {string} value
 * @returns {string} Escaped value safe for [attr="value"] selectors
 */
function cssEscapeAttr(value) {
  return String(value).replace(/[\\"'\]]/g, '\\$&');
}

/**
 * Collapse whitespace runs to one space and trim, matching how Playwright's
 * :text-is() normalizes element text (#424).
 * @param {string} value
 * @returns {string}
 */
function collapseWhitespace(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * True when every word of `value` appears in `description` as consecutive
 * whole words, case-insensitively and over collapsed whitespace — 'Can' is not
 * in 'cancel button', 'Save\n  Changes' is in 'save changes button' (#444).
 * Words are split as toWords() splits them, so 'Cancel' is in
 * "click 'Cancel'" and 'cancel, then close' (#443), and 'C#' is not in
 * 'select c++' (#451). A value with no letter or digit ('×') keeps the
 * whitespace-bounded comparison.
 * @param {string} description
 * @param {string} value
 * @returns {boolean}
 */
function containsWholeWords(description, value) {
  const raw = collapseWhitespace(value).toLowerCase();
  if (!raw) return false;
  const rawDesc = collapseWhitespace(description).toLowerCase();
  const words = toWords(raw);
  if (!words) return ` ${rawDesc} `.includes(` ${raw} `);
  return ` ${toWords(rawDesc)} `.includes(` ${words} `);
}

/**
 * Words made of letters, digits and the few symbols that form part of a word
 * — '#', '+', '$', '%' — so 'C#' is not 'c' or 'c++' and '$5' is not '5'.
 * Every other character separates words (#443): quotes, '«»', '*', '/', '.',
 * '…' and the like, so "click 'Cancel'", 'Name*', 'Save/Close' and
 * 'login.submit' hold their words. A word with no letter or digit ('+', '→')
 * is dropped, so '+ Add item' holds 'add item' (#451).
 * @param {string} value
 * @returns {string}
 */
function toWords(value) {
  return value
    .split(/[^\p{L}\p{N}#+$%]+/u)
    .filter(word => /[\p{L}\p{N}]/u.test(word))
    .join(' ');
}

/**
 * Lowercase words of a test ID or a description, for the data-testid strategy:
 * hyphens and underscores are spaces, a camelCase boundary is a word break,
 * and an acronym run ends where the next word starts — 'submitButton' is
 * 'submit button', 'HTMLEditor' is 'html editor', 'userIDField' is
 * 'user id field' (#452). Applied to both sides, so a description typed as
 * the test ID itself still equals it.
 * @param {string} value
 * @returns {string}
 */
function normalizeTestIdWords(value) {
  return String(value)
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .toLowerCase()
    .replace(/[-_]/g, ' ');
}

/**
 * A test ID or description with case and every word separator removed, so
 * 'gitHubLogin', 'gitHub.login' and 'github login' are all 'githublogin': a
 * mixed-case word split by the camelCase rule still meets the same word typed
 * whole (#455). Built from the toWords() split, so it drops exactly the
 * separators a description's words drop (#457). A value with no letter or
 * digit ('×') is '', which callers never treat as a match.
 * @param {string} value
 * @returns {string}
 */
function compactForm(value) {
  return toWords(String(value).toLowerCase()).replace(/ /g, '');
}

/**
 * The most specific whole-word partial data-testid match, or undefined (#453).
 * Ranked by, in order:
 * 1. description words covered, most first — a test ID inside the description
 *    covers its own words, a test ID holding the whole description covers all
 *    of them, so 'save-changes' beats 'save' for 'click save changes' and
 *    'save-changes-button' beats 'save' for 'save changes';
 * 2. extra test ID words beyond those covered, fewest first, so
 *    'save-changes-button' beats 'save-changes-dialog-button';
 * 3. DOM order.
 * @param {Array<{ normalized: string }>} candidates - in DOM order
 * @param {string[]} descForms - normalized description forms
 * @returns {Object|undefined}
 */
function mostSpecificPartial(candidates, descForms) {
  let best;
  let bestRank = null;
  for (const c of candidates) {
    const rank = partialRank(c.normalized, descForms);
    if (rank && isBetterRank(rank, bestRank)) {
      best = c;
      bestRank = rank;
    }
  }
  return best;
}

/**
 * Number of words in a value, split as containsWholeWords() splits them; a
 * value with no letter or digit ('×') counts its whitespace-separated tokens.
 * @param {string} value
 * @returns {number}
 */
function countWords(value) {
  const raw = collapseWhitespace(value).toLowerCase();
  if (!raw) return 0;
  const words = toWords(raw);
  return (words || raw).split(' ').length;
}

/**
 * The best { covered, extra } rank of a test ID across the description forms,
 * or null when it is not a whole-word partial match in either direction.
 * @param {string} normalized - normalized test ID
 * @param {string[]} descForms
 * @returns {{ covered: number, extra: number }|null}
 */
function partialRank(normalized, descForms) {
  const idWords = countWords(normalized);
  let best = null;
  for (const form of descForms) {
    let covered = 0;
    if (containsWholeWords(form, normalized)) covered = idWords;
    else if (containsWholeWords(normalized, form)) covered = countWords(form);
    let rank = covered ? { covered, extra: Math.max(0, idWords - covered) } : null;
    // A test ID equal in compact form to a run of whole description words
    // covers that run with nothing left over: 'gitHubLogin' covers 'github
    // login' in 'click github login' (#455).
    const run = compactRunWords(normalized, form);
    if (run && (!rank || isBetterRank({ covered: run, extra: 0 }, rank))) rank = { covered: run, extra: 0 };
    if (rank && isBetterRank(rank, best)) best = rank;
  }
  return best;
}

/**
 * The word count of the longest run of consecutive whole description words
 * whose compact form equals the test ID's, or 0 (#455). Runs align to whole
 * words, so 'hub' is not in 'github login'.
 * @param {string} normalized - normalized test ID
 * @param {string} form - a normalized description form
 * @returns {number}
 */
function compactRunWords(normalized, form) {
  const target = compactForm(normalized);
  if (!target) return 0;
  const words = toWords(collapseWhitespace(form).toLowerCase()).split(' ').filter(Boolean);
  let longest = 0;
  for (let i = 0; i < words.length; i++) {
    let joined = '';
    for (let j = i; j < words.length; j++) {
      joined += compactForm(words[j]);
      if (joined === target) longest = Math.max(longest, j - i + 1);
      if (joined.length >= target.length) break;
    }
  }
  return longest;
}

/**
 * True when `rank` beats `current`: more covered words, then fewer extra
 * words. An equal rank is not better, so the earlier candidate keeps its place.
 * @param {{ covered: number, extra: number }} rank
 * @param {{ covered: number, extra: number }|null} current
 * @returns {boolean}
 */
function isBetterRank(rank, current) {
  if (!current) return true;
  if (rank.covered !== current.covered) return rank.covered > current.covered;
  return rank.extra < current.extra;
}

const SUPPORTED_ACTIONS =['click', 'fill', 'type', 'goto', 'goBack', 'waitForSelector'];

/**
 * Execute an action on the page.
 * @param {Object} page - Playwright page object (injectable)
 * @param {Object} intent - Parsed action intent
 * @param {string} intent.action - Action type (click, fill, goto, goBack, waitForSelector)
 * @param {string} [intent.selector] - CSS selector for the target element
 * @param {string} [intent.value] - Value for fill/goto actions
 * @returns {Promise<{ success: boolean, report?: string, domSummary?: string, error?: string }>}
 */
async function executeAction(page, intent) {
  const { action, selector, value } = intent;

  if (!SUPPORTED_ACTIONS.includes(action)) {
    return {
      success: false,
      error: `Unsupported action: "${action}". Supported: ${SUPPORTED_ACTIONS.join(', ')}`
    };
  }

  try {
    let report = '';

    switch (action) {
      case 'click':
        await page.click(selector);
        report = `Clicked "${selector}"`;
        break;

      case 'fill':
      case 'type':
        await page.fill(selector, value);
        report = `Filled "${selector}" with "${value}"`;
        break;

      case 'goto':
        await page.goto(value);
        report = `Navigated to "${value}"`;
        break;

      case 'goBack':
        await page.goBack();
        report = 'Navigated back';
        break;

      case 'waitForSelector':
        await page.waitForSelector(selector);
        report = `Waited for "${selector}"`;
        break;
    }

    // Post-action DOM re-read
    let domSummary = null;
    try {
      domSummary = await readDOM(page);
    } catch (_) {
      // DOM re-read failure is non-blocking
    }

    return {
      success: true,
      report,
      domSummary
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * Resolve a natural language description to a selector using priority-based strategy.
 * Priority: data-testid > ARIA role + accessible name > visible text > CSS selector
 * @param {Object} page - Playwright page object (injectable)
 * @param {string} description - Natural language description of the target element
 * @returns {Promise<{ found: boolean, selector?: string, strategy?: string, error?: string, triedStrategies?: string[], partialMatches?: Array }>}
 */
async function resolveSelector(page, description) {
  const triedStrategies = [];
  const partialMatches = [];
  const descLower = description.toLowerCase();

  // Strategy 1: data-testid match
  triedStrategies.push('data-testid');
  try {
    const testIdResult = await page.evaluate(/* istanbul ignore next */ () => {
      const elements = document.querySelectorAll('[data-testid]');
      return Array.from(elements).map(el => ({
        testId: el.getAttribute('data-testid'),
        tag: el.tagName,
        text: el.textContent ? el.textContent.trim() : ''
      }));
    });

    // Same word split on both sides, so 'submitButton' typed as a description
    // equals the test ID 'submitButton' (#452).
    // The unsplit form keeps an ordinary mixed-case word whole, so 'GitHub
    // login' still equals the lowercase test ID 'github-login' (#454).
    const descForms = [
      normalizeTestIdWords(description),
      description.toLowerCase().replace(/[-_]/g, ' ')
    ];
    // A test ID empty after normalization ('', ' ', '-', '_') is a substring of
    // every multi-word description (#423).
    const candidates = testIdResult
      .filter(item => item.testId)
      .map(item => ({
        item,
        selector: `[data-testid="${cssEscapeAttr(item.testId)}"]`,
        normalized: normalizeTestIdWords(item.testId)
      }))
      .filter(c => c.normalized.trim());

    // An exact (normalized-equal) test ID wins over an earlier partial match (#423).
    // Partial matches are whole words in either direction, so 'x' is not in
    // 'cancel box' and 'row' is not in 'click the arrow' (#452). Each check
    // accepts either description form (#454). Both sides of the exact
    // comparison collapse whitespace, as containsWholeWords does (#453).
    const descCollapsed = descForms.map(collapseWhitespace);
    // A compact-form equality is exact too, so 'gitHubLogin' ('git hub login')
    // equals the description 'github login' (#455). A collapsed-equal test ID
    // still wins over an earlier compact-equal one, so 'save-changes' beats
    // 'save.changes' for 'save  changes' (#453, #457). An empty compact form
    // (no letter or digit, '×') never compact-matches (#457).
    const descCompact = compactForm(description);
    const exact = candidates.find(c => descCollapsed.includes(collapseWhitespace(c.normalized)))
      || (descCompact ? candidates.find(c => compactForm(c.item.testId) === descCompact) : undefined);
    const match = exact || mostSpecificPartial(candidates, descForms);
    if (match) {
      return { found: true, selector: match.selector, strategy: 'data-testid' };
    }
    // Collect as partial matches for failure reporting
    for (const c of candidates) {
      partialMatches.push({ selector: c.selector, text: c.item.text, strategy: 'data-testid' });
    }
  } catch (_) {
    // Strategy failed, continue to next
  }

  // Strategy 2: ARIA role + accessible name
  triedStrategies.push('role');
  try {
    const roleResult = await page.evaluate(/* istanbul ignore next */ () => {
      const elements = document.querySelectorAll('[role]');
      return Array.from(elements).map(el => ({
        role: el.getAttribute('role'),
        label: el.getAttribute('aria-label') || '',
        tag: el.tagName,
        text: el.textContent ? el.textContent.trim() : ''
      }));
    });

    // The most specific label or text match wins, ranked as the data-testid
    // strategy ranks partial matches (#453): most description words covered,
    // then DOM order (#456).
    let best = null;
    let bestRank = null;
    for (const item of roleResult) {
      // An empty role is a substring of every description (#423).
      if (!item.role || !item.role.trim()) continue;
      // Whole words, so role 'row' is not in 'arrow' (#443).
      const roleMatch = containsWholeWords(descLower, item.role);
      // A label or text empty after trim is absent, not a match (#423); a short
      // label such as 'x' must not match inside 'box' (#443).
      const labelMatch = containsWholeWords(descLower, item.label || '');
      // Whole words over collapsed whitespace, as the :text-is selector reads it (#444).
      const textMatch = containsWholeWords(descLower, item.text || '');
      const selectorParts = [`[role="${cssEscapeAttr(item.role)}"]`];
      if (item.label) selectorParts.push(`[aria-label="${cssEscapeAttr(item.label)}"]`);
      const selector = selectorParts.join('');
      // A label match keeps its precedence over a text match on the same element.
      if (labelMatch || textMatch) {
        // The text that identified the element is encoded in the selector, as the
        // text strategy does; role alone matches the first sibling (#444).
        const candidate = labelMatch
          ? { selector, words: item.label }
          : { selector: `${selector}:text-is("${cssEscapeAttr(collapseWhitespace(item.text))}")`, words: item.text };
        const rank = { covered: countWords(candidate.words), extra: 0 };
        if (isBetterRank(rank, bestRank)) {
          best = candidate;
          bestRank = rank;
        }
        continue;
      }
      // A role alone does not identify the element: 'cancel button' must not
      // resolve to a button labelled Submit (#423). Report it as a suggestion.
      if (roleMatch) {
        partialMatches.push({
          selector,
          text: item.text,
          strategy: 'role'
        });
      }
    }
    if (best) {
      return { found: true, selector: best.selector, strategy: 'role' };
    }
  } catch (_) {
    // Strategy failed, continue to next
  }

  // Strategy 3: Visible text match
  triedStrategies.push('text');
  try {
    const textResult = await page.evaluate(/* istanbul ignore next */ () => {
      const elements = document.querySelectorAll('button, a, input, select, textarea, label, span');
      return Array.from(elements).map(el => ({
        tag: el.tagName,
        text: el.textContent ? el.textContent.trim() : '',
        type: el.getAttribute('type') || '',
        name: el.getAttribute('name') || ''
      }));
    });

    // Both sides collapse whitespace runs, as :text-is() does on the page (#424).
    const descText = collapseWhitespace(descLower);
    for (const item of textResult) {
      const text = collapseWhitespace(item.text);
      if (text && text.toLowerCase() === descText) {
        return {
          found: true,
          selector: `${item.tag.toLowerCase()}:text-is("${cssEscapeAttr(text)}")`,
          strategy: 'text'
        };
      }
    }

    // Collect text elements as partial matches
    for (const item of textResult) {
      if (item.text) {
        partialMatches.push({
          selector: `${item.tag.toLowerCase()}`,
          text: item.text,
          strategy: 'text'
        });
      }
    }
  } catch (_) {
    // Strategy failed, continue to next
  }

  // Strategy 4: CSS selector (try description as literal CSS selector)
  triedStrategies.push('css');
  try {
    const cssResult = await page.evaluate(/* istanbul ignore next */ (selector) => {
      const el = document.querySelector(selector);
      if (el) return { tag: el.tagName };
      return null;
    }, description);

    if (cssResult) {
      return {
        found: true,
        selector: description,
        strategy: 'css'
      };
    }
  } catch (_) {
    // Not a valid CSS selector or strategy failed
  }

  // Nothing matched
  return {
    found: false,
    error: `Could not find element matching "${description}". Tried: ${triedStrategies.join(', ')}.`,
    triedStrategies,
    partialMatches: partialMatches.slice(0, 5) // Limit to 5 suggestions
  };
}

module.exports = {
  executeAction,
  resolveSelector,
  SUPPORTED_ACTIONS
};
