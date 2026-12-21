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
const { redactUrl, redactUrlsIn } = require('./redact-url');
const { errorMessage } = require('./error-message');

// Every callback passed to page.evaluate carries /* istanbul ignore next */.
// Playwright re-creates the callback from its source text inside the browser,
// where Istanbul's coverage counters (cov_…) do not exist, so an instrumented
// callback throws "cov_… is not defined" under `jest --coverage` (#422).

/**
 * Escape a value for safe use in a CSS attribute selector.
 * Prevents selector injection when values contain quotes or brackets.
 * Control characters (U+0001-U+001F, U+007F) become CSS hex escapes ('\a '
 * for a newline), as CSS.escape writes them: a raw newline, carriage return
 * or form feed ends a quoted CSS string, so the selector would fail at use
 * time (#509). NUL becomes U+FFFD, which CSS reads it as anyway.
 * @param {string} value
 * @returns {string} Escaped value safe for [attr="value"] selectors
 */
function cssEscapeAttr(value) {
  return String(value)
    .replace(/[\\"'\]]/g, '\\$&')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, (ch) => {
      const code = ch.charCodeAt(0);
      return code === 0 ? '�' : `\\${code.toString(16)} `;
    });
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

/**
 * The { covered, extra } rank of a text against a description by shared
 * words, split as toWords() splits them (#428): covered is the number of the
 * text's distinct words found among the description's, extra the number not
 * found. Compared with isBetterRank(), so 'Save Changes' ranks above 'Save
 * Changes Draft', which ranks above 'Save', for 'save changes please'.
 * @param {string} text
 * @param {string} description
 * @returns {{ covered: number, extra: number }}
 */
function sharedWordRank(text, description) {
  // A value with no letter or digit ('×') keeps its whitespace-separated
  // tokens, as countWords() counts them.
  const wordSet = (value) => {
    const raw = collapseWhitespace(value).toLowerCase();
    return new Set((toWords(raw) || raw).split(' ').filter(Boolean));
  };
  const descWords = wordSet(description);
  const textWords = wordSet(text);
  let covered = 0;
  for (const word of textWords) if (descWords.has(word)) covered++;
  return { covered, extra: textWords.size - covered };
}

/**
 * Array.prototype.sort comparator ordering { rank } entries best first, as
 * isBetterRank() compares them; equal ranks compare 0, keeping input order.
 * @param {{ rank: { covered: number, extra: number } }} a
 * @param {{ rank: { covered: number, extra: number } }} b
 * @returns {number}
 */
function byRank(a, b) {
  if (isBetterRank(a.rank, b.rank)) return -1;
  return isBetterRank(b.rank, a.rank) ? 1 : 0;
}

/**
 * Describe an invalid argument for an error message: 'null', a string as its
 * JSON literal (so a blank one is visible), anything else as its typeof.
 * Shared by executeAction and resolveSelector so the same value reads the
 * same in both (#509).
 * @param {*} value
 * @returns {string}
 */
function describeValue(value) {
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  return typeof value;
}

const SUPPORTED_ACTIONS = ['click', 'fill', 'type', 'goto', 'goBack', 'waitForSelector'];

/**
 * Execute an action on the page.
 * @param {Object} page - Playwright page object (injectable)
 * @param {Object} intent - Parsed action intent
 * @param {string} intent.action - Action type (click, fill, type, goto, goBack,
 *   waitForSelector). 'type' is an alias of 'fill': it runs page.fill, which
 *   replaces the value and sends no per-key events (#428).
 * @param {string} [intent.selector] - CSS selector for the target element
 * @param {string} [intent.value] - Value for fill/goto actions
 * @returns {Promise<{ success: boolean, report?: string, domSummary?: string|null, domSummaryError?: string, error?: string }>}
 *   domSummaryError is set, and domSummary null, when the post-action DOM
 *   re-read throws (#509).
 */
async function executeAction(page, intent) {
  // A missing or malformed intent is a caller error, reported like any other
  // failed action rather than thrown (#428).
  if (!intent || typeof intent !== 'object') {
    return {
      success: false,
      error: `Invalid intent: expected an object with an "action" field, got ${describeValue(intent)}`
    };
  }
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
        // The value is never echoed: a password field's value would reach the
        // conversation (#428). Its length is enough to confirm the fill.
        report = `Filled "${selector}" (${String(value ?? '').length} characters)`;
        break;

      case 'goto':
        await page.goto(value);
        // Credentials and query values are redacted, as a fill value is (#509).
        report = `Navigated to "${redactUrl(value)}"`;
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
    let domSummaryError;
    try {
      domSummary = await readDOM(page);
    } catch (err) {
      // DOM re-read failure is non-blocking; the reason tells a failed read
      // apart from an empty page (#509).
      domSummaryError = errorMessage(err);
    }

    return {
      success: true,
      report,
      domSummary,
      ...(domSummaryError === undefined ? {} : { domSummaryError })
    };
  } catch (err) {
    // A navigation error embeds the URL it was given ('net::ERR_… at <url>'):
    // report it redacted, as the success report is (#509).
    let error = errorMessage(err);
    if (action === 'goto' && typeof value === 'string' && value !== '') {
      // Playwright reports the URL it normalized, not the argument: a
      // lowercased scheme, an added '/' (#517). The argument's own spelling
      // is redacted, then every absolute URL in the text.
      error = redactUrlsIn(error, value);
    }
    return {
      success: false,
      error
    };
  }
}

/**
 * Resolve a natural language description to a selector using priority-based strategy.
 * Priority: data-testid > ARIA role + accessible name > visible text > CSS selector
 * @param {Object} page - Playwright page object (injectable)
 * @param {string} description - Natural language description of the target element
 * @returns {Promise<{ found: boolean, success?: boolean, selector?: string, strategy?: string, error?: string, triedStrategies?: string[], partialMatches?: Array, suggestions?: string[] }>}
 *   A match returns found true with selector and strategy. Every failure has
 *   one shape (#509): found and success false, with error, triedStrategies,
 *   partialMatches (the ranked match objects: selector, text, strategy) and
 *   suggestions, a string[] as the skill's other failure results type it:
 *   the selectors of partialMatches, in the same order (#518). An invalid
 *   description (not a string, or blank) fails that way with empty lists and
 *   queries nothing (#428).
 */
async function resolveSelector(page, description) {
  // A missing or blank description names no element; report it rather than
  // throw on description.toLowerCase() (#428).
  if (typeof description !== 'string' || !description.trim()) {
    return {
      found: false,
      success: false,
      error: `Invalid description: expected a non-empty string, got ${describeValue(description)}`,
      triedStrategies: [],
      partialMatches: [],
      suggestions: [],
      strategyErrors: []
    };
  }
  const triedStrategies = [];
  const partialMatches = [];
  const strategyErrors = [];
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
    // Collect as partial matches for failure reporting, each ranked by the
    // words its test ID shares with the description (#504).
    for (const c of candidates) {
      partialMatches.push({
        selector: c.selector,
        text: c.item.text,
        strategy: 'data-testid',
        rank: sharedWordRank(c.normalized, descLower)
      });
    }
  } catch (err) {
    // Strategy failed, continue to next; the error is kept (#553).
    strategyErrors.push(`data-testid: ${errorMessage(err)}`);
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
          strategy: 'role',
          // Ranked by the element's role, label and text words (#504).
          rank: sharedWordRank(`${item.role} ${item.label || ''} ${item.text || ''}`, descLower)
        });
      }
    }
    if (best) {
      return { found: true, selector: best.selector, strategy: 'role' };
    }
  } catch (err) {
    // Strategy failed, continue to next; the error is kept (#553).
    strategyErrors.push(`role: ${errorMessage(err)}`);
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

    // Collect text elements as partial matches, each with the :text-is()
    // selector an exact match would carry, so a suggestion names one element
    // rather than every element with its tag (#428). The most specific come
    // first: most description words shared, then fewest extra words, then
    // DOM order. A text sharing no word with the description is not a
    // suggestion (#504).
    const ranked = textResult
      .map(item => ({ item, text: collapseWhitespace(item.text) }))
      .filter(c => c.text)
      .map(c => ({ ...c, rank: sharedWordRank(c.text, descText) }))
      .filter(c => c.rank.covered > 0);
    ranked.sort(byRank);
    for (const { item, text, rank } of ranked) {
      partialMatches.push({
        selector: `${item.tag.toLowerCase()}:text-is("${cssEscapeAttr(text)}")`,
        text: item.text,
        strategy: 'text',
        rank
      });
    }
  } catch (err) {
    // Strategy failed, continue to next; the error is kept (#553).
    strategyErrors.push(`text: ${errorMessage(err)}`);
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
  } catch (err) {
    // Not a valid CSS selector or strategy failed (#553: recorded).
    strategyErrors.push(`css: ${errorMessage(err)}`);
  }

  // A closed or crashed page is not an absent element (#553).
  let pageClosed = false;
  try {
    pageClosed = typeof page.isClosed === 'function' && page.isClosed() === true;
  } catch (_) {
    pageClosed = false;
  }
  if (pageClosed) {
    return {
      found: false,
      success: false,
      error: `Page is closed: could not resolve "${description}". Tried: ${triedStrategies.join(', ')}.`,
      triedStrategies,
      partialMatches: [],
      suggestions: [],
      strategyErrors
    };
  }

  // Every strategy's suggestions are ranked together before the limit of 5,
  // so a ranked text suggestion is not cut off behind earlier unrelated
  // data-testid or role suggestions (#504). The sort is stable and entries
  // were pushed in strategy order, so equal ranks keep strategy priority
  // (data-testid, role, text), then each strategy's own order.
  const ranked = partialMatches
    .slice()
    .sort(byRank)
    .slice(0, 5)
    .map(({ rank: _rank, ...match }) => match);
  // Nothing matched: the same failure fields as an invalid description (#509).
  return {
    found: false,
    success: false,
    error: `Could not find element matching "${description}". Tried: ${triedStrategies.join(', ')}.`,
    triedStrategies,
    partialMatches: ranked,
    suggestions: ranked.map(m => m.selector),
    strategyErrors
  };
}

module.exports = {
  executeAction,
  resolveSelector,
  SUPPORTED_ACTIONS
};
